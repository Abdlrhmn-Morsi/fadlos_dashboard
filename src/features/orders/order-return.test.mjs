import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import i18next from 'i18next';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

function moduleAt(path) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText, { exports });
    return exports;
}
const statuses = moduleAt('../../types/order-status.ts');
const roles = moduleAt('../../types/user-role.ts');
const permissions = moduleAt('../../types/permissions.ts');

function detail(language, role, changes = {}, permitted = true) {
    const i18n = i18next.createInstance();
    const resources = Object.fromEntries(['orders', 'common', 'dashboard'].map(ns => [ns,
        JSON.parse(readFileSync(new URL(`../../locales/${language}/${ns}.json`, import.meta.url), 'utf8')),
    ]));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'orders', initImmediate: false });
    let requests = 0;
    const order = { id: 'qa-order', orderNumber: 'QA-1', status: 'out_for_delivery', paymentStatus: 'pending',
        isSettled: false, settlementId: null, deliveryId: 'qa-driver', createdAt: '2026-12-10T17:00:00Z',
        items: [], subtotal: 0, total: 0, deliveryFee: 0, store: {}, statusHistory: [], ...changes };
    const page = componentHarness(new URL('./OrderDetail.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({ id: 'qa-order' }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role, profile: { delivery: { id: 'qa-driver' } } }, hasPermission: () => permitted }) },
        '../../contexts/CacheContext': { useCache: () => ({}) },
        '../../types/order-status': statuses,
        '../../types/user-role': roles,
        '../../types/permissions': permissions,
        './api/orders.api': { default: {
            returnOrder: async () => { requests++; }, storeReturnOrder: async () => { requests++; },
        } },
    }, [order, false, false]);
    const label = i18n.t('orders:returnOrder');
    return { page, label, cancelLabel: i18n.t('orders:cancelOrder'), requests: () => requests,
        buttons: () => elements(page.render()).filter(x => x.type === 'button' && x.props['aria-label'] === label) };
}

for (const language of ['en', 'ar']) {
    for (const role of ['store_owner', 'employee', 'delivery']) {
        test(`return is offered only while out for delivery (${language}, ${role})`, () => {
            for (const status of [...Object.values(statuses.OrderStatus), 'unknown']) {
                const view = detail(language, role, { status });
                assert.equal(view.buttons().length, status === 'out_for_delivery' ? 1 : 0, status);
                if (status === 'pending' && role !== 'delivery') {
                    assert(elements(view.page.render()).some(x => x.type === 'button' && x.props['aria-label'] === view.cancelLabel));
                }
            }
        });
        test(`paid or settled deliveries cannot be returned (${language}, ${role})`, () => {
            for (const financialState of [{ paymentStatus: 'paid' }, { isSettled: true }, { settlementId: 'qa-settlement' }]) {
                assert.equal(detail(language, role, financialState).buttons().length, 0);
            }
        });
        test(`an open return dialog closes and cannot submit after eligibility changes (${language}, ${role})`, async () => {
            const view = detail(language, role);
            view.buttons()[0].props.onClick();
            assert(elements(view.page.render()).some(x => x.props?.submitLabel === view.label && x.props.isOpen));
            view.page.states[0] = { ...view.page.states[0], status: 'pending' };
            const dialogs = elements(view.page.render()).filter(x => x.props?.submitLabel === view.label);
            assert(dialogs.every(x => !x.props.isOpen));
            for (const dialog of dialogs) await dialog.props.onSubmit('QA reason');
            assert.equal(view.requests(), 0);
        });
    }
}
test('return visibility retains staff permission and driver assignment checks', () => {
    for (const role of ['store_owner', 'employee']) assert.equal(detail('en', role, {}, false).buttons().length, 0);
    assert.equal(detail('en', 'delivery', { deliveryId: 'another-driver' }).buttons().length, 0);
    assert.equal(detail('en', 'customer').buttons().length, 0);
});
