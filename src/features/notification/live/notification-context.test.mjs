import assert from 'node:assert/strict';
import test from 'node:test';
import { componentHarness } from '../../../test-utils/component-harness.mjs';

const wait = () => new Promise(resolve => setTimeout(resolve, 240));
function fixture(storage = new Map()) {
    let user = { id: 'account-one', role: 'store_owner' };
    let rows = [{ id: 'old', title: 'Old', type: 'order', createdAt: new Date(Date.now() - 60000).toISOString() }];
    let rejectAudio = false;
    const calls = [], alerts = [], callbacks = {}, claims = new Set();
    const navigate = () => {};
    const language = { language: 'en' };
    const cache = { setCache() {}, invalidateCache() {} };
    const t = value => value;
    const doc = { visibilityState: 'visible' };
    class Audio {
        constructor(src) { this.src = src; }
        play() { calls.push(['audio', this.src]); return rejectAudio ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve(); }
        pause() { calls.push(['pause']); }
    }
    const app = componentHarness(new URL('../context/NotificationContext.tsx', import.meta.url), {
        '../../../contexts/AuthContext': { useAuth: () => ({ user, hasPermission: () => true }) },
        '../../../types/user-role': { UserRole: { EMPLOYEE: 'employee' } },
        '../../../types/permissions': { Permissions: {} },
        '../../../contexts/CacheContext': { useCache: () => cache },
        'react-i18next': { useTranslation: () => ({ t, i18n: language }) },
        'react-router-dom': { useNavigate: () => navigate },
        '../../../utils/toast': { toast: value => alerts.push(value) },
        '../live/dashboard-events': { observeDashboardEvents: (event, resync) => { callbacks.event = event; callbacks.resync = resync; return () => calls.push(['stop-stream']); }, notifyOrdersChanged: () => calls.push(['orders']) },
        '../live/notification-alerts': { claimNotificationAlert: async (account, id) => { const key = account + id; if (claims.has(key)) return false; claims.add(key); return true; } },
        '../push/dashboard-push': { observeDashboardPush: (_user, event) => { callbacks.push = event; return () => calls.push(['stop-push']); } },
        '../../../services/api': { default: { get: async (path, config) => { calls.push([path, config]); return path.endsWith('unread-count') ? { data: { data: { unreadCount: rows.length } } } : { data: { data: rows } }; } } },
    }, [], 'NotificationProvider', { document: doc, Audio, localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } });
    const render = () => app.render({ children: null }).props.value;
    return { app, render, calls, alerts, callbacks, doc, setRows: value => rows = value, setUser: value => user = value, setLanguage: value => language.language = value, rejectAudio: value => rejectAudio = value };
}
test('initial inbox is quiet; new SSE and FCM arrivals refresh badge/orders and play only once', async () => {
    const f = fixture(); f.render(); await f.app.effects();
    assert.equal(f.alerts.length, 0); assert.equal(f.calls.filter(c => c[0] === 'audio').length, 0);
    f.setRows([{ id: 'new', title: 'New order', type: 'order', createdAt: new Date(Date.now() + 10).toISOString() }]);
    f.callbacks.event({ kind: 'notification.created', id: 'new' });
    f.callbacks.push({ data: { eventId: 'new' } }); await wait();
    assert.deepEqual(f.alerts, ['New order']);
    assert.equal(f.calls.filter(c => c[0] === 'audio').length, 1);
    assert.equal(f.render().unreadCount, 1);
    assert(f.calls.some(c => c[0] === 'orders'));
    assert(f.calls.filter(c => c[0] === '/notifications').every(c => !c[1].params.markAll));
    f.callbacks.resync(); await wait(); assert.equal(f.alerts.length, 1);
    f.app.unmount(); assert(f.calls.some(c => c[0] === 'stop-stream'));
});
test('a blocked sound has a working retry gesture independent of browser push permission', async () => {
    const f = fixture(); f.render(); await f.app.effects(); f.rejectAudio(true);
    await f.render().enableNotificationSound();
    assert.equal(f.render().isAudioBlocked, true); assert.equal(f.render().soundEnabled, true, 'browser blocking must not change the saved On preference');
    f.rejectAudio(false); await f.render().enableNotificationSound();
    assert.equal(f.render().isAudioBlocked, false); assert.equal(f.render().soundEnabled, true);
    f.app.unmount();
});
test('account changes close old transports and stale live timers cannot ring another account', async () => {
    const f = fixture(); f.render(); await f.app.effects();
    f.setRows([{ id: 'new', title: 'Private old account', type: 'order', createdAt: new Date(Date.now() + 10).toISOString() }]);
    const stale = f.callbacks.event; stale({ kind: 'notification.created', id: 'new' });
    f.setUser(null); f.render(); await f.app.effects(); await wait();
    assert.equal(f.alerts.length, 0); assert.equal(f.render().unreadCount, 0);
    assert(f.calls.some(c => c[0] === 'stop-stream')); f.app.unmount();
});


