import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function loadApi(file, dependency) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS },
    });
    const exports = {};
    vm.runInNewContext(outputText, { exports, FormData, require: () => ({ default: dependency }) });
    return exports;
}

test('sync reloads effective usage instead of treating the subscription entity as usage', async () => {
    const usage = { plan: 'free', purchasedPlan: 'pro', limits: { products: 5 }, features: [] };
    const requests = [];
    const api = loadApi('./subscriptions.api.ts', {
        post: async (url) => { requests.push(url); return { data: { data: { plan: 'pro' } } }; },
        get: async (url) => { requests.push(url); return { data: { data: usage } }; },
    });
    assert.equal(await api.syncSubscription(), usage);
    assert.deepEqual(requests, ['/subscriptions/sync', '/subscriptions/usage']);
});

test('plan updates send editable fields without entity metadata', async () => {
    let payload;
    const api = loadApi('../../subscriptions-admin/api/plans.api.ts', {
        patch: async (_url, body) => { payload = body; return body; },
    });
    await api.updateAdminPlan('plan-id', {
        id: 'plan-id', name: 'pro', createdAt: '2026-01-01', priceMonthly: 20,
        currency: 'USD', paddlePriceIdMonthly: 'pri_new', features: [], limits: {},
    });
    assert.deepEqual(JSON.parse(JSON.stringify(payload)), {
        priceMonthly: 20, currency: 'USD', paddlePriceIdMonthly: 'pri_new', features: [], limits: {},
    });
});

test('checkout stays blocked during provider cancellation and active code grants', () => {
    const { subscriptionAction } = loadApi('./subscription-policy.ts', {});
    const free = { plan: 'free', purchasedPlan: 'free', status: 'none', source: 'free', paddleSubscriptionId: null };
    assert.equal(subscriptionAction(free, 'pro'), 'checkout');
    assert.equal(subscriptionAction({ ...free, purchasedPlan: 'pro', pendingPaddleCancellation: true }, 'pro'), 'pending');
    const active = { ...free, plan: 'pro', purchasedPlan: 'pro', status: 'active', source: 'paddle', paddleSubscriptionId: 'sub_active' };
    assert.equal(subscriptionAction(active, 'pro'), 'cancel');
    assert.equal(subscriptionAction(active, 'premium'), 'blocked');
    assert.equal(subscriptionAction({ ...active, cancelAtPeriodEnd: true }, 'pro'), 'scheduled');
    assert.equal(subscriptionAction({ ...active, status: 'cancelled', plan: 'free' }, 'premium'), 'checkout');
    assert.equal(subscriptionAction({ ...active, source: 'code', paddleSubscriptionId: null }, 'premium'), 'blocked');
});

test('Paddle initializes once across remounts and reconciles completed transactions', async () => {
    const source = readFileSync(new URL('../../../hooks/usePaddle.ts', import.meta.url), 'utf8')
        .replace('import.meta.env.VITE_PADDLE_CLIENT_TOKEN', JSON.stringify('test_fixture'));
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
    let initialized = 0;
    let providerCallback;
    const opened = [];
    const completed = [];
    const cleanups = [];
    const exports = {};
    vm.runInNewContext(outputText, {
        exports, console,
        require: () => ({
            useRef: (value) => ({ current: value }),
            useCallback: (fn) => fn,
            useEffect: (fn) => { cleanups.push(fn()); },
        }),
        window: { Paddle: {
            Environment: { set: () => {} },
            Initialize: (options) => { initialized += 1; providerCallback = options.eventCallback; },
            Checkout: { open: (options) => opened.push(options.transactionId) },
        } },
    });
    const first = exports.usePaddle(async (id) => { completed.push(id); });
    await first.openCheckout('txn_first');
    cleanups[0]();
    const second = exports.usePaddle(async (id) => { completed.push(id); });
    await second.openCheckout('txn_retry');
    providerCallback({ name: 'checkout.completed', data: { transaction_id: 'txn_retry' } });
    await Promise.resolve();
    assert.equal(initialized, 1);
    assert.deepEqual(opened, ['txn_first', 'txn_retry']);
    assert.deepEqual(completed, ['txn_retry']);
});

test('driver orders use the driver-scoped endpoint with separate status filters', async () => {
    let request;
    const { ordersApi } = loadApi('../../orders/api/orders.api.ts', {
        get: async (url, config) => { request = { url, config }; return { data: [] }; },
    });
    await ordersApi.getDriverOrders({ status: ['DRIVER_ASSIGNED', 'OUT_FOR_DELIVERY'] });
    assert.deepEqual(JSON.parse(JSON.stringify(request)), {
        url: '/delivery/orders', config: { params: { status: ['DRIVER_ASSIGNED', 'OUT_FOR_DELIVERY'] } },
    });
});

