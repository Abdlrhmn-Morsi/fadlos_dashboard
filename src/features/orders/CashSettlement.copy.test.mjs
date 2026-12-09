import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) test(`expanded settlement order details have a translated accessible action and retain navigation (${language})`, () => {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['orders', 'common', 'products']) resources[ns] = JSON.parse(readFileSync(new URL(`../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'orders', initImmediate: false });
    const navigated = [];
    const driver = { deliveryId: 'driver', driverName: 'QA Store Driver', driverType: 'STORE', totalAmount: 105, totalOrders: 1 };
    const order = { id: 'order-qa', orderNumber: 'QA-1', total: 105, deliveryFee: 25, createdAt: '2026-12-09T12:00:00Z' };
    const page = componentHarness(new URL('./CashSettlement.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        'react-router-dom': { useNavigate: () => path => navigated.push(path) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        '../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        './api/settlements.api': { default: { createSettlement: () => assert.fail('viewing details cannot collect cash') } },
    }, [[driver], false, null, driver, [order], ['order-qa'], false]);
    const view = page.render();
    const expected = language === 'ar' ? 'عرض التفاصيل' : 'View Details';
    const button = elements(view).find(element => element.type === 'button' && element.props.title);
    assert.equal(button.props.title, expected);
    assert.equal(button.props['aria-label'], expected);
    assert(!renderToStaticMarkup(view).includes('viewDetails'));
    let stopped = false;
    button.props.onClick({ stopPropagation() { stopped = true; } });
    assert.equal(stopped, true);
    assert.deepEqual(navigated, ['/orders/order-qa']);
    assert.deepEqual(page.states[5], ['order-qa'], 'detail navigation must not change selected collections');
});
