import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function load(file, dependencies = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ESNext } }).outputText, { exports, require: id => dependencies[id] });
    return exports;
}
const policy = load('./dispatch-policy.ts');
const configured = { enabled: false, configured: false, capacity: 5, offerTimeoutSeconds: null, ackTimeoutSeconds: null, additionTimeoutSeconds: null, defaultPrepMinutes: null, pickupGraceMinutes: null, maxFoodHoldMinutes: null, maxAttempts: 3 };
const validDraft = { enabled: true, offerTimeoutSeconds: '60', ackTimeoutSeconds: '60', additionTimeoutSeconds: '30', defaultPrepMinutes: '20', pickupGraceMinutes: '5', maxFoodHoldMinutes: '15', maxAttempts: '3' };

test('timings require explicit integer input before enabling dispatch, including every boundary', () => {
    assert.equal(policy.validSettings(policy.settingsDraft(configured)), false);
    assert.equal(policy.validSettings(validDraft), true);
    for (const { key, min, max } of policy.timingFields) {
        for (const value of ['', ' ', String(min - 1), String(max + 1), '1.5', 'NaN']) assert.equal(policy.validSettings({ ...validDraft, [key]: value }), false, key + value);
        for (const value of [min, max]) assert.equal(policy.validSettings({ ...validDraft, [key]: String(value) }), true, key);
    }
});

test('recovery cannot release picked-up bags, delivering trips, or history', () => {
    for (const state of ['reserved', 'pickup_open']) {
        assert.equal(policy.retryAllowed({ state, orders: [{ collected: false }] }), true);
        assert.equal(policy.retryAllowed({ state, orders: [{ collected: false }, { collected: true }] }), false);
    }
    for (const state of ['delivering', 'closed']) assert.equal(policy.retryAllowed({ state, orders: [] }), false);
});

test('manual recovery uses role-aware proposals only when enabled and fails closed if policy cannot load', async () => {
    const calls = [];
    let enabled = true;
    let fail = false;
    const api = { get: async () => { if (fail) throw new Error('offline'); return { data: { data: { enabled } } }; }, post: async (...args) => { calls.push(args); return { data: {} }; } };
    const { proposeStoreOrders } = load('./dispatch.api.ts', { '../../../services/api': { default: api } });
    const legacy = async (...args) => calls.push(['legacy', ...args]);
    assert.equal(await proposeStoreOrders(['a', 'b', 'c'], 'driver', legacy), true);
    assert.equal(calls[0][0], '/dispatch/store/proposals');
    assert.equal(JSON.stringify(calls[0][1]), JSON.stringify({ orderIds: ['a', 'b', 'c'], deliveryId: 'driver' }));
    enabled = false;
    assert.equal(await proposeStoreOrders(['a'], 'driver', legacy), false);
    assert.equal(calls[1][0], 'legacy');
    fail = true;
    await assert.rejects(proposeStoreOrders(['a'], 'driver', legacy));
    assert.equal(calls.length, 2);
});

