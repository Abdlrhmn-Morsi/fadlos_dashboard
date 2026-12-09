import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

test('actual status submissions refresh visible rows, every status count and cached dashboard without reloading', async () => {
    const server = [{ id: 'c2', name: 'Store C2', status: 'active' }, { id: 'c9', name: 'Store C9', status: 'pending' }];
    const values = { rows: [], loading: false, filters: { search: 'Store', status: '', cityId: 'city' }, pagination: { page: 2, limit: 10, total: 2, totalPages: 2 } };
    const requests = [], invalidated = [];
    let summaryReads = 0;
    const api = {
        getStores: async params => { requests.push({ ...params }); return { stores: server.map(store => ({ ...store })), meta: { total: 2, totalPages: 2 } }; },
        getStoreStatsSummary: async () => { summaryReads++; return Object.fromEntries(['active', 'pending', 'inactive', 'suspended'].map(status => [status, server.filter(store => store.status === status).length])); },
        updateStoreStatus: async (id, data) => { server.find(store => store.id === id).status = data.status; },
    };
    const shared = {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../api/stores.api': api,
    };
    const list = componentHarness(new URL('./StoresList.tsx', import.meta.url), {
        ...shared,
        'react-router-dom': { useNavigate: () => () => {}, Link: 'a' },
        'recoil': { useRecoilState: key => [values[key], value => { values[key] = typeof value === 'function' ? value(values[key]) : value; }] },
        '../store/stores.store': { storesState: 'rows', storesLoadingState: 'loading', storesFiltersState: 'filters', storesPaginationState: 'pagination' },
        '../../cities/api/cities.api': { getCities: async () => [] },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache: key => invalidated.push(key) }) },
        './StoreStatusModal': { default: 'StoreStatusModal' },
        '../../../utils/detail-links': { detailPath: (_, store) => `/stores/${store.id}` },
    });
    list.render();
    await list.effects();
    assert.deepEqual(list.states[2], { active: 1, pending: 1, inactive: 0, suspended: 0 });
    for (const status of ['active', 'inactive', 'active']) {
        elements(list.render()).filter(element => element.props?.action === 'actions')[1].props.onClick();
        const props = elements(list.render()).find(element => element.type === 'StoreStatusModal').props;
        const modal = componentHarness(new URL('./StoreStatusModal.tsx', import.meta.url), {
            ...shared,
            '../../../utils/toast': { toast: { success() {}, error() {} } },
        });
        elements(modal.render(props)).find(element => element.type === 'button' && element.props['aria-label'] === `common:${status}`).props.onClick();
        await elements(modal.render(props)).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} });
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(values.rows.find(store => store.id === 'c9').status, status);
        const expected = status === 'active' ? { active: 2, pending: 0, inactive: 0, suspended: 0 } : { active: 1, pending: 0, inactive: 1, suspended: 0 };
        assert.deepEqual(list.states[2], expected, `header counts must follow successful ${status} mutation`);
        const headerCounts = elements(list.render()).filter(element => element.type === 'h2').map(element => element.props.children);
        assert.deepEqual(headerCounts, [expected.active, expected.pending, expected.suspended, expected.inactive]);
    }
    assert.equal(summaryReads, 4, 'summary is read after each successful mutation');
    assert.equal(invalidated.flat().filter(key => key === 'dashboard-stats').length, 3);
    for (const request of requests) assert.deepEqual(request, { page: 2, limit: 10, search: 'Store', status: '', cityId: 'city' });
    list.unmount();
});
