import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function calendarModule() {
    const path = new URL('../../../utils/calendar-labels.ts', import.meta.url);
    if (!existsSync(path)) return {};
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
    return exports;
}

function analytics(language, activeTab = 'subscriptions') {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['dashboard', 'common']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'dashboard', initImmediate: false });
    const sub = { isFiltered: true, totalSystemProfit: 0, thisMonthRevenue: 42, revenueGrowth: 10, thisMonthTransactions: 7, lastMonthTransactions: 4, newSubscriptionsThisMonth: 0, totalActiveSubscriptions: 6, monthlyRevenueTrend: [{ month: '2026-12', revenue: 42 }, { month: '2027-01', revenue: 0 }] };
    const sys = { timezone: 'Africa/Cairo', totals: { users: 0, stores: 0 }, monthlyGrowth: [{ month: '2026-12', newUsers: 3 }, { month: '2027-01', newUsers: 0 }] };
    const page = componentHarness(new URL('./AdminAnalytics.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        '../../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../../utils/calendar-labels': calendarModule(),
        'react-router-dom': { Link: 'a' },
    }, [false, sub, sys, activeTab, '2027-01-01', '2027-01-31']);
    return { view: page.render(), t: i18n.t.bind(i18n) };
}

for (const language of ['en', 'ar']) {
    const locale = language === 'ar' ? 'ar-EG' : 'en-US';
    for (const tab of ['subscriptions', 'system']) test(`actual ${tab} month ticks keep December/January calendar keys (${language}, ${process.env.TZ || 'host timezone'})`, () => {
        const { view } = analytics(language, tab);
        const axis = elements(view).find(element => element.props?.dataKey === 'month' && typeof element.props.tickFormatter === 'function');
        assert(axis, 'production monthly chart axis must be exercised');
        for (const key of ['2026-12', '2027-01']) {
            const expected = new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', month: 'short', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
            assert.equal(axis.props.tickFormatter(key), expected, key);
        }
    });
    test(`selected date-only range keeps the first and last calendar day (${language}, ${process.env.TZ || 'host timezone'})`, () => {
        const { view } = analytics(language);
        const html = renderToStaticMarkup(view);
        for (const key of ['2027-01-01', '2027-01-31']) {
            const expected = new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`));
            assert(html.includes(expected), `selected date ${key} must not move to the previous browser-local day`);
        }
    });
    test(`a future filter cannot relabel fixed current-month cards or hide comparisons (${language})`, () => {
        const { view, t } = analytics(language);
        const html = renderToStaticMarkup(view);
        assert(html.includes(t('dashboard:thisMonthRevenue')), 'revenue card must retain current-month title');
        assert(html.includes(t('dashboard:monthlyTransactions')), 'transactions card must retain current-month title');
        assert(html.includes(t('dashboard:vsLastMonth')), 'fixed revenue comparison must remain visible');
        assert(html.includes(t('dashboard:lastMonth')), 'fixed transaction comparison must remain visible');
        assert(!html.includes(t('common:periodRevenue')), 'fixed month revenue must not be labelled selected-period revenue');
        assert(!html.includes(t('common:periodTransactions')), 'fixed month count must not be labelled selected-period transactions');
        const monthScope = language === 'ar' ? 'الشهر التقويمي الحالي بتوقيت القاهرة؛ لا يتغير باختيار التواريخ.' : 'Current calendar month in Cairo time; date filters do not change this card.';
        assert.equal(html.split(monthScope).length - 1, 2, 'both fixed-month cards must disclose their scope');
    });
    test(`both six-calendar-month charts disclose fixed Cairo scope (${language})`, () => {
        const expected = language === 'ar' ? 'ستة أشهر تقويمية حتى الشهر الحالي بتوقيت القاهرة؛ لا تتغير هذه الفترة باختيار التواريخ.' : 'Six calendar months through the current month in Cairo time; date filters do not change this chart.';
        for (const tab of ['subscriptions', 'system']) assert(renderToStaticMarkup(analytics(language, tab).view).includes(expected), `${tab} chart must disclose its fixed calendar period`);
    });
}