test('API preserves exact trip version, per-order IDs and preparation minutes', async () => {
    const calls = [];
    const api = { post: async (...args) => { calls.push(args); return { data: { data: { status: 'preparing' } } }; } };
    const { dispatchApi } = load('./dispatch.api.ts', { '../../../services/api': { default: api } });
    assert.equal((await dispatchApi.prepare('a/b', 22)).status, 'preparing');
    await dispatchApi.retry('trip', 7, 'Cannot collect');
    assert.equal(calls[0][0], '/dispatch/store/orders/a%2Fb/prepare');
    assert.equal(calls[0][1].minutes, 22);
    assert.equal(calls[1][1].version, 7);
    assert.equal(calls[1][1].reason, 'Cannot collect');
});

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url)));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
    test(`preparation validates minutes and prevents duplicate requests (${language})`, async () => {
        let resolve;
        const calls = [];
        let refreshed = 0;
        const f = componentHarness(new URL('./PrepareOrderAction.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            './dispatch.api': { dispatchApi: { prepare: (...args) => { calls.push(args); return new Promise(done => { resolve = done; }); } } },
        });
        const props = { orderId: 'order', status: 'pending', onPrepared: () => { refreshed++; } };
        let nodes = elements(f.render(props));
        await nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(calls.length, 0);
        nodes.find(node => node.type === 'input').props.onChange({ target: { value: '25' } });
        nodes = elements(f.render(props));
        const submit = nodes.find(node => node.type === 'form').props.onSubmit;
        const request = submit({ preventDefault() {} });
        await submit({ preventDefault() {} });
        assert.equal(calls.length, 1);
        assert.equal(calls[0][1], 25);
        resolve(); await request;
        assert.equal(refreshed, 1);
        assert.equal(f.render({ ...props, status: 'ready' }), null);
    });
    test(`dedicated/freelancer cards show salary versus earnings and no release after pickup (${language})`, () => {
        const f = componentHarness(new URL('./DispatchTripCard.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            'react-router-dom': { Link: 'a' }, './dispatch-policy': policy,
        });
        const trip = { id: 'trip', driverType: 'STORE_DRIVER', state: 'pickup_open', acknowledged: false, branch: { name: 'Branch' }, driver: { name: 'Driver' }, orders: [{ orderId: 'order', orderNumber: '1', ready: true }], capacity: 5, pickupCutoff: '2026-12-16T12:00:00Z', totals: { cashToCollect: 100 } };
        let nodes = elements(f.render({ trip, isRTL: language === 'ar', onRetry() {} }));
        assert(nodes.some(node => node.props?.children === strings.dispatch.waitingAck));
        assert(nodes.some(node => node.props?.children === strings.dispatch.salaryHelp));
        assert(nodes.some(node => node.type === 'p' && node.props.className === 'dispatch-cash' && node.props.children[0] === strings.dispatch.cash));
        assert(nodes.some(node => node.type === 'details'));
        nodes = elements(f.render({ trip: { ...trip, state: 'delivering', orders: [{ ...trip.orders[0], collected: true }], driverType: 'FREELANCER' }, isRTL: false, onRetry() {} }));
        assert(nodes.some(node => node.props?.children === strings.dispatch.freelancerHelp));
        assert(!nodes.some(node => node.type === 'details'));
    });
}

test('order progress never turns a READY assignment into delivery from the store screen', () => {
    const f = componentHarness(new URL('../components/OrderProgress.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../order-progress': { orderProgress: () => ({ stages: ['preparing', 'ready', 'out_for_delivery'], current: 1, next: 'out_for_delivery' }) },
    });
    const nodes = elements(f.render({ status: 'ready', canUpdate: true, updating: false, hasAssignedDriver: true, onStatus() { throw new Error('must not dispatch'); } }));
    assert.equal(nodes.filter(node => node.type === 'button').length, 0);
    assert(nodes.some(node => node.props?.children === 'dispatch.pickupHelp'));
    const delivering = elements(f.render({ status: 'out_for_delivery', canUpdate: true, updating: false, hasAssignedDriver: true, onStatus() { throw new Error('must not complete'); } }));
    assert.equal(delivering.filter(node => node.type === 'button').length, 0);
});

test('workspace loads canonical trip data and recovers conflict state without replaying a mutation', async () => {
    let reads = 0;
    let matches = 0;
    const workspace = { trips: [], exceptions: [], metrics: { activeTrips: 0, pendingOffers: 0, exceptions: 0 }, settings: { ...configured, enabled: true, configured: true } };
    const f = componentHarness(new URL('./DispatchWorkspace.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: 'a' },
        '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' } }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } },
        './dispatch.api': { dispatchApi: { trips: async () => { reads++; return { data: workspace, meta: { totalPages: 1 } }; }, match: async () => { matches++; throw { response: { status: 409 } }; } } },
    }, [], 'default', { window: { setInterval: () => 1, clearInterval() {}, addEventListener() {}, removeEventListener() {} }, document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} } });
    f.render(); await f.effects();
    let nodes = elements(f.render());
    assert.equal(reads, 1);
    nodes.find(node => node.type === 'button' && node.props.children === 'dispatch.matchNow').props.onClick();
    await new Promise(resolve => setImmediate(resolve));
    nodes = elements(f.render());
    assert.equal(matches, 1);
    assert.equal(reads, 2);
    assert(nodes.some(node => node.props.children === 'dispatch.conflict'));
    f.unmount();
});
