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
const validDraft = { enabled: true, offerTimeoutSeconds: '60', ackTimeoutSeconds: '60', additionTimeoutSeconds: '30', defaultPrepMinutes: '20', pickupGraceMinutes: '5', maxFoodHoldMinutes: '15', searchWindowMinutes: '10' };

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
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            './dispatch.api': { dispatchApi: { prepare: (...args) => { calls.push(args); return new Promise(done => { resolve = done; }); } } },
        });
        const props = { orderId: 'order', status: 'pending', onPrepared: () => { refreshed++; } };
        let nodes = elements(f.render(props));
        await nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(calls.length, 0);
        nodes.find(node => node.props?.id?.endsWith('-minutes') || node.props?.id?.startsWith('prep-')).props.onChange('25');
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
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            'react-router-dom': { Link: 'a' }, './dispatch-policy': policy,
        });
        const trip = { id: 'trip', driverType: 'STORE_DRIVER', state: 'pickup_open', acknowledged: true, branch: { name: 'Branch' }, driver: { name: 'Driver' }, orders: [{ orderId: 'order', orderNumber: '1', ready: true }], capacity: 5, pickupCutoff: '2026-12-16T12:00:00Z', totals: { cashToCollect: 100 } };
        let nodes = elements(f.render({ trip, isRTL: language === 'ar', onRetry() {} }));
        assert(nodes.some(node => node.props?.children === strings.dispatch.waitingPickup));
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
    }, [], 'DispatchTripsWorkspace', { window: { setInterval: () => 1, clearInterval() {}, addEventListener() {}, removeEventListener() {} }, document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} } });
    f.render(); await f.effects();
    let nodes = elements(f.render());
    assert.equal(reads, 1);
    nodes.find(node => node.type === 'button' && Array.isArray(node.props.children) && node.props.children.includes('dispatch.matchNow')).props.onClick();
    await new Promise(resolve => setImmediate(resolve));
    nodes = elements(f.render());
    assert.equal(matches, 1);
    assert.equal(reads, 2);
    assert(nodes.some(node => node.props.children === 'dispatch.conflict'));
    f.unmount();
});

