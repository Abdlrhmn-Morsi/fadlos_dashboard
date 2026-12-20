import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';
function load(path) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
    return exports;
}
const helpers = load('./dispatch-order-filters.ts');
const sampleOrder = { orderId: 'sample', orderNumber: 'ORD-01', orderStatus: 'preparing', matching: { state: 'searching' }, attempts: [] };
function workspace(read) {
    const timers = new Map(), polls = new Map(); let sequence = 0;
    const translate = key => key;
    const f = componentHarness(new URL('./DispatchOrderWorkspace.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: translate }) }, 'react-router-dom': { Link: 'a' },
        './dispatch-order-filters': helpers,
        '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } }, '../../../types/permissions': { Permissions: {} },
        '../../notification/live/dashboard-events': { ORDERS_CHANGED_EVENT: 'changed' },
        './dispatch.api': { dispatchApi: { orderTimeline: read } },
    }, [], 'default', { AbortController, document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }, window: { setInterval: (fn, ms) => { polls.set(ms, fn); return ms; }, clearInterval: ms => polls.delete(ms), setTimeout: fn => { timers.set(++sequence, fn); return sequence; }, clearTimeout: id => timers.delete(id), addEventListener() {}, removeEventListener() {} } });
    return { f, timers, polls, render: () => elements(f.render({ onTrips() {} })) };
}
function response(query, total = 41, id = 'sample') {
    const available = Math.max(0, Math.min(20, total - (query.page - 1) * 20));
    return { data: { orders: available ? [{ ...sampleOrder, orderId: id }] : [], settings: {}, serverNow: new Date().toISOString() }, meta: { page: query.page, limit: 20, total, totalPages: Math.ceil(total / 20) } };
}
const filterNode = nodes => nodes.find(node => node.props?.onSearch && node.props?.onChange);
const pagerNode = nodes => nodes.find(node => node.props?.onPageChange && 'count' in node.props);

test('default date is today in local time and page size is left to the backend', () => {
    const filters = helpers.defaultOrderFilters(new Date(2026, 11, 20, 0, 15));
    assert.equal(filters.placedOn, '2026-12-20');
    assert.equal(helpers.timelineQuery(filters).limit, undefined);
});

test('local date boundaries include one calendar day and handle month rollover without UTC-day assumptions', () => {
    const range = helpers.orderDateRange('2026-12-31');
    const start = new Date(range.createdFrom), end = new Date(range.createdTo);
    assert.equal(start.getFullYear(), 2026); assert.equal(start.getMonth(), 11); assert.equal(start.getDate(), 31); assert.equal(start.getHours(), 0);
    assert.equal(end.getFullYear(), 2027); assert.equal(end.getMonth(), 0); assert.equal(end.getDate(), 1); assert.equal(end.getHours(), 0);
    for (const day of ['', 'bad', '2026-02-30']) assert.equal(Object.keys(helpers.orderDateRange(day)).length, 0);
    const query = helpers.timelineQuery({ ...helpers.defaultOrderFilters(), search: ' QA ', placedOn: '2026-12-31' });
    assert.equal(query.search, 'QA'); assert.equal(query.createdFrom, range.createdFrom); assert.equal(query.createdTo, range.createdTo);
    assert(!('placedOn' in query)); assert(!('orderStatus' in query));
});

