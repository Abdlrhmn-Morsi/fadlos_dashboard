import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness } from '../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) test(`merchant analytics labels its sales ranking and business timezone (${language})`, () => {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['analytics', 'common', 'dashboard', 'orders']) resources[ns] = JSON.parse(readFileSync(new URL(`../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'analytics', initImmediate: false });
    const page = componentHarness(new URL('./Analytics.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        '../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache: () => null, setCache() {} }) },
    }, ['7d', '', '', false, { timezone: 'Africa/Cairo' }, { bestSellers: [] }, {}]);
    const html = renderToStaticMarkup(page.render());
    assert(html.includes(language === 'ar' ? 'المنتجات الأكثر مبيعاً' : 'Best-selling products'), 'ranking must describe sales, not ratings');
    assert(html.includes('Africa/Cairo'), 'the business timezone must be visible');
    assert(html.includes('dir="ltr">Africa/Cairo'), 'timezone identifier must remain readable in RTL');
});
