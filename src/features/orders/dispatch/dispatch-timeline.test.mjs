import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';
function load(path, deps = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: id => deps[id] });
    return exports;
}
const clocks = load('./dispatch-timeline.ts');
const orderFilters = load('./dispatch-order-filters.ts');
const deadline = '2026-12-20T10:02:00Z';
const now = Date.parse('2026-12-20T10:01:30Z');
const matching = { state: 'awaiting_response', orderId: 'order', searchStartedAt: '2026-12-20T10:00:00Z', searchDeadline: '2026-12-20T10:10:00Z' };
const attempt = { id: 'offer', driver: { id: 'driver', name: 'QA Driver', avatarUrl: null }, driverType: 'FREELANCER', offeredAt: '2026-12-20T10:00:00Z', deadline, respondedAt: null, outcome: 'pending', current: true };
const order = { orderId: 'order', orderNumber: 'ORD-01', orderStatus: 'preparing', destination: {}, matching, attempts: [attempt], nextCandidate: null, currentDriver: null, branch: null };

test('elapsed clocks clamp at zero, preserve response windows and never infer an outcome', () => {
    assert.equal(clocks.remainingSeconds(deadline, now), 30);
    assert.equal(clocks.remainingSeconds(deadline, now + 120000), 0);
    assert.equal(clocks.remainingSeconds('bad', now), null);
    assert.equal(clocks.durationClock(600), '10:00');
    assert.equal(clocks.durationClock(30), '00:30');
    assert.equal(clocks.durationClock(null), '—');
    assert.equal(clocks.responseWindow(attempt.offeredAt, deadline), 120);
});
test('subsecond offer creation does not add a second to the response limit', () => {
    assert.equal(clocks.durationClock(clocks.responseWindow('2026-12-20T10:00:00.196Z', '2026-12-20T10:05:00.300Z')), '05:00');
    assert.equal(clocks.durationClock(120.104), '02:00');
    assert.equal(clocks.durationClock(15.104), '00:15');
    assert.equal(clocks.remainingSeconds(deadline, Date.parse(deadline) - 104), 1);
    assert.equal(clocks.durationClock(clocks.remainingSeconds(deadline, Date.parse(deadline) - 104)), '00:01');
});
for (const status of ['cancelled', 'returned', 'delivered']) {
    test(`${status} history retains the order link without pickup/reassignment controls`, () => {
        const f = componentHarness(new URL('./DispatchOrderCard.tsx', import.meta.url), {
            'react-router-dom': { Link: 'a' }, 'react-i18next': { useTranslation: () => ({ t: key => key }) }, './dispatch-timeline': clocks,
            '../../../utils/time-format': { formatClock: value => value },
        });
        const nodes = elements(f.render({ order: { ...order, orderStatus: status, matching: { ...matching, state: 'complete', tripId: 'retained-history-trip' } }, now, isRTL: false, canAssign: true, onTripControls() {} }));
        assert(!nodes.some(n => n.type === 'button' && n.props.children === 'timeline.managePickup'));
        assert(nodes.some(n => n.type === 'a' && n.props.to === '/orders/order'));
    });
}
test('driver connectors preserve completed attempts and use elapsed response time without inventing a response', () => {
    const app = componentHarness(new URL('./DispatchDriverTimeline.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t: key => key }) }, './dispatch-timeline': clocks, '../../../utils/time-format': { formatClock: value => value } });
    const props = { order: { ...order, nextCandidate: { id: 'next', name: 'Next Driver' }, attempts: [{ ...attempt, id: 'declined', outcome: 'declined', current: false }, attempt] }, now, isRTL: false };
    let nodes = elements(app.render(props));
    let bars = nodes.filter(node => node.props?.className === 'dispatch-driver-connector');
    assert.equal(bars.length, 2);
    assert.equal(bars[0].props.children.props.style.transform, 'scaleX(1)');
    assert.equal(bars[1].props.children.props.style.transform, 'scaleX(0.75)');
    nodes = elements(app.render({ ...props, now: now + 120000 }));
    bars = nodes.filter(node => node.props?.className === 'dispatch-driver-connector');
    assert.equal(bars[1].props.children.props.style.transform, 'scaleX(1)');
    assert(nodes.some(node => node.props?.['data-outcome'] === 'pending'));
});
for (const lang of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${lang}/orders.json`, import.meta.url)));
    const t = (key, values = {}) => {
        let value = key.split('.').reduce((x, k) => x?.[k], strings) || values.defaultValue || key;
        for (const [k, v] of Object.entries(values)) value = value.replaceAll(`{{${k}}}`, v);
        return value;
    };
    test(`driver timeline retains declines, timeout and withdrawal with a server-confirmed current countdown (${lang})`, () => {
        const f = componentHarness(new URL('./DispatchDriverTimeline.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) }, './dispatch-timeline': clocks,
            '../../../utils/time-format': { formatClock: value => value },
        });
        const history = [
            { ...attempt, id: 'declined', outcome: 'declined', current: false },
            { ...attempt, id: 'expired', outcome: 'timed_out', current: false },
            { ...attempt, id: 'withdrawn', outcome: 'withdrawn', current: false }, attempt,
        ];
        let nodes = elements(f.render({ order: { ...order, attempts: history }, now, isRTL: lang === 'ar' }));
        for (const status of ['declined', 'timed_out', 'withdrawn', 'pending']) assert(nodes.some(n => n.props?.['data-outcome'] === status));
        assert(nodes.some(n => n.props?.role === 'timer' && n.props.children === '00:30'));
        assert.equal(nodes.filter(n => n.props?.['aria-current'] === 'step').length, 1);
        nodes = elements(f.render({ order, now: now + 120000, isRTL: false }));
        assert(nodes.some(n => n.props?.children === strings.timeline.checkingResponse));
        assert(nodes.some(n => n.props?.['data-outcome'] === 'pending'));
        assert(!nodes.some(n => n.props?.['data-outcome'] === 'timed_out'));
    });
    test(`older attempts expand without losing recorded drivers (${lang})`, () => {
        const f = componentHarness(new URL('./DispatchDriverTimeline.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) }, './dispatch-timeline': clocks, '../../../utils/time-format': { formatClock: value => value } });
        const props = { order: { ...order, attempts: Array.from({ length: 8 }, (_, i) => ({ ...attempt, id: String(i), current: i === 7 })) }, now, isRTL: false };
        let nodes = elements(f.render(props));
        assert.equal(nodes.filter(n => n.props?.['data-outcome']).length, 4);
        nodes.find(n => n.type === 'button' && n.props['aria-expanded'] === false).props.onClick();
        nodes = elements(f.render(props));
        assert.equal(nodes.filter(n => n.props?.['data-outcome']).length, 8);
    });
    test(`overdue accepted pickup stays distinct from delivery and exposes its controls (${lang})`, () => {
        let opened = 0;
        const f = componentHarness(new URL('./DispatchOrderCard.tsx', import.meta.url), {
            'react-router-dom': { Link: 'a' }, 'react-i18next': { useTranslation: () => ({ t }) }, './dispatch-timeline': clocks,
            '../../../utils/time-format': { formatClock: value => value },
        });
        const nodes = elements(f.render({ order: { ...order, pickupOverdue: true, pickupCutoff: deadline, matching: { ...matching, state: 'assigned', tripId: 'trip' } }, now, isRTL: false, canAssign: true, onTripControls: () => opened++ }));
        assert(nodes.some(n => n.props?.children === strings.timeline.pickupOverdue));
        nodes.find(n => n.type === 'button' && n.props.children === strings.timeline.managePickup).props.onClick();
        assert.equal(opened, 1);
        assert(!nodes.some(n => n.props?.children === strings.timeline.delivered));
    });
    test(`cancelled orders never imply driver confirmation or completed delivery (${lang})`, () => {
        const f = componentHarness(new URL('./DispatchOrderCard.tsx', import.meta.url), {
            'react-router-dom': { Link: 'a' }, 'react-i18next': { useTranslation: () => ({ t }) }, './dispatch-timeline': clocks,
        });
        const nodes = elements(f.render({ order: { ...order, orderStatus: 'cancelled', matching: { ...matching, state: 'complete' } }, now, isRTL: false, canAssign: false }));
        assert(!nodes.some(n => n.props?.className === 'dispatch-fulfilment-strip'));
    });
}
test('one visible-page poll supplies all cards; ticks do not request data, and cleanup cancels updates', async () => {
    const intervals = new Map(), handlers = new Map(); let reads = 0;
    const result = { data: { orders: [order], settings: { enabled: true, configured: true }, serverNow: new Date(now).toISOString() }, meta: { page: 1, total: 1, totalPages: 1 } };
    const document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
    const f = componentHarness(new URL('./DispatchOrderWorkspace.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) }, 'react-router-dom': { Link: 'a' },
        './dispatch-order-filters': orderFilters,
        '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } }, '../../../types/permissions': { Permissions: {} },
        '../../notification/live/dashboard-events': { ORDERS_CHANGED_EVENT: 'orders-changed' },
        './dispatch.api': { dispatchApi: { orderTimeline: async () => { reads++; return result; } } },
    }, [], 'default', { AbortController, document, window: { setInterval: (fn, ms) => { intervals.set(ms, fn); return ms; }, clearInterval: id => intervals.delete(id), addEventListener: (n, fn) => handlers.set(n, fn), removeEventListener: n => handlers.delete(n) } });
    f.render({ onTrips() {} }); await f.effects();
    assert.equal(reads, 1);
    intervals.get(1000)(); assert.equal(reads, 1);
    document.visibilityState = 'hidden'; intervals.get(5000)(); assert.equal(reads, 1);
    document.visibilityState = 'visible'; handlers.get('orders-changed')(); await new Promise(resolve => setImmediate(resolve)); assert.equal(reads, 2);
    const nodes = elements(f.render({ onTrips() {} }));
    assert(nodes.some(n => n.props?.order?.orderId === 'order'));
    f.unmount(); assert.equal(intervals.size, 0); assert.equal(handlers.size, 0);
});
test('order timeline requests are paginated and preserve abort signals', async () => {
    const calls = []; const signal = {};
    const { dispatchApi } = load('./dispatch.api.ts', { '../../../services/api': { default: { get: async (...args) => { calls.push(args); return { data: { data: { orders: [] }, meta: { total: 0 } } }; } } } });
    const page = await dispatchApi.orderTimeline({ page: 2, status: 'history', search: 'QA', orderStatus: 'delivered', createdFrom: '2026-12-20T00:00:00Z', createdTo: '2026-12-21T00:00:00Z' }, signal);
    assert.equal(calls[0][1].params.search, 'QA'); assert.equal(calls[0][1].params.orderStatus, 'delivered'); assert.equal(calls[0][1].params.createdTo, '2026-12-21T00:00:00Z');
    assert.equal(calls[0][0], '/dispatch/store/orders'); assert.equal(calls[0][1].params.page, 2); assert.equal(calls[0][1].params.limit, undefined); assert.equal(calls[0][1].params.status, 'history'); assert.equal(calls[0][1].signal, signal); assert.equal(page.meta.total, 0);
});

test('an account or branch change hides the old timeline before the next response arrives', async () => {
    let user = { id: 'one', storeId: 'store-one', role: 'store_owner', branchId: 'branch-one' };
    let next = { ...order, orderId: 'old-order' };
    const f = componentHarness(new URL('./DispatchOrderWorkspace.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) }, 'react-router-dom': { Link: 'a' },
        './dispatch-order-filters': orderFilters,
        '../../../contexts/AuthContext': { useAuth: () => ({ user, hasPermission: () => true }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } }, '../../../types/permissions': { Permissions: {} },
        '../../notification/live/dashboard-events': { ORDERS_CHANGED_EVENT: 'orders-changed' },
        './dispatch.api': { dispatchApi: { orderTimeline: async () => ({ data: { orders: [next], settings: {}, serverNow: new Date().toISOString() }, meta: { page: 1, total: 1, totalPages: 1 } }) } },
    }, [], 'default', { AbortController, document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }, window: { setInterval: () => 1, clearInterval() {}, addEventListener() {}, removeEventListener() {} } });
    f.render({ onTrips() {} }); await f.effects();
    assert(elements(f.render({ onTrips() {} })).some(n => n.props?.order?.orderId === 'old-order'));
    user = { ...user, branchId: 'branch-two' }; next = { ...order, orderId: 'new-order' };
    assert(!elements(f.render({ onTrips() {} })).some(n => n.props?.order?.orderId === 'old-order'));
    await f.effects();
    assert(elements(f.render({ onTrips() {} })).some(n => n.props?.order?.orderId === 'new-order'));
    f.unmount();
});

for (const lang of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${lang}/orders.json`, import.meta.url)));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) || key;
    test(`customer summary links one avatar/name identity, hides phone and respects both permissions (${lang})`, () => {
        const app = componentHarness(new URL('./DispatchCustomerSummary.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) }, 'react-router-dom': { Link: 'a' } });
        const props = { customer: { id: 'customer/id', name: 'Snapshot Customer', avatarUrl: '/customer.png', phone: '+20 100 000 0000' }, canView: true, canOpenDetails: true, isRTL: lang === 'ar' };
        let nodes = elements(app.render(props));
        assert(nodes.some(node => node.props?.children === 'Snapshot Customer'));
        assert.equal(nodes.find(node => node.type === 'a').props.to, '/clients/customer%2Fid');
        assert(!nodes.some(node => node.props?.href?.startsWith('tel:')));
        assert(!nodes.some(node => node.props?.children === props.customer.phone));
        const image = nodes.find(node => node.type === 'img');
        assert.equal(image.props.src, '/customer.png');
        image.props.onError();
        nodes = elements(app.render(props));
        assert(!nodes.some(node => node.type === 'img'));
        assert(nodes.some(node => node.props?.children === 'SC'));
        nodes = elements(app.render({ ...props, canOpenDetails: false }));
        assert(!nodes.some(node => node.type === 'a'));
        assert(nodes.some(node => node.props?.children === 'Snapshot Customer'));
        nodes = elements(app.render({ ...props, canView: false }));
        assert(!nodes.some(node => node.props?.children === 'Snapshot Customer'));
        assert(!nodes.some(node => node.type === 'a'));
        assert(nodes.some(node => node.props?.children === strings.timeline.customerRestricted));
        nodes = elements(app.render({ ...props, customer: { ...props.customer, id: null } }));
        assert(!nodes.some(node => node.type === 'a'));
    });
    test(`driver identities navigate with the dispatch return route only when permitted (${lang})`, () => {
        const app = componentHarness(new URL('./DispatchDriverTimeline.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) }, 'react-router-dom': { Link: 'a' } }, [], 'DriverIdentity');
        const props = { driver: { ...attempt.driver, id: 'driver/id' }, subtitle: 'Freelancer', canViewDetails: true };
        let nodes = elements(app.render(props));
        const link = nodes.find(node => node.type === 'a');
        assert.equal(link.props.to, '/delivery-drivers/driver%2Fid');
        assert.equal(link.props.state.from, '/orders/dispatch');
        nodes = elements(app.render({ ...props, canViewDetails: false }));
        assert(!nodes.some(node => node.type === 'a'));
        nodes = elements(app.render({ ...props, driver: null }));
        assert(!nodes.some(node => node.type === 'a'));
    });
    test(`offer detail disclosure keeps timestamps separate from compact driver outcomes (${lang})`, () => {
        const app = componentHarness(new URL('./DispatchDriverTimeline.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) }, './dispatch-timeline': clocks, '../../../utils/time-format': { formatClock: value => value } });
        const props = { order, now, isRTL: lang === 'ar' };
        let nodes = elements(app.render(props));
        const toggle = nodes.find(node => node.type === 'button' && node.props['aria-controls']?.startsWith('dispatch-response-details'));
        assert.equal(toggle.props['aria-expanded'], false);
        toggle.props.onClick();
        nodes = elements(app.render(props));
        assert.equal(nodes.find(node => node.props?.id === toggle.props['aria-controls']).props['aria-hidden'], false);
        assert(nodes.some(node => node.props?.role === 'timer' && node.props.children === '00:30'));
    });
}

for (const nextCandidate of [null, { id: 'next', name: 'Next Driver' }]) {
    test(`a next-driver step exists only for a real candidate: ${!!nextCandidate}`, () => {
        const app = componentHarness(new URL('./DispatchDriverTimeline.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t: key => key }) }, './dispatch-timeline': clocks, '../../../utils/time-format': { formatClock: value => value } });
        const props = { order: { ...order, nextCandidate }, now, isRTL: true };
        let nodes = elements(app.render(props));
        assert.equal(nodes.filter(n => n.props?.className === 'dispatch-next-candidate').length, nextCandidate ? 1 : 0);
        assert.equal(nodes.filter(n => n.props?.className === 'dispatch-driver-connector').length, nextCandidate ? 1 : 0);
        nodes = elements(app.render({ ...props, now: now + 600000 }));
        assert(!nodes.some(n => n.props?.className === 'dispatch-next-candidate'));
    });
}
for (const lang of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${lang}/orders.json`, import.meta.url)));
    const t = key => key.split('.').reduce((v, k) => v?.[k], strings) || key;
    test(`availability, cooldown and exhausted drivers are explained without inventing progress (${lang})`, () => {
        const app = componentHarness(new URL('./DispatchSearchActivity.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) }, './dispatch-timeline': clocks });
        for (const kind of ['waiting_availability', 'cooldown', 'waiting_new_driver']) {
            const props = { order: { ...order, attempts: [], matching: { ...matching, state: 'retrying' }, searchActivity: { kind, nextCheckAt: new Date(now + 15000).toISOString(), nextEligibleAt: new Date(now + 45000).toISOString() } }, now };
            let nodes = elements(app.render(props));
            assert(nodes.some(n => n.props?.children === strings.timeline.activity[kind].title));
            assert(nodes.some(n => n.props?.children === '00:15'));
            nodes = elements(app.render({ ...props, now: now + 20000 }));
            assert(nodes.some(n => Array.isArray(n.props?.children) && n.props.children.includes(strings.timeline.activity.waitingUpdate)));
            nodes = elements(app.render({ ...props, now: now + 600000 }));
            assert(nodes.some(n => n.props?.children === strings.timeline.activity.confirming_end.title));
        }
        const nodes = elements(app.render({ order: { ...order, matching: { ...matching, state: 'needs_attention', reason: 'search_ended' }, attempts: [] }, now }));
        assert(!nodes.some(n => n.props?.className === 'dispatch-search-activity'));
    });
}

for (const lang of ['en', 'ar']) {
    test(`order cards show the original placement date and 12-hour time (${lang})`, () => {
        const format = load('../../../utils/time-format.ts');
        const app = componentHarness(new URL('./DispatchOrderCard.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t: key => key }) },
            'react-router-dom': { Link: 'a' }, './dispatch-timeline': clocks,
            '../../../utils/time-format': format,
        });
        const createdAt = '2026-12-21T14:39:33.000Z';
        const nodes = elements(app.render({ order: { ...order, createdAt }, now, isRTL: lang === 'ar', canAssign: false }));
        const time = nodes.find(n => n.type === 'time');
        assert.equal(time.props.dateTime, createdAt);
        const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
        assert.equal(time.props.children, new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, numberingSystem: 'latn' }).format(new Date(createdAt)));
        assert.match(time.props.children, lang === 'ar' ? /[صم]/ : /AM|PM/);
    });
}

test('order card exposes only server-eligible kitchen actions to permitted users', () => {
    const app = componentHarness(new URL('./DispatchOrderCard.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t: key => key }) }, 'react-router-dom': { Link: 'a' }, './dispatch-timeline': clocks, './RecoverOrderAction': { default:'preparation-actions' } });
    const props = {order:{...order,matching:{...matching,canUpdatePreparation:true,canPrepareFreshFood:false}},now,isRTL:false,canAssign:true,canRecover:true,onUpdatePreparation(){},onReprepare(){}};
    let nodes=elements(app.render(props)); const action=nodes.find(n=>n.type==='preparation-actions');
    assert.equal(action.props.canUpdatePreparation,true); assert.equal(action.props.canPrepareFreshFood,false);
    assert(!elements(app.render({...props,canRecover:false})).some(n=>n.type==='preparation-actions'));
    assert(!elements(app.render({...props,order:{...order,matching}})).some(n=>n.type==='preparation-actions'));
});
