import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';
const compile = path => ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ESNext } }).outputText;
function fixture() {
    const sources = [], intervals = new Map(), timeouts = new Map(), windowListeners = {}, documentListeners = {};
    let next = 0;
    const document = { visibilityState: 'visible', addEventListener: (n, cb) => documentListeners[n] = cb, removeEventListener: n => delete documentListeners[n] };
    class Source {
        listeners = {}; closed = false;
        constructor(url, options) { this.url = url; this.options = options; sources.push(this); }
        addEventListener(n, cb) { this.listeners[n] = cb; }
        close() { this.closed = true; }
    }
    const exports = {};
    vm.runInNewContext(compile('./dashboard-events.ts'), { exports, require: () => ({ default: { defaults: { baseURL: 'http://fixture.invalid/api/v1' } } }), document, window: { EventSource: Source, addEventListener: (n, cb) => windowListeners[n] = cb, removeEventListener: n => delete windowListeners[n], dispatchEvent() {} }, EventSource: Source, setInterval: (fn, ms) => { const id = ++next; intervals.set(id, { fn, ms }); return id; }, clearInterval: id => intervals.delete(id), setTimeout: (fn, ms) => { const id = ++next; timeouts.set(id, { fn, ms }); return id; }, clearTimeout: id => timeouts.delete(id) });
    return { ...exports, sources, intervals, timeouts, document, windowListeners, documentListeners };
}
test('one credentialed stream replaces fallback polling when ready, and disconnects in hidden/closed tabs', () => {
    const app = fixture(); let resync = 0; const events = [];
    const stop = app.observeDashboardEvents(e => events.push(e), () => resync++);
    assert.equal(app.sources.length, 1); assert.equal(app.sources[0].options.withCredentials, true);
    assert.equal(app.sources[0].url, 'http://fixture.invalid/api/v1/dashboard/events');
    app.sources[0].listeners.resync();
    assert(![...app.intervals.values()].some(t => t.ms === 10000));
    app.sources[0].listeners.dashboard({ data: JSON.stringify({ kind: 'order.created', id: 'event' }) });
    assert.equal(events.length, 1);
    app.sources[0].listeners.dashboard({ data: '{' }); assert.equal(events.length, 1);
    app.document.visibilityState = 'hidden'; app.documentListeners.visibilitychange(); assert(app.sources[0].closed);
    app.document.visibilityState = 'visible'; app.documentListeners.visibilitychange(); assert.equal(app.sources.length, 2);
    stop(); assert(app.sources[1].closed); assert.equal(app.intervals.size, 0); assert.equal(app.timeouts.size, 0);
    assert.equal(Object.keys(app.windowListeners).length, 0); assert(resync >= 2);
});
test('a failed stream falls back, reconnects, and ignores late messages from an old connection', () => {
    const app = fixture(); let resync = 0, updates = 0;
    const stop = app.observeDashboardEvents(() => updates++, () => resync++);
    const old = app.sources[0]; old.listeners.resync(); old.onerror();
    assert(old.closed); assert([...app.intervals.values()].some(t => t.ms === 10000));
    [...app.intervals.values()].find(t => t.ms === 10000).fn(); assert.equal(resync, 2);
    [...app.timeouts.values()][0].fn(); assert.equal(app.sources.length, 2);
    old.listeners.dashboard({ data: '{"kind":"order.created","id":"old"}' }); assert.equal(updates, 0);
    app.sources[1].listeners.resync(); assert(![...app.intervals.values()].some(t => t.ms === 10000)); stop();
});
test('SSE, FCM and repeated refreshes claim each notification only once per account', async () => {
    const storage = new Map(); const exports = {};
    vm.runInNewContext(compile('./notification-alerts.ts'), { exports, navigator: { locks: { request: async (_name, fn) => fn() } }, localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) } });
    assert.equal(await exports.claimNotificationAlert('one', 'notification'), true);
    assert.equal(await exports.claimNotificationAlert('one', 'notification'), false);
    assert.equal(await exports.claimNotificationAlert('two', 'notification'), true);
    assert.equal(await exports.claimNotificationAlert('one', 'next'), true);
});
for (const lang of ['en', 'ar']) {
    const translations = JSON.parse(readFileSync(new URL(`../../../locales/${lang}/dashboard.json`, import.meta.url), 'utf8'));
    test(`sound enable action is a real user gesture and uses translated text (${lang})`, () => {
        let enabled = 0;
        const app = componentHarness(new URL('../components/NotificationList.tsx', import.meta.url), {
            'react-router-dom': { useNavigate: () => () => {} },
            '../context/NotificationContext': { useNotification: () => ({ notifications: [], showNotificationList: true, soundEnabled: false, isAudioBlocked: true, enableNotificationSound: () => { enabled++; }, browserPushState: 'unavailable' }) },
            '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => false }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: lang === 'ar' }) },
            'react-i18next': { useTranslation: () => ({ t: key => key.replace('dashboard:', '').split('.').reduce((o, k) => o?.[k], translations) || key }) },
        }, [], 'NotificationList');
        const button = elements(app.render()).find(n => n.type === 'button' && n.props.children === translations.notificationAudio.enable);
        assert(button); button.props.onClick(); assert.equal(enabled, 1);
    });
}
