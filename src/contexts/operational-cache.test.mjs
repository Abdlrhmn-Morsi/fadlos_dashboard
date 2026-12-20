import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../test-utils/component-harness.mjs';

function cacheFixture() {
    const entries = new Map([
        ['delivery_drivers:{"status":"ACCEPTED"}', { data: [{ driverType: 'STORE_DRIVER' }] }],
        ['dashboard-stats:{"userId":"owner","storeId":"store"}', { revenue: 185 }],
        ['analytics-stats:{"period":"7d"}', { revenue: 185 }],
        ['clients:{"page":1}', { data: [{ id: 'client', totalSpent: 635 }] }],
        ['orders:{"page":1}', { data: [{ id: 'order', isSettled: false }] }],
        ['order-order', { isSettled: false }],
        ['catalogue', { name: 'Unaffected catalogue' }],
    ]);
    return {
        entries,
        getCache(key) { return entries.get(key) ?? null; },
        setCache(key, value) { entries.set(key, value); },
        invalidateCache(keys) {
            for (const key of Array.isArray(keys) ? keys : [keys]) {
                for (const stored of entries.keys()) if (stored === key || stored.startsWith(`${key}:`)) entries.delete(stored);
            }
        },
    };
}
function operationalModule() {
    const path = new URL('./operational-cache.ts', import.meta.url);
    if (!existsSync(path)) return {};
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
    return exports;
}
const common = {
    'react-i18next': { useTranslation: () => ({ t: key => key, i18n: { language: 'en' } }) },
    '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
    '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
    '../../utils/toast': { toast: { success() {}, error() {} } },
    '../../../utils/toast': { toast: { success() {}, error() {} } },
    'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({}), useLocation: () => ({}), useSearchParams: () => [new URLSearchParams('mainTab=incoming'), () => {}] },
};

test('accepting an existing driver transition invalidates cached My Drivers and dashboard data', async () => {
    const cache = cacheFixture();
    const request = { id: 'transition', status: 'TRANSITION_OFFER', type: 'TO_FREELANCER', initiatedBy: 'DRIVER', requestedDriverType: 'FREELANCER', requestToken: '11111111-1111-4111-8111-111111111111' };
    const hiring = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/delivery/hiring-request-actions.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: hiring });
    let accepted = 0;
    const page = componentHarness(new URL('../features/delivery/pages/DeliveryDriversPage.tsx', import.meta.url), {
        ...common,
        '../../../contexts/CacheContext': { useCache: () => cache },
        '../../../contexts/operational-cache': operationalModule(),
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        '../../../hooks/useSubscription': { useSubscription: () => ({ usage: null }) },
        '../../../components/ui/ConfirmationModal': { default: 'ConfirmationModal' },
        '../hiring-request-actions': hiring,
        '../api/delivery-drivers.api': { respondToTransition: async (id, accept, reason, token) => { assert.equal(id, request.id); assert.equal(accept, true); assert.equal(token, request.requestToken); accepted++; return {}; }, getReceivedHiringRequests: async () => ({ data: [] }), getSentHiringRequests: async () => ({ data: [] }), getPendingCounts: async () => ({}) },
    }, [false, { requests: [request], page: 1, totalPages: 1 }, { requests: [], page: 1, totalPages: 1 }, false, null, null, request.id, request]);
    const view = page.render();
    await elements(view).find(element => element.type === 'ConfirmationModal' && element.props.isOpen).props.onConfirm();
    assert.equal(accepted, 1);
    assert.equal(cache.entries.has('delivery_drivers:{"status":"ACCEPTED"}'), false);
    assert.equal(cache.entries.has('dashboard-stats:{"userId":"owner","storeId":"store"}'), false);
    assert.equal(cache.entries.has('catalogue'), true);
});

test('cash collection invalidates old totals, order lists and the settled order detail', async () => {
    const cache = cacheFixture();
    const page = componentHarness(new URL('../features/orders/CashSettlement.tsx', import.meta.url), {
        ...common,
        '../../contexts/CacheContext': { useCache: () => cache },
        '../../contexts/operational-cache': operationalModule(),
        '../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        './api/settlements.api': { default: { createSettlement: async () => ({}), getPendingCollections: async () => [] } },
    }, [[], false, null, { deliveryId: 'driver' }, [], ['order'], false, true]);
    elements(page.render()).find(element => element.type === 'button' && element.props['aria-label'] === 'common:confirm').props.onClick();
    await new Promise(resolve => setImmediate(resolve));
    for (const key of ['dashboard-stats:{"userId":"owner","storeId":"store"}', 'analytics-stats:{"period":"7d"}', 'orders:{"page":1}', 'order-order']) assert.equal(cache.entries.has(key), false, key);
    assert.equal(cache.entries.has('catalogue'), true);
});

test('Sync Stats fetches repaired client data instead of reusing stale client cache', async () => {
    const cache = cacheFixture();
    let reads = 0;
    const page = componentHarness(new URL('../features/clients/ClientList.tsx', import.meta.url), {
        ...common,
        '../../contexts/CacheContext': { useCache: () => ({ ...cache, getCache: key => key === 'clients' ? cache.entries.get('clients:{"page":1}') : null }) },
        '../../contexts/operational-cache': operationalModule(),
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
        '../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } },
        './ClientToolbar': { default: 'ClientToolbar' },
        './api/clients.api': { default: { syncClientStats: async () => ({}), getStoreClients: async () => { reads++; return { data: [{ id: 'client', totalSpent: 530, returnedOrders: 2 }] }; } } },
        '../notification/api/promotions.api': { PromotionTargetType: { ALL_CLIENTS: 'all' } },
    }, [[], false]);
    await elements(page.render()).find(element => element.type === 'ClientToolbar').props.onSync();
    assert.equal(reads, 1);
    assert.equal(page.states[0][0].totalSpent, 530);
    assert.equal(page.states[0][0].returnedOrders, 2);
    assert.equal(cache.entries.has('analytics-stats:{"period":"7d"}'), false);
});