test('employee password updates use the dedicated mutation contract', async () => {
    let request;
    const { EmployeesService } = loadApi('../../employees/api/employees.api.ts', {
        patch: async (url, payload) => { request = { url, payload }; return { data: {} }; },
    });
    await EmployeesService.updatePassword('employee-id', 'fixture-password');
    assert.deepEqual(JSON.parse(JSON.stringify(request)), {
        url: '/employees/employee-id/password', payload: { newPassword: 'fixture-password' },
    });
});

test('limit-only plan edits preserve catalog fields without requesting provider price changes', () => {
    const { getPlanUpdate } = loadApi('../../subscriptions-admin/api/plans.api.ts', {});
    const original = {
        id: 'plan-id', name: 'pro', priceMonthly: '20.00', priceYearly: '200.00',
        currency: 'USD', paddlePriceIdMonthly: 'pri_month', paddlePriceIdYearly: 'pri_year',
        features: ['order_management'], limits: { products: 10 },
    };
    const update = getPlanUpdate({ ...original, priceMonthly: 20, limits: { products: 30 } }, original);
    assert.deepEqual(JSON.parse(JSON.stringify(update)), { limits: { products: 30 } });
});

test('checkout confirmation retries until provider entitlement becomes authoritative', async () => {
    let attempts = 0;
    const waits = [];
    const pending = { source: 'free', plan: 'free', paddleSubscriptionId: null };
    const active = { source: 'paddle', plan: 'pro', paddleSubscriptionId: 'sub_paid' };
    const api = loadApi('./subscriptions.api.ts', {
        post: async () => ({ data: {} }),
        get: async () => ({ data: { data: ++attempts < 3 ? pending : active } }),
    });
    const result = await api.confirmCheckout('txn_paid', async (ms) => { waits.push(ms); });
    assert.equal(result.confirmed, true);
    assert.equal(result.usage, active);
    assert.deepEqual(waits, [1000, 2000]);
});

test('checkout confirmation stops after its finite pending window', async () => {
    let attempts = 0;
    const api = loadApi('./subscriptions.api.ts', {
        post: async () => ({ data: {} }),
        get: async () => { attempts += 1; return { data: { data: { source: 'free', plan: 'free' } } }; },
    });
    const result = await api.confirmCheckout('txn_pending', async () => {});
    assert.equal(result.confirmed, false);
    assert.equal(attempts, 5);
});

test('an already initialized SDK receives a fresh callback after hot reload', async () => {
    const source = readFileSync(new URL('../../../hooks/usePaddle.ts', import.meta.url), 'utf8')
        .replace('import.meta.env.VITE_PADDLE_CLIENT_TOKEN', JSON.stringify('test_fixture'));
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
    const exports = {};
    const completed = [];
    let callback;
    vm.runInNewContext(outputText, {
        exports, console,
        require: () => ({ useRef: (value) => ({ current: value }), useCallback: (fn) => fn, useEffect: (fn) => fn() }),
        window: { Paddle: {
            Initialized: true,
            Environment: { set: () => { throw new Error('Cannot reset environment after initialization'); } },
            Initialize: () => { throw new Error('Cannot initialize twice'); },
            Update: ({ eventCallback }) => { callback = eventCallback; },
            Checkout: { open: () => {} },
        } },
    });
    const hook = exports.usePaddle(async (id) => { completed.push(id); });
    await hook.openCheckout('txn_reload');
    callback({ name: 'checkout.closed', data: { transaction_id: 'txn_reload' } });
    assert.deepEqual(completed, ['txn_reload']);
});


test('driver delivery confirmation and return use authenticated driver endpoints', async () => {
    const requests = [];
    const { ordersApi } = loadApi('../../orders/api/orders.api.ts', {
        patch: async (url, payload) => { requests.push({ url, payload }); return {}; },
    });
    await ordersApi.confirmDelivery('order-id', '0000');
    await ordersApi.returnOrder('order-id', 'customer unavailable');
    await ordersApi.rejectDriverOrder('order-id', 'unable to collect');
    await ordersApi.startDriverOrder('order-id');
    assert.equal(requests[0].url, '/delivery/orders/order-id/confirm');
    assert.equal(requests[0].payload.get('pin'), '0000');
    assert.equal(requests[1].url, '/delivery/orders/order-id/return');
    assert.equal(requests[2].url, '/delivery/orders/order-id/reject');
    assert.equal(requests[3].url, '/delivery/orders/order-id/start');
});
