import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
const compile = (file) => ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function fixture(standalone = false) {
    const events = {}, exports = {};
    const media = { matches: standalone, addEventListener: (key, cb) => { events.mode = cb; } };
    vm.runInNewContext(compile('./install.ts'), { exports, Set, navigator: { standalone: false }, window: { matchMedia: () => media, addEventListener: (key, cb) => { events[key] = cb; } } });
    return { ...exports, events, media };
}
test('captures install availability without prompting, consumes one prompt per gesture', async () => {
    const app = fixture(); let prompts = 0, prevented = 0;
    app.initializeInstall();
    app.events.beforeinstallprompt({ preventDefault() { prevented++; }, prompt: async () => { prompts++; }, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
    assert.equal(prompts, 0); assert.equal(prevented, 1); assert.equal(app.installSnapshot().available, true);
    assert.equal(await app.promptInstall(), 'dismissed');
    assert.equal(await app.promptInstall(), 'unavailable'); assert.equal(prompts, 1);
    assert.equal(app.installSnapshot().busy, false);
});
test('installed and standalone states disable repeated installation', async () => {
    const app = fixture(); app.initializeInstall(); app.events.appinstalled();
    assert.equal(app.installSnapshot().installed, true); assert.equal(await app.promptInstall(), 'unavailable');
    const standalone = fixture(true); standalone.initializeInstall(); assert.equal(standalone.installSnapshot().installed, true);
});
test('failed prompt can recover on a later browser event without automatic retries', async () => {
    const app = fixture(); app.initializeInstall();
    app.events.beforeinstallprompt({ preventDefault() {}, prompt: async () => { throw Error('not available'); } });
    assert.equal(await app.promptInstall(), 'unavailable'); assert.equal(app.installSnapshot().busy, false);
    app.events.beforeinstallprompt({ preventDefault() {}, prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    assert.equal(await app.promptInstall(), 'accepted');
    // The accepted prompt alone is not proof of completed OS installation.
    assert.equal(app.installSnapshot().installed, false);
});
test('instructions cover iPhone, touch iPad desktop agent, Mac Safari and Chromium', () => {
    const app = fixture();
    assert.equal(app.installInstructions('iPhone Safari'), 'ios');
    assert.equal(app.installInstructions('Macintosh Safari', 5), 'ios');
    assert.equal(app.installInstructions('Macintosh Safari', 0), 'mac');
    assert.equal(app.installInstructions('Macintosh Chrome Safari', 0), 'browser');
    assert.equal(app.installInstructions('Android Chrome'), 'browser');
});
test('offline handler only intercepts same-origin GET navigations and never masks HTTP errors', async () => {
    const events = {}, exports = {}; let response = new Response('unauthorized', { status: 401 }); let offline = false;
    const page = {}; vm.runInNewContext(compile('./offline-page.ts'), { exports: page });
    vm.runInNewContext(compile('./offline-navigation.ts'), { exports, require: () => page, URL, Response, fetch: async () => { if (offline) throw Error('offline'); return response; } });
    const lifecycle = [];
    exports.setupOfflineNavigation({ location: { origin: 'https://business.example.test' }, addEventListener: (key, cb) => { events[key] = cb; }, skipWaiting: async () => { lifecycle.push('activate'); }, clients: { claim: async () => { lifecycle.push('claim'); } } });
    let result;
    const navigate = (overrides = {}) => events.fetch({ request: { mode: 'navigate', method: 'GET', url: 'https://business.example.test/orders', ...overrides }, respondWith: (value) => { result = value; } });
    navigate(); assert.equal((await result).status, 401);
    offline = true; navigate(); response = await result; assert.equal(response.status, 503); assert.match(await response.text(), /أنت غير متصل/); assert.equal(response.headers.get('cache-control'), 'no-store');
    for (const overrides of [{ method: 'POST' }, { mode: 'cors' }, { url: 'https://api.example.test/orders' }, { url: 'https://business.example.test/api/orders' }]) { result = undefined; navigate(overrides); assert.equal(result, undefined); }
    await events.install({ waitUntil: (promise) => promise }); await events.activate({ waitUntil: (promise) => promise });
    assert.deepEqual(lifecycle, ['activate', 'claim']);
});
test('manifest provides standalone identity, root scope and correctly sized app icons', () => {
    const manifest = JSON.parse(readFileSync(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'));
    assert.equal(manifest.name, 'Fadlos Dashboard'); assert.equal(manifest.short_name, 'Fadlos Dashboard'); assert.equal(manifest.display, 'standalone'); assert.equal(manifest.id, '/'); assert.equal(manifest.start_url, '/'); assert.equal(manifest.scope, '/');
    for (const icon of manifest.icons) { const data = readFileSync(new URL('../../public' + icon.src, import.meta.url)); const side = Number(icon.sizes.split('x')[0]); assert.equal(data.readUInt32BE(16), side); assert.equal(data.readUInt32BE(20), side); }
});

test('iPhone launch images match their declared physical dimensions in both orientations', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const matches = [...html.matchAll(/href="(\/splash\/([0-9]+)x([0-9]+)\.png)" media="([^"]+)"/g)];
    assert.ok(matches.length > 0);
    for (const [, path, width, height, media] of matches) {
        const data = readFileSync(new URL('../../public' + path, import.meta.url));
        assert.equal(data.readUInt32BE(16), Number(width)); assert.equal(data.readUInt32BE(20), Number(height));
        assert.match(media, /orientation: (portrait|landscape)/);
    }
    assert.match(html, /apple-mobile-web-app-title" content="Fadlos Dashboard"/);
});