for (const lang of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${lang}/orders.json`, import.meta.url)));
    const t = (key, values = {}) => {
        let text = key.split('.').reduce((value, part) => value?.[part], strings) || key;
        for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{{${name}}}`, value);
        return text;
    };
    test(`history and open filters use the correct status choices and restrict customer search copy (${lang})`, () => {
        const changes = [];
        const app = componentHarness(new URL('./DispatchOrderFilters.tsx', import.meta.url), { './dispatch-order-filters': helpers, 'react-i18next': { useTranslation: () => ({ t }) } });
        const props = { filters: { ...helpers.defaultOrderFilters() }, search: '', canSearchCustomer: true, onSearch() {}, onChange: patch => changes.push(patch) };
        let nodes = elements(app.render(props));
        assert(nodes.some(node => node.type === 'input' && node.props.placeholder === strings.timeline.searchCustomer));
        assert(nodes.some(node => node.type === 'option' && node.props.value === 'preparing'));
        assert(!nodes.some(node => node.type === 'option' && node.props.value === 'delivered'));
        nodes = elements(app.render({ ...props, canSearchCustomer: false, filters: { ...props.filters, status: 'history' } }));
        assert(nodes.some(node => node.type === 'input' && node.props.placeholder === strings.timeline.searchOrder));
        assert(nodes.some(node => node.type === 'option' && node.props.value === 'delivered'));
        assert(!nodes.some(node => node.type === 'option' && node.props.value === 'preparing'));
        assert.equal(nodes.filter(node => node.type === 'select').length, 1);
    });
    test(`pager reports filtered range and a real single/empty page (${lang})`, () => {
        const app = componentHarness(new URL('./DispatchOrderPager.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) } });
        let nodes = elements(app.render({ page: 3, limit: 10, total: 25, totalPages: 3, count: 5 }));
        assert(nodes.some(node => node.props?.children === t('timeline.resultsRange', { from: 21, to: 25, total: 25 })));
        nodes = elements(app.render({ page: 1, limit: 10, total: 0, totalPages: 0, count: 0 }));
        const pager = nodes.find(node => node.props?.alwaysVisible);
        assert.equal(pager.props.totalPages, 1);
        assert(nodes.some(node => node.props?.children === t('timeline.resultsRange', { from: 0, to: 0, total: 0 })));
    });
}

test('shared pagination keeps its default behavior and opts into disabled single-page controls', () => {
    const app = componentHarness(new URL('../../../components/common/Pagination.tsx', import.meta.url), { '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) }, 'react-i18next': { useTranslation: () => ({ t: key => key }) } });
    const props = { currentPage: 1, totalPages: 1, onPageChange() {} };
    assert.equal(app.render(props), null);
    const nodes = elements(app.render({ ...props, alwaysVisible: true, ariaLabel: 'Order pages' }));
    assert.equal(nodes.find(node => node.type === 'nav').props['aria-label'], 'Order pages');
    assert.equal(nodes.filter(node => node.type === 'button' && node.props.disabled).length, 4);
    assert(nodes.some(node => node.props?.['aria-current'] === 'page'));
});

test('filters reset to page one; History preserves common filters and clears incompatible order status', async () => {
    const calls = [];
    const { f, render } = workspace(async query => { calls.push(query); return response(query, query.status === 'history' ? 0 : 41); });
    render(); await f.effects();
    pagerNode(render()).props.onPageChange(3);
    assert(!render().some(node => node.props?.order));
    await f.effects(); assert.equal(calls.at(-1).page, 3);
    filterNode(render()).props.onChange({ orderStatus: 'preparing', placedOn: '2026-12-20' });
    render(); await f.effects();
    assert.equal(calls.at(-1).page, 1); assert.equal(calls.at(-1).orderStatus, 'preparing'); assert(calls.at(-1).createdFrom);
    render().find(node => node.type === 'button' && node.props.children === 'timeline.filters.history').props.onClick();
    render(); await f.effects();
    assert.equal(calls.at(-1).status, 'history'); assert.equal(calls.at(-1).page, 1); assert(!('orderStatus' in calls.at(-1))); assert(calls.at(-1).createdFrom);
    assert.equal(pagerNode(render()).props.total, 0);
    filterNode(render()).props.onChange({ placedOn: '' }); render(); await f.effects();
    assert.equal(calls.at(-1).status, 'history'); assert(!('createdFrom' in calls.at(-1)));
    assert(render().some(node => node.props?.children === 'timeline.emptyHistory'));
    f.unmount();
});

test('search is debounced, query changes hide stale results, and a late response cannot replace the newer search', async () => {
    const calls = [], pending = new Map();
    const { f, timers, render } = workspace(query => {
        calls.push(query);
        if (!query.search) return Promise.resolve(response(query));
        return new Promise(resolve => pending.set(query.search, () => resolve(response(query, 1, query.search))));
    });
    render(); await f.effects();
    filterNode(render()).props.onSearch(' alpha '); render(); await f.effects();
    assert.equal(calls.length, 1); assert.equal(timers.size, 1);
    [...timers.values()][0](); render(); await f.effects();
    assert.equal(calls.at(-1).search, 'alpha'); assert(!render().some(node => node.props?.order));
    filterNode(render()).props.onSearch('beta'); render(); await f.effects();
    [...timers.values()][0](); render(); await f.effects();
    pending.get('beta')(); await new Promise(resolve => setImmediate(resolve));
    assert(render().some(node => node.props?.order?.orderId === 'beta'));
    pending.get('alpha')(); await new Promise(resolve => setImmediate(resolve));
    assert(!render().some(node => node.props?.order?.orderId === 'alpha'));
    f.unmount(); assert.equal(timers.size, 0);
});

test('a quiet refresh moves a vanished final page to the new last page', async () => {
    let total = 41; const calls = [];
    const { f, polls, render } = workspace(async query => { calls.push(query); return response(query, total); });
    render(); await f.effects();
    pagerNode(render()).props.onPageChange(3); render(); await f.effects();
    total = 39; polls.get(5000)(); await new Promise(resolve => setImmediate(resolve));
    render(); await f.effects();
    assert.equal(calls.at(-1).page, 2); assert.equal(pagerNode(render()).props.page, 2); assert.equal(pagerNode(render()).props.totalPages, 2);
    f.unmount();
});
