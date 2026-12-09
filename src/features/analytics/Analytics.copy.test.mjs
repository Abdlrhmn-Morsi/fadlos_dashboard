import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) test(`merchant analytics labels ranking, timezone and both geographic empty sections (${language})`, () => {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['analytics', 'common', 'dashboard', 'orders']) resources[ns] = JSON.parse(readFileSync(new URL(`../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'analytics', initImmediate: false });
    const page = componentHarness(new URL('./Analytics.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        '../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache: () => null, setCache() {} }) },
    }, ['7d', '', '', false, { timezone: 'Africa/Cairo', geoPerformance: { topTowns: [], topPlaces: [] } }, { bestSellers: [] }, {}]);
    const view = page.render();
    const html = renderToStaticMarkup(view);
    assert(html.includes(language === 'ar' ? 'المنتجات الأكثر مبيعاً' : 'Best-selling products'), 'ranking must describe sales, not ratings');
    assert(html.includes('Africa/Cairo'), 'the business timezone must be visible');
    assert(html.includes('dir="ltr">Africa/Cairo'), 'timezone identifier must remain readable in RTL');
    for (const heading of ['topTowns', 'topPlaces']) {
        const section = elements(view).find(element => element.type === 'div' && Array.isArray(element.props.children) && element.props.children.some(child => child?.type === 'h4' && child.props.children === i18n.t(heading)));
        assert(section, `actual ${heading} section must be exercised`);
        const sectionHtml = renderToStaticMarkup(section);
        assert(sectionHtml.includes(language === 'ar' ? 'لا توجد بيانات متاحة' : 'No data available'), `${heading} empty state must be translated`);
        assert(!sectionHtml.includes('>noData<'), 'raw translation identifiers must not reach the geographic empty state');
    }
    page.states[4] = { timezone: 'Africa/Cairo', geoPerformance: {
        topTowns: [{ en: 'QA Town', ar: 'مدينة تجريبية', delivered: 1, returned: 0, cancelled: 0, total: 1 }],
        topPlaces: [{ en: 'QA Area', ar: 'منطقة تجريبية', delivered: 1, returned: 0, cancelled: 0, total: 1 }],
    } };
    const populated = page.render();
    for (const state of [view, populated]) {
        const header = elements(state).find(element => element.type === 'div' && Array.isArray(element.props.children) && element.props.children.some(child => child?.type === 'h3' && child.props.children === i18n.t('geoPerformance')));
        assert(header, 'actual geographic header must be exercised');
        const headerHtml = renderToStaticMarkup(header);
        assert(headerHtml.includes(language === 'ar' ? 'الطلبات حسب المدينة ومنطقة التوصيل' : 'Orders by town and delivery area'), 'geographic scope must describe towns and delivery areas');
        assert(!headerHtml.includes(i18n.t('orderDistribution')), 'time-distribution copy must not describe the geography sections');
    }
    const populatedHtml = renderToStaticMarkup(populated);
    assert(populatedHtml.includes(language === 'ar' ? 'مدينة تجريبية' : 'QA Town'));
    assert(populatedHtml.includes(language === 'ar' ? 'منطقة تجريبية' : 'QA Area'));
});
