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
        id: 'plan-id', name: 'pro', createdAt: '2026-01-01', priceMonthly: 270,
        currency: 'EGP', paddlePriceIdMonthly: 'pri_new', features: [], limits: {},
    });
    assert.deepEqual(JSON.parse(JSON.stringify(payload)), {
        priceMonthly: 270, currency: 'EGP', features: [], limits: {},
    });
});

test('checkout stays blocked during provider cancellation and active code grants', () => {
    const { subscriptionAction } = loadApi('./subscription-policy.ts', {});
    const free = { plan: 'free', purchasedPlan: 'free', status: 'none', source: 'free', paddleSubscriptionId: null };
    assert.equal(subscriptionAction(free, 'pro'), 'checkout');
    assert.equal(subscriptionAction({ ...free, purchasedPlan: 'pro', pendingPaddleCancellation: true }, 'pro'), 'legacy');
    const active = { ...free, plan: 'pro', purchasedPlan: 'pro', status: 'active', source: 'paytabs', provider: 'paytabs', providerSubscriptionId: '11111111-1111-4111-8111-111111111111', paddleSubscriptionId: null };
    assert.equal(subscriptionAction(active, 'pro'), 'cancel');
    assert.equal(subscriptionAction(active, 'premium'), 'blocked');
    assert.equal(subscriptionAction({ ...active, cancelAtPeriodEnd: true }, 'pro'), 'scheduled');
    assert.equal(subscriptionAction({ ...active, status: 'cancelled', plan: 'free' }, 'premium'), 'checkout');
    assert.equal(subscriptionAction({ ...active, source: 'code', paddleSubscriptionId: null }, 'premium'), 'blocked');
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
        currency: 'EGP', paddlePriceIdMonthly: 'pri_month', paddlePriceIdYearly: 'pri_year',
        features: ['order_management'], limits: { products: 10 },
    };
    const update = getPlanUpdate({ ...original, priceMonthly: 20, limits: { products: 30 } }, original);
    assert.deepEqual(JSON.parse(JSON.stringify(update)), { limits: { products: 30 } });
});

test('checkout confirmation retries until provider entitlement becomes authoritative', async () => {
    let attempts = 0;
    const waits = [];
    const pending = { source: 'free', plan: 'free', paddleSubscriptionId: null };
    const active = { source: 'paytabs', provider: 'paytabs', providerSubscriptionId: '11111111-1111-4111-8111-111111111111', paymentEnvironment: 'test', billingEnvironment:'test', plan: 'pro' };
    const api = loadApi('./subscriptions.api.ts', {
        post: async () => ({ data: {data:{provider:'paytabs',environment:'test',checkoutId:'11111111-1111-4111-8111-111111111111',confirmed:true}} }),
        get: async () => ({ data: { data: ++attempts < 3 ? pending : active } }),
    });
    const result = await api.confirmCheckout('11111111-1111-4111-8111-111111111111', async (ms) => { waits.push(ms); });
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

test('checkout confirmation requires the exact PayTabs checkout and a verified backend receipt', async () => {
    const id='11111111-1111-4111-8111-111111111111';
    for(const variant of ['other-checkout','unconfirmed','reconcile-failure','wrong-provider','wrong-environment','wrong-billing-mode']) {
        const requests=[];
        const api=loadApi('./subscriptions.api.ts',{
            post:async(url,body)=>{requests.push({url,body}); if(variant==='reconcile-failure')throw new Error('unavailable'); return {data:{data:{checkoutId:id,provider:'paytabs',environment:'test',confirmed:variant!=='unconfirmed'}}};},
            get:async()=>({data:{data:{source:variant==='wrong-provider'?'paddle':'paytabs',provider:'paytabs',providerSubscriptionId:variant==='other-checkout'?'22222222-2222-4222-8222-222222222222':id,paymentEnvironment:variant==='wrong-environment'?'live':'test',billingEnvironment:variant==='wrong-billing-mode'?'live':'test',plan:'pro'}}}),
        });
        const result=await api.confirmCheckout(id,async()=>{});
        assert.equal(result.confirmed,false,variant);
        assert(requests.every(({url,body})=>url==='/subscriptions/checkout/reconcile' && body.checkoutId===id && !('transactionId' in body)));
    }
});
test('the dashboard refuses unmigrated USD catalogs and non-EGP plan edits',async()=>{
    const api=loadApi('./subscriptions.api.ts',{get:async()=>({data:{data:{plans:[{currency:'USD',pricing:{monthly:5,yearly:49.8}}]}}})});
    await assert.rejects(api.getPlans(),/egpCatalogMigrationRequired/);
    let writes=0;
    const plans=loadApi('../../subscriptions-admin/api/plans.api.ts',{patch:async()=>{writes++;}});
    await assert.rejects(plans.updateAdminPlan('id',{currency:'USD'}),/egpSubscriptionCatalogRequired/);
    assert.equal(writes,0);
});

test('an unknown or other-store checkout stops reconciliation immediately',async()=>{
    for(const status of [403,404,409]){
        let attempts=0;
        const api=loadApi('./subscriptions.api.ts',{post:async()=>{attempts++;throw {response:{status}};}});
        await assert.rejects(api.confirmCheckout('11111111-1111-4111-8111-111111111111',async()=>{}),error=>error.response.status===status);
        assert.equal(attempts,1);
    }
});
test('live checkout confirmation uses the same flow and requires a matching live receipt and entitlement',async()=>{
    const id='11111111-1111-4111-8111-111111111111';
    const api=loadApi('./subscriptions.api.ts',{
      post:async()=>({data:{data:{checkoutId:id,provider:'paytabs',environment:'live',confirmed:true}}}),
      get:async()=>({data:{data:{source:'paytabs',provider:'paytabs',providerSubscriptionId:id,paymentEnvironment:'live',billingEnvironment:'live',plan:'pro'}}}),
    });
    assert.equal((await api.confirmCheckout(id,async()=>{})).confirmed,true);
});