test('fresh preparation posts only the bounded recovery inputs and trims its reason', async () => {
    const calls = [];
    const api = { post: async (...args) => { calls.push(args); return { data: { data: { orderId: 'order', status: 'preparing', estimatedReadyTime: '2026-12-16T20:00:00Z' } } }; } };
    const { dispatchApi } = load('./dispatch.api.ts', { '../../../services/api': { default: api } });
    const response = await dispatchApi.reprepare('order/id', 18, '  Prepare a fresh meal  ');
    assert.equal(response.status, 'preparing');
    assert.equal(calls[0][0], '/dispatch/store/orders/order%2Fid/retry');
    assert.equal(JSON.stringify(calls[0][1]), JSON.stringify({ minutes: 18, reason: 'Prepare a fresh meal' }));
});

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url)));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
    test(`fresh preparation requires reason and minutes and blocks duplicate requests (${language})`, async () => {
        let resolve;
        const calls = [];
        const props = { orderId: 'order', exceptionId: 'exception', pending: false, onRecover: (...args) => { calls.push(args); return new Promise(done => { resolve = done; }); } };
        const f = componentHarness(new URL('./RecoverOrderAction.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) } });
        let nodes = elements(f.render(props));
        const opener = nodes.find(node => node.type === 'button');
        assert.equal(opener.props.children, strings.dispatch.prepareAgain);
        assert.equal(opener.props['aria-expanded'], false);
        opener.props.onClick({ currentTarget: { focus() {} } });
        nodes = elements(f.render(props));
        assert(nodes.some(node => node.props?.children === strings.dispatch.recoverHelp));
        for (const [minutes, reason] of [['', 'Fresh food'], ['0', 'Fresh food'], ['241', 'Fresh food'], ['1.2', 'Fresh food'], ['20', '  x '], ['20', 'x'.repeat(501)]]) {
            nodes.find(node => node.props?.id?.endsWith('-minutes') || node.props?.id?.startsWith('prep-')).props.onChange(minutes);
            nodes.find(node => node.type === 'textarea').props.onChange({ target: { value: reason } });
            nodes = elements(f.render(props));
            await nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        }
        assert.equal(calls.length, 0);
        nodes.find(node => node.props?.id?.endsWith('-minutes') || node.props?.id?.startsWith('prep-')).props.onChange('20');
        nodes.find(node => node.type === 'textarea').props.onChange({ target: { value: '  Original food exceeded hold time  ' } });
        nodes = elements(f.render(props));
        const submit = nodes.find(node => node.type === 'form').props.onSubmit;
        const request = submit({ preventDefault() {} });
        await submit({ preventDefault() {} });
        assert.equal(calls.length, 1);
        assert.equal(calls[0].join('|'), 'order|20|Original food exceeded hold time');
        nodes = elements(f.render(props));
        assert(nodes.filter(node => ['input', 'textarea', 'button'].includes(node.type)).every(node => node.props.disabled));
        resolve(); await request;
    });
}

function recoveryWorkspace(role, grants, api = {}) {
    const result = { data: { trips: [], exceptions: [{ id: 'unassigned', orderId: 'order', tripId: null, matching: { reason: 'pickup_cutoff', canPrepareFreshFood: true }, code: 'pickup_cutoff', createdAt: '2026-12-16T18:00:00Z' }, { id: 'reserved', orderId: 'reserved-order', tripId: 'trip', code: 'pickup_cutoff', createdAt: '2026-12-16T18:00:00Z' }], metrics: { activeTrips: 0, pendingOffers: 0, exceptions: 2 }, settings: configured }, meta: { totalPages: 1 } };
    return componentHarness(new URL('./DispatchWorkspace.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: 'a' },
        '../../../contexts/AuthContext': { useAuth: () => ({ user: { role }, hasPermission: permission => grants.includes(permission) }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } },
        '../../../types/permissions': { Permissions: { ORDERS_UPDATE: 'orders.update', ORDERS_ASSIGN_DRIVER: 'orders.assign_driver' } },
        './RecoverOrderAction': { default: 'recovery' },
        './dispatch.api': { dispatchApi: api },
    }, [result, false], 'DispatchTripsWorkspace');
}

test('only owners or staff with both permissions can reprepare unreserved exception orders', () => {
    for (const grants of [[], ['orders.update'], ['orders.assign_driver']]) {
        assert.equal(elements(recoveryWorkspace('employee', grants).render()).filter(node => node.type === 'recovery').length, 0);
    }
    for (const [role, grants] of [['store_owner', []], ['employee', ['orders.update', 'orders.assign_driver']]]) {
        const nodes = elements(recoveryWorkspace(role, grants).render());
        const actions = nodes.filter(node => node.type === 'recovery');
        assert.equal(actions.length, 1);
        assert.equal(actions[0].props.orderId, 'order');
    }
});

test('fresh-preparation conflicts refresh canonical state once and show a review message', async () => {
    let writes = 0;
    let reads = 0;
    const f = recoveryWorkspace('store_owner', [], {
        reprepare: async () => { writes++; throw { response: { status: 409 } }; },
        trips: async () => { reads++; return { data: { trips: [], exceptions: [], metrics: { activeTrips: 0, pendingOffers: 0, exceptions: 0 }, settings: configured } }; },
    });
    const action = elements(f.render()).find(node => node.type === 'recovery');
    await assert.rejects(action.props.onRecover('order', 20, 'Fresh food needed'));
    const nodes = elements(f.render());
    assert.equal(writes, 1);
    assert.equal(reads, 1);
    assert(nodes.some(node => node.props.children === 'dispatch.conflict'));
    assert(!nodes.some(node => node.type === 'recovery'));
});


test('closed dispatch outcomes require acceptance, pickup and the full original delivery roster', () => {
    const order = { orderId: 'one', status: 'delivered', collected: true };
    const trip = { state: 'closed', driverType: 'FREELANCER', acknowledged: false, orders: [], orderIds: ['one'] };
    assert.equal(policy.closedTripOutcome(trip), 'notAccepted');
    assert.equal(policy.closedTripOutcome({ ...trip, driverType: 'STORE_DRIVER' }), 'notAcknowledged');
    assert.equal(policy.closedTripOutcome({ ...trip, acknowledged: true }), 'closed');
    const completed = { ...trip, acknowledged: true, orders: [order] };
    assert.equal(policy.closedTripOutcome(completed), 'delivered');
    for (const orders of [[{ ...order, collected: false }], [{ ...order, status: 'returned' }], [{ ...order, status: 'cancelled' }], [{ ...order, status: 'preparing' }]]) {
        assert.equal(policy.closedTripOutcome({ ...completed, orders }), 'closed');
    }
    for (const orderIds of [undefined, [], ['one', 'reassigned'], ['other']]) {
        assert.equal(policy.closedTripOutcome({ ...completed, orderIds }), 'closed');
    }
    assert.equal(policy.closedTripOutcome({ ...completed, acknowledged: false }), 'closed');
});

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url), 'utf8'));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
    const f = componentHarness(new URL('./DispatchTripCard.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t }) },
        'react-router-dom': { Link: 'a' }, './dispatch-policy': policy,
    });
    const trip = { id: 'trip', state: 'closed', driverType: 'FREELANCER', acknowledged: false, driver: { name: 'Driver' }, branch: { name: 'Branch' }, orders: [], orderIds: ['one'], totals: { cashToCollect: 0 }, capacity: 5, pickupCutoff: '2026-12-16T12:00:00Z' };
    const render = value => elements(f.render({ trip: value, isRTL: language === 'ar', pending: false, onRetry() {} }));
    test(`unaccepted history never implies delivery, capacity, accepted fees or cash obligations (${language})`, () => {
        const nodes = render(trip);
        assert(nodes.some(n => n.props.children === strings.dispatch.outcomes.notAccepted.label));
        assert(nodes.some(n => n.props.children === strings.dispatch.outcomes.notAccepted.help));
        assert(!nodes.some(n => n.props.className === 'dispatch-cash' || n.props.className === 'dispatch-order-list'));
        assert(!nodes.some(n => n.props.children === strings.dispatch.freelancerHelp || n.props.children === strings.dispatch.capacity));
        assert(!nodes.some(n => n.type === 'details' || n.props.className === 'dispatch-deadline'));
    });
    test(`acknowledgement and recorded deliveries have distinct labels (${language})`, () => {
        let nodes = render({ ...trip, driverType: 'STORE_DRIVER', state: 'pickup_open' });
        assert(nodes.some(n => n.props.children === strings.dispatch.awaitingAck));
        assert(nodes.some(n => n.props.children === strings.dispatch.waitingAck));
        assert(!nodes.some(n => n.props.className === 'dispatch-cash'));
        nodes = render({ ...trip, driverType: 'STORE_DRIVER' });
        assert(nodes.some(n => n.props.children === strings.dispatch.outcomes.notAcknowledged.label));
        nodes = render({ ...trip, acknowledged: true, orders: [{ orderId: 'one', orderNumber: '1', collected: true, status: 'delivered' }] });
        assert(nodes.some(n => n.props.children === strings.dispatch.outcomes.delivered.label));
        assert(nodes.some(n => n.props.className === 'dispatch-cash' && n.props.children[0] === strings.dispatch.historyCash));
        assert(!nodes.some(n => n.props.children === strings.dispatch.capacity));
    });
}

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url)));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
    test(`preparation-time updates and fresh food are separate collapsed actions (${language})`, async () => {
        const calls = [];
        let focus = 0;
        const props = { orderId: 'order', exceptionId: 'exception', pending: false, canUpdatePreparation: true, canPrepareFreshFood: true, onUpdatePreparation: async (...args) => { calls.push(['update', ...args]); }, onRecover: async (...args) => { calls.push(['fresh', ...args]); } };
        const app = componentHarness(new URL('./RecoverOrderAction.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) } });
        let nodes = elements(app.render(props));
        await app.effects();
        assert(!nodes.some(n => n.type === 'form'));
        const update = nodes.find(n => n.type === 'button' && n.props.children === strings.dispatch.updatePreparation);
        update.props.onClick({ currentTarget: { focus() { focus++; } } });
        nodes = elements(app.render(props));
        await app.effects();
        assert(!nodes.some(n => n.type === 'textarea'));
        assert(nodes.some(n => n.props?.children === strings.dispatch.updatePreparationHelp));
        nodes.find(n => n.props?.id?.endsWith('-minutes')).props.onChange('15');
        nodes = elements(app.render(props));
        await nodes.find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(calls[0].join('|'), 'update|order|15');
        nodes = elements(app.render(props));
        await app.effects();
        assert.equal(focus, 1);
        assert(!nodes.some(n => n.type === 'form'));
        nodes.find(n => n.type === 'button' && n.props.children === strings.dispatch.prepareAgain).props.onClick({ currentTarget: { focus() {} } });
        nodes = elements(app.render(props));
        assert(nodes.some(n => n.type === 'textarea' && n.props.required));
        assert(nodes.some(n => n.props?.children === strings.dispatch.recoverHelp));
        nodes.find(n => n.type === 'button' && n.props.children === strings.dispatch.cancelPreparationEdit).props.onClick();
        assert(!elements(app.render(props)).some(n => n.type === 'form'));
        assert.equal(calls.length, 1);
        assert(!elements(app.render({ ...props, canUpdatePreparation: false, canPrepareFreshFood: false })).some(n => n.type === 'button'));
    });
    test(`failed preparation updates retain the form and show an error (${language})`, async () => {
        const props = { orderId:'order', exceptionId:'issue', pending:false, canUpdatePreparation:true, canPrepareFreshFood:false, onUpdatePreparation:async()=>{throw new Error('conflict');}, onRecover:async()=>{} };
        const app = componentHarness(new URL('./RecoverOrderAction.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) } });
        let nodes = elements(app.render(props));
        nodes.find(n=>n.type==='button').props.onClick({currentTarget:{focus(){}}});
        nodes = elements(app.render(props)); nodes.find(n=>n.props?.id?.endsWith('-minutes')).props.onChange('20');
        nodes = elements(app.render(props)); await nodes.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});
        nodes = elements(app.render(props));
        assert(nodes.some(n=>n.props?.role==='alert' && n.props.children===strings.dispatch.prepareError));
        assert(nodes.some(n=>n.type==='form'));
    });
}
