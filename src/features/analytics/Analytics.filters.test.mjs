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

test('an incomplete custom range keeps filters available and does not present the previous report as custom data', async () => {
    let requests = 0;
    const page = componentHarness(new URL('./Analytics.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache: () => null, setCache() {} }) },
        './api/analytics.api': Object.fromEntries(['fetchOrderStats', 'fetchProductMerchantStats', 'fetchCustomerAnalytics'].map(name => [name, async () => { requests++; return {}; }])),
        '../branches/api/branches.api': { branchesApi: { findAllByStore: async () => [] } },
    }, ['custom', '2026-12-14', '', false, { totalRevenue: 500 }, {}, {}]);
    const view = page.render();
    await page.effects();
    assert.equal(requests, 0);
    assert.equal(elements(view).filter(el => el.type === 'input' && el.props.type === 'date').length, 2);
    assert(elements(view).some(el => el.props?.role === 'status' && el.props.children === 'chooseDates'));
    assert(!elements(view).some(el => el.props?.className?.split(' ').includes('analytics-metrics')));
});

test('failed analytics requests show a retry action instead of a zero-value report', async () => {
    let requests = 0;
    const page = componentHarness(new URL('./Analytics.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache: () => null, setCache() {} }) },
        './api/analytics.api': Object.fromEntries(['fetchOrderStats', 'fetchProductMerchantStats', 'fetchCustomerAnalytics'].map(name => [name, async () => { requests++; throw new Error('Expected fixture failure'); }])),
        '../branches/api/branches.api': { branchesApi: { findAllByStore: async () => [] } },
    }, ['7d', '', '', false, null, null, null]);
    page.render();
    await page.effects();
    const view = page.render();
    assert(elements(view).some(el => el.props?.role === 'alert'));
    assert(!elements(view).some(el => el.props?.className?.includes('analytics-metrics')));
    const retry = elements(view).find(el => el.type === 'button' && el.props.children === 'retry');
    assert(retry, 'a failed report must retain a keyboard-accessible retry action');
    retry.props.onClick();
    page.render();
    await page.effects();
    assert.equal(requests, 6);
});
