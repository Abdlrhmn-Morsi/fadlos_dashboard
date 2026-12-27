import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
const id = '8cabaa54-1ba8-4cc1-a883-780806bc884d',
    bindingId = 'de7975a5-49e2-4899-b917-3699c608d993';
function fixture(permission = 'default', platform = {}) {
    const workerRegistrations = { count: 0 };
    const storage = new Map(),
        calls = [],
        callbacks = {},
        listeners = {};
    const exports = {},
        policy = {};
    const compile = (path) =>
        ts.transpileModule(
            readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll(
                'import.meta.env',
                'environment',
            ),
            { compilerOptions: { module: ts.ModuleKind.CommonJS } },
        ).outputText;
    vm.runInNewContext(compile('./push-policy.ts'), { exports: policy });
    const transport = {
        put: async (path, body) => {
            calls.push(['put', path, body]);
            return { data: { data: { bindingId } } };
        },
        delete: async (path, body) => {
            calls.push(['delete', path, body]);
            return {};
        },
    };
    const capability = {};
    vm.runInNewContext(compile('./push-capability.ts'), { exports: capability });
    const dependencies = {
        './push-capability': capability,
        './push-worker?worker&url': { default: '/push-worker.js' },
        axios: { default: { create: () => transport } },
        'firebase/app': { initializeApp: () => ({}) },
        'firebase/messaging': {
            getMessaging: () => ({}),
            isSupported: async () => true,
            onRegistered: (_sdk, cb) => {
                callbacks.registered = cb;
            },
            onMessage: (_sdk, cb) => {
                callbacks.message = cb;
            },
            register: async () => {
                calls.push(['register']);
            },
            unregister: async () => {
                calls.push(['unregister']);
            },
        },
        '../../../services/api': {
            default: { defaults: { baseURL: 'http://fixture.invalid/api/v1' } },
        },
        '../config/firebase-config.json': { default: { appId: 'fixture' } },
        './push-policy': policy,
    };
    const notification = {
        permission,
        requestPermission: async () => {
            calls.push(['permission']);
            notification.permission = 'granted';
            return 'granted';
        },
    };
    const browser = {
        addEventListener: (key, cb) => {
            listeners[key] = cb;
        },
        removeEventListener: () => {},
        Notification: notification,
        PushManager: function () {},
        isSecureContext: true,
        matchMedia: () => ({ matches: !!platform.standalone }),
    };
    if (platform.notifications === false) delete browser.Notification;
    vm.runInNewContext(compile('./dashboard-push.ts'), {
        exports,
        require: (name) => dependencies[name],
        environment: {
            VITE_PUSH_ENABLED: 'true',
            VITE_FIREBASE_VAPID_KEY: 'fixture',
        },
        Notification: notification,
        window: browser,
        document: {
            visibilityState: 'visible',
            addEventListener: () => {},
            removeEventListener: () => {},
        },
        navigator: {
            userAgent: platform.agent || '',
            maxTouchPoints: platform.touchPoints || 0,
            locks: { request: async (_key, options, cb) => (cb || options)() },
            serviceWorker: {
                register: async () => { workerRegistrations.count++; return {}; },
                addEventListener: () => {},
            },
        },
        localStorage: {
            getItem: (key) => storage.get(key) || null,
            setItem: (key, value) => storage.set(key, value),
            removeItem: (key) => storage.delete(key),
        },
        crypto: { randomUUID: () => id },
        AbortSignal,
        setTimeout,
        clearTimeout,
        location: { origin: 'http://fixture.invalid' },
    });
    return { ...exports, calls, callbacks, storage, notification, workerRegistrations };
}
const settle = () => new Promise((r) => setTimeout(r, 10));
test('iPhone browser explains Home Screen installation without prompting or registering', async () => {
    const app = fixture('default', { agent: 'iPhone', notifications: false });
    const states = [];
    app.observeDashboardPush({ id, locale: 'ar' }, () => {}, () => {}, value => states.push(value));
    await settle();
    assert.equal(states.at(-1), 'install-required');
    await app.enableDashboardPush();
    assert.equal(app.calls.length, 0);
});
test('installed iPhone app can request permission from the enable gesture', async () => {
    const app = fixture('default', { agent: 'iPhone', standalone: true });
    const states = [];
    app.observeDashboardPush({ id, locale: 'ar' }, () => {}, () => {}, value => states.push(value));
    await settle();
    assert.equal(states.at(-1), 'disabled');
    await app.enableDashboardPush();
    assert.deepEqual(app.calls.map(call => call[0]), ['permission', 'register']);
});
test('login never prompts; an explicit enable gesture registers and uploads the canonical account', async () => {
    const app = fixture();
    const states = [];
    const stop = app.observeDashboardPush(
        { id, locale: 'en' },
        () => {},
        () => {},
        (s) => states.push(s),
    );
    await settle();
    assert.equal(app.calls.length, 0);
    assert.equal(states.at(-1), 'disabled');
    await app.enableDashboardPush();
    assert.deepEqual(
        app.calls.map((c) => c[0]),
        ['permission', 'register'],
    );
    app.callbacks.registered('opaque-fid');
    await settle();
    assert.equal(app.calls.at(-1)[2].accountId, id);
    assert.equal(app.calls.at(-1)[2].fid, 'opaque-fid');
    assert.equal(states.at(-1), 'enabled');
    stop();
});
test('a stale account logout cannot revoke or unregister a newer browser binding', async () => {
    const app = fixture('granted');
    app.observeDashboardPush(
        { id, locale: 'en' },
        () => {},
        () => {},
        () => {},
    );
    await settle();
    app.callbacks.registered('opaque-fid');
    await settle();
    await app.stopDashboardPush('ef36d1b8-2042-4907-bd5d-ac92c899a01b');
    assert.equal(
        app.calls.filter((c) => ['delete', 'unregister'].includes(c[0])).length,
        0,
    );
    await app.stopDashboardPush(id);
    assert.deepEqual(
        app.calls.slice(-2).map((c) => c[0]),
        ['delete', 'unregister'],
    );
});
test('foreground alerts reject other bindings and suppress duplicate event IDs', async () => {
    const app = fixture('granted');
    let shown = 0;
    app.observeDashboardPush(
        { id, locale: 'en' },
        () => shown++,
        () => {},
        () => {},
    );
    await settle();
    app.callbacks.registered('opaque-fid');
    await settle();
    const data = {
        recipientId: id,
        bindingId,
        eventId: 'c37fd904-1a42-4d86-b16c-acf14bc11aee',
    };
    app.callbacks.message({ data: { ...data, bindingId: id } });
    await settle();
    assert.equal(shown, 0);
    app.callbacks.message({ data });
    app.callbacks.message({ data });
    await settle();
    assert.equal(shown, 1);
});

test('PWA startup and notification setup share a single root worker registration', async () => {
    const app = fixture('granted');
    const first = app.registerDashboardWorker();
    const second = app.registerDashboardWorker();
    assert.equal(first, second);
    await first;
    app.observeDashboardPush({ id, locale: 'en' }, () => {}, () => {}, () => {});
    await settle();
    assert.equal(app.workerRegistrations.count, 1);
});
