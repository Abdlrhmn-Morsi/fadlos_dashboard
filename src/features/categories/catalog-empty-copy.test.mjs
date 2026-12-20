import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness } from '../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) test(`catalog and marketplace empty guidance stays relevant to each entity (${language})`, () => {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['categories', 'products', 'delivery', 'common']) resources[ns] = JSON.parse(readFileSync(new URL(`../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, initImmediate: false });
    const dependencies = {
        'react-i18next': { useTranslation: namespaces => ({ t: (key, options) => i18n.t(key, { ns: namespaces[0], ...options }) }) },
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({}), useSearchParams: () => [new URLSearchParams()], Link: 'a' },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true, user: { role: 'store_owner' } }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache() {}, setCache() {}, invalidateCache() {} }) },
        '../../hooks/useSubscription': { useSubscription: () => ({ usage: null }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true, user: { role: 'store_owner' } }) },
        '../../../hooks': { useDebounce: value => value },
        '../../../contexts/CacheContext': { useCache: () => ({}) },
    };
    const expected = language === 'ar' ? 'حاول تعديل معايير البحث.' : 'Try adjusting your search criteria.';
    for (const [path, states] of [['./CategoryList.tsx', [[], false]], ['../products/ProductForm.tsx', []], ['../delivery/components/FreelancerMarketplace.tsx', []]]) {
        const html = renderToStaticMarkup(componentHarness(new URL(path, import.meta.url), dependencies, states).render());
        assert(html.includes(expected), `${path} must use neutral search guidance`);
    }
});
