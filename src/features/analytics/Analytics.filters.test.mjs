import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

for (const preset of ['today', '7d', '30d', 'this_month', 'all']) {
    test(`custom dates do not leak into the ${preset} preset requests or cache`, async () => {
        const requests = [];
        const writes = [];
        const getCache = () => null;
        const setCache = (key, data, params) => writes.push({ key, params });
        const api = Object.fromEntries(['fetchOrderStats', 'fetchProductMerchantStats', 'fetchCustomerAnalytics'].map(name => [name, async (...args) => { requests.push({ name, args }); return {}; }]));
        const page = componentHarness(new URL('./Analytics.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t: key => key }) },
            '../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
            '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
            '../../contexts/CacheContext': { useCache: () => ({ getCache, setCache }) },
            './api/analytics.api': api,
            '../branches/api/branches.api': { branchesApi: { findAllByStore: async () => [] } },
        }, ['custom', '2026-12-09', '2026-12-09', false, {}, {}, {}]);
        let view = page.render();
        await page.effects();
        assert(requests.some(request => request.args.includes('2026-12-09')));
        const label = { today: 'today', '7d': 'last_7_days', '30d': 'last_30_days', this_month: 'this_month', all: 'all_time' }[preset];
        elements(view).find(element => element.type === 'button' && element.props['aria-label'] === label).props.onClick();
        requests.length = 0;
        view = page.render();
        await page.effects();
        assert.equal(requests.length, 3);
        for (const request of requests) assert(!request.args.includes('2026-12-09'), `${request.name} must not receive hidden custom dates`);
        const params = writes.findLast(write => write.key === 'analytics-stats').params;
        assert(!params.startDate && !params.endDate);
        assert.equal(params.period, preset);
        assert.equal(elements(view).filter(element => element.type === 'input' && element.props.type === 'date').length, 0);
    });
}