test('notification arrival detection uses server timestamps rather than the browser clock', async () => {
    const f = fixture(); f.setRows([{id:'baseline',title:'Old',type:'order',createdAt:'2020-01-01T00:00:00Z'}]);
    f.render(); await f.app.effects();
    f.setRows([{id:'new-server-time',title:'New despite clock difference',type:'order',createdAt:'2020-01-01T00:01:00Z'}]);
    f.callbacks.event({kind:'notification.created',id:'new-server-time'}); await wait();
    assert.deepEqual(f.alerts,['New despite clock difference']); f.app.unmount();
});

test('turning sound off survives new arrivals and reloads, while inbox updates continue', async () => {
    const storage = new Map();
    const f = fixture(storage); f.render(); await f.app.effects();
    await f.render().enableNotificationSound();
    f.render().disableNotificationSound();
    assert.equal(f.render().soundEnabled, false);
    const plays = f.calls.filter(c => c[0] === 'audio').length;
    f.setRows([{ id: 'muted-new', title: 'Muted order', type: 'order', createdAt: new Date(Date.now() + 10).toISOString() }]);
    f.callbacks.event({ kind: 'notification.created', id: 'muted-new' }); await wait();
    assert.deepEqual(f.alerts, ['Muted order']);
    assert.equal(f.calls.filter(c => c[0] === 'audio').length, plays);
    assert.equal(f.render().unreadCount, 1);
    f.app.unmount();
    const reloaded = fixture(storage); reloaded.render(); await reloaded.app.effects();
    reloaded.setRows([{ id: 'after-reload', title: 'Still muted', createdAt: new Date(Date.now() + 10).toISOString() }]);
    reloaded.callbacks.push(); await wait();
    assert.equal(reloaded.calls.filter(c => c[0] === 'audio').length, 0);
    await reloaded.render().enableNotificationSound();
    assert.equal(reloaded.render().soundEnabled, true);
    assert.equal(storage.size, 0);
    reloaded.app.unmount();
});
test('a late playback result cannot turn sound back on after muting', async () => {
    const f = fixture(); f.render(); await f.app.effects();
    const playback = f.render().enableNotificationSound();
    f.render().disableNotificationSound();
    await playback;
    assert.equal(f.render().soundEnabled, false);
    assert.equal(f.render().isAudioBlocked, false);
    f.app.unmount();
});


test('enabled sound is restored on first render after refresh without ringing old notifications', async () => {
    const storage = new Map([['fadlos.sound.muted.account-one', 'true']]);
    const f = fixture(storage); f.render(); await f.app.effects();
    await f.render().enableNotificationSound();
    f.app.unmount();
    const reloaded = fixture(storage);
    assert.equal(reloaded.render().soundEnabled, true, 'no misleading Sound off flash');
    await reloaded.app.effects();
    assert.equal(reloaded.render().soundEnabled, true);
    assert.equal(reloaded.calls.filter(c => c[0] === 'audio').length, 0, 'reload stays silent');
    reloaded.setRows([{ id: 'after-refresh', title: 'New order', type: 'order', createdAt: new Date(Date.now() + 10).toISOString() }]);
    reloaded.callbacks.event({ kind: 'notification.created' }); await wait();
    assert.equal(reloaded.calls.filter(c => c[0] === 'audio').length, 1);
    reloaded.app.unmount();
});

test('browser blocking preserves On across reloads and a genuine Off remains muted', async () => {
    const storage = new Map();
    const f = fixture(storage); f.render(); await f.app.effects(); f.rejectAudio(true);
    await f.render().enableNotificationSound();
    assert.equal(f.render().soundEnabled, true);
    assert.equal(f.render().isAudioBlocked, true);
    f.app.unmount();
    const reloaded = fixture(storage); reloaded.render(); await reloaded.app.effects();
    assert.equal(reloaded.render().soundEnabled, true);
    reloaded.render().disableNotificationSound(); reloaded.app.unmount();
    const muted = fixture(storage); muted.render(); await muted.app.effects();
    assert.equal(muted.render().soundEnabled, false);
    assert.equal(muted.render().isAudioBlocked, false);
    muted.app.unmount();
});

test('changing language keeps the enabled audio session, while account changes restore their own preference', async () => {
    const storage = new Map([['fadlos.sound.muted.account-two', 'true']]);
    const f = fixture(storage); f.render(); await f.app.effects(); await f.render().enableNotificationSound();
    const pauses = f.calls.filter(c => c[0] === 'pause').length;
    f.setLanguage('ar'); f.render(); await f.app.effects();
    assert.equal(f.render().soundEnabled, true);
    assert.equal(f.calls.filter(c => c[0] === 'pause').length, pauses, 'language change must not reset audio');
    f.setUser({ id: 'account-two', role: 'store_owner' }); f.render(); await f.app.effects();
    assert.equal(f.render().soundEnabled, false);
    assert(f.calls.filter(c => c[0] === 'pause').length > pauses);
    f.setUser(null); f.render(); await f.app.effects();
    await f.render().enableNotificationSound();
    assert.equal(f.render().soundEnabled, false, 'signed-out callbacks cannot enable audio');
    assert.equal(storage.get('fadlos.sound.muted.account-two'), 'true');
    f.app.unmount();
});
