import assert from 'node:assert/strict';
import test from 'node:test';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

test('live order invalidation preserves filters and populated rows, and discards stale filter responses', async () => {
    const listeners = {}, calls = [];
    let read = params => Promise.resolve({ data: [{ id: params.orderNumber || 'initial' }], meta: { totalPages: 2 } });
    const cache = { getCache: () => null, setCache() {} };
    const f = componentHarness(new URL('./OrderList.tsx', import.meta.url), {
        '../notification/live/dashboard-events': { ORDERS_CHANGED_EVENT: 'orders-changed' },
        './api/orders.api': { default: { getOrders: params => { calls.push({ ...params }); return read(params); }, getStatusCounts: () => Promise.resolve({ total: 1, pending: 1 }) } },
        '../branches/api/branches.api': { branchesApi: { findAllByStore: () => Promise.resolve([]) } },
        '../../contexts/CacheContext': { useCache: () => cache },
        '../../contexts/AuthContext': { useAuth: () => ({ user: { id: 'account-one', role: 'store_owner' }, hasPermission: () => true }) },
        '../../hooks/useSubscription': { useSubscription: () => ({}) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../types/user-role': { UserRole: { EMPLOYEE: 'employee' } },
        '../../types/order-status': { OrderStatus: Object.fromEntries(['pending','confirmed','preparing','ready','driver_assigned','out_for_delivery','delivered','cancelled','returned'].map(status=>[status.toUpperCase(),status])) },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        './components/OrderResults': { default: 'results' },
    }, [], 'default', { window: { addEventListener: (name, fn) => listeners[name] = fn, removeEventListener: name => delete listeners[name] }, document: { visibilityState: 'visible' } });
    const nodes = () => elements(f.render());
    nodes(); await f.effects(); await delay(530);
    assert.equal(nodes().find(n => n.type === 'results').props.orders[0].id, 'initial');
    nodes().find(n => n.type === 'input' && n.props.placeholder === 'orderNumberPlaceholder').props.onChange({ target: { value: 'LIVE-A' } });
    nodes(); await f.effects(); await delay(530);
    assert.equal(calls.at(-1).orderNumber, 'LIVE-A');
    let resolveOld;
    read = () => new Promise(resolve => { resolveOld = resolve; });
    listeners['orders-changed'](); await delay(230);
    assert.equal(nodes().find(n => n.type === 'results').props.loading, false);
    assert.equal(nodes().find(n => n.type === 'results').props.orders[0].id, 'LIVE-A');
    nodes().find(n => n.type === 'input' && n.props.placeholder === 'orderNumberPlaceholder').props.onChange({ target: { value: 'LIVE-B' } });
    read = () => Promise.resolve({ data: [{ id: 'LIVE-B' }], meta: { totalPages: 1 } });
    nodes(); await f.effects(); resolveOld({ data: [{ id: 'stale-A' }] }); await delay(530);
    assert.equal(nodes().find(n => n.type === 'results').props.orders[0].id, 'LIVE-B');
    assert.equal(calls.at(-1).orderNumber, 'LIVE-B');
    f.unmount(); assert.equal(listeners['orders-changed'], undefined);
});
