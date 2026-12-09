import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness } from '../../test-utils/component-harness.mjs';

for (const shape of ['employeeRole', 'topLevel', 'profile']) test(`dashboard cannot reuse another employee branch's data (${shape})`, async () => {
    const cache = new Map();
    let reads = 0;
    const cacheKey = (key, params) => `${key}:${JSON.stringify(params)}`;
    const scopedUser = branchId => ({ id: 'same-employee', role: 'employee', store: { id: 'store' }, ...(shape === 'employeeRole' ? { employeeRole: { branchId } } : shape === 'topLevel' ? { branchId } : { profile: { employee: { branchId } } }) });
    for (const branchId of ['branch-a', 'branch-b']) {
        const page = componentHarness(new URL('./Dashboard.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t: key => key }) },
            '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
            '../../contexts/AuthContext': { useAuth: () => ({ user: scopedUser(branchId), hasPermission: () => true }) },
            '../../contexts/CacheContext': { useCache: () => ({ getCache: (key, params) => cache.get(cacheKey(key, params)), setCache: (key, value, params) => cache.set(cacheKey(key, params), value) }) },
            '../../types/user-role': { UserRole: { EMPLOYEE: 'employee', STORE_OWNER: 'store_owner', ADMIN: 'admin', SUPER_ADMIN: 'super_admin' } },
            recoil: { useRecoilState: atom => [{ stats: {}, loading: false, error: null, chart: [] }[atom], () => {}] },
            './store/dashboard.store': { dashboardStatsState: 'stats', dashboardLoadingState: 'loading', dashboardErrorState: 'error', dashboardChartDataState: 'chart' },
            './api/dashboard.api': { fetchDashboardStats: async () => { reads++; return { branchId, chartData: [] }; } },
            '../stores/api/stores.api': { getMyStore: async () => ({}) },
        });
        page.render();
        await page.effects();
    }
    assert.equal(reads, 2, 'changing authorized branch must fetch that branch, not reuse previous metrics');
});
