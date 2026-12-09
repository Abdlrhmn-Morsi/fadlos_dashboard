import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    function render(data) {
        const i18n = i18next.createInstance();
        const resources = {};
        for (const ns of ['dashboard', 'common']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
        i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'dashboard', initImmediate: false });
        const page = componentHarness(new URL('./AdminAnalytics.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
            '../../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            'react-router-dom': { Link: 'a' },
        }, [false, null, data, 'system']);
        return renderToStaticMarkup(page.render());
    }
    test(`zero-result system analytics shows empty distributions rather than impossible percentages (${language})`, () => {
        const html = render({ totals: { stores: 0, users: 0 }, monthlyGrowth: [], storeStatusDistribution: [{ status: 'active', count: 7 }], userRoleDistribution: [{ role: 'delivery', count: 11 }] });
        assert.doesNotMatch(html, /700%|1100%/);
        assert.match(html, language === 'ar' ? /لا توجد بيانات/ : /No data available/);
    });
    test(`system distributions translate inactive and give an unknown status a readable fallback (${language})`, () => {
        const html = render({ totals: { stores: 2, users: 1 }, monthlyGrowth: [], storeStatusDistribution: [{ status: 'inactive', count: 1 }, { status: 'new_unrecognized_state', count: 1 }], userRoleDistribution: [{ role: 'delivery', count: 1 }] });
        assert.doesNotMatch(html, /storeStatuses\./);
        assert.match(html, language === 'ar' ? /غير نشط/ : /Inactive/);
        assert.match(html, language === 'ar' ? /غير معروف/ : /Unknown/);
        assert.match(html, /50%/);
        assert.match(html, /100%/);
    });
}
