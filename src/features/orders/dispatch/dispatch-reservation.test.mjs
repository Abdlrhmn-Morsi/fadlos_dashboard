import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import i18next from 'i18next';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function load(file) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
    return exports;
}
const policy = load('./dispatch-policy.ts');
const { OrderStatus } = load('../../../types/order-status.ts');
const { UserRole } = load('../../../types/user-role.ts');
const { Permissions } = load('../../../types/permissions.ts');

function translation(language) {
    const i18n = i18next.createInstance();
    const resources = Object.fromEntries(['orders', 'common', 'dashboard'].map(ns => [ns, JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'))]));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'orders', initImmediate: false });
    return i18n.t.bind(i18n);
}

test('reservation detection distinguishes pending offers from ordinary, accepted and terminal orders', () => {
    for (const order of [null, {}, { deliveryId: null }, { dispatchTripId: 'trip', deliveryId: 'driver' }, { dispatchTripId: 'trip', status: 'cancelled' }, { dispatchTripId: 'trip', dispatch: { phase: 'closed' } }]) assert.equal(policy.isDispatchReservation(order), false);
    assert.equal(policy.isDispatchReservation({ dispatchTripId: 'trip', deliveryId: null, status: 'ready' }), true);
    assert.equal(policy.isDispatchReservation({ dispatch: { phase: 'reserved' } }), true);
});

for (const language of ['en', 'ar']) {
    const t = translation(language);
    test(`pending offer progress hides legacy assignment but keeps ordinary recovery (${language})`, () => {
        const f = componentHarness(new URL('../components/OrderProgress.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            '../order-progress': { orderProgress: () => ({ stages: ['preparing', 'ready'], current: 1, next: null }) },
            '../dispatch/DispatchReservationNotice': { default: 'reservation' },
        });
        const props = { status: 'ready', canUpdate: true, updating: false, hasAssignedDriver: false, canAssign: true, onAssign() {}, onStatus() {} };
        let nodes = elements(f.render({ ...props, dispatchReserved: true }));
        assert(nodes.some(node => node.type === 'reservation'));
        assert(!nodes.some(node => node.type === 'button'));
        assert(!nodes.some(node => node.props.children === t('screens.assignDriverBeforeDispatch')));
        nodes = elements(f.render({ ...props, dispatchReserved: false }));
        assert(nodes.some(node => node.type === 'button' && node.props.children === t('assignDriver')));
        nodes = elements(f.render({ ...props, dispatchReserved: false, hasAssignedDriver: true }));
        assert(!nodes.some(node => node.type === 'reservation'));
        assert(!nodes.some(node => node.type === 'button'));
    });

    test(`reservation notice links only authorized staff to a fixed workspace (${language})`, () => {
        const f = componentHarness(new URL('./DispatchReservationNotice.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) }, 'react-router-dom': { Link: 'a' } });
        let nodes = elements(f.render({ canOpenDispatch: true }));
        assert(nodes.some(node => node.type === 'p' && node.props.children === t('dispatch.waitingDriverResponse')));
        assert(nodes.some(node => node.type === 'a' && node.props.to === '/orders/dispatch'));
        nodes = elements(f.render({ canOpenDispatch: false }));
        assert(!nodes.some(node => node.type === 'a'));
    });

    function detail(changes) {
        const order = { id: 'order', orderNumber: 'QA-1', status: 'ready', paymentStatus: 'pending', isSettled: false, settlementId: null, deliveryId: null, createdAt: '2026-12-16T18:00:00Z', items: [], subtotal: 0, total: 0, deliveryFee: 0, store: {}, statusHistory: [], ...changes };
        const f = componentHarness(new URL('../OrderDetail.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            'react-router-dom': { Link: 'a', useNavigate: () => () => {}, useParams: () => ({ id: 'order' }) },
            '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            '../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
            '../../contexts/CacheContext': { useCache: () => ({}) },
            '../../types/order-status': { OrderStatus }, '../../types/user-role': { UserRole }, '../../types/permissions': { Permissions },
            './dispatch/dispatch-policy': policy,
            './dispatch/DispatchReservationNotice': { default: 'reservation' },
            './dispatch/OrderDispatchStatus': { default: 'matching-status' },
            './components/OrderProgress': { default: 'progress' },
            './components/OrderDriverIdentity': { default: 'identity' },
        }, [order, false, false]);
        return elements(f.render());
    }

    test(`pending Add-to-Route order uses waiting logistics instead of assignment controls (${language})`, () => {
        const nodes = detail({ dispatchTripId: 'trip', dispatch: { assigned: false, pickedUp: false, phase: 'reserved' } });
        assert(nodes.some(node => node.type === 'matching-status' && node.props.knownTripId === 'trip'));
        assert(nodes.some(node => node.type === 'progress' && node.props.dispatchReserved === true));
        assert(!nodes.some(node => node.type === 'button' && node.props['aria-label'] === t('assignDriver')));
    });

    test(`managed accepted and collected orders hide legacy reassign/unassign and customer PIN (${language})`, () => {
        for (const status of ['ready', 'out_for_delivery']) {
            const nodes = detail({ status, dispatchTripId: 'trip', deliveryId: 'driver', driver: { id: 'driver', name: 'QA driver' }, deliveryPin: '654321' });
            assert(nodes.some(node => node.type === 'identity' && node.props.driver.id === 'driver'));
            assert(nodes.some(node => node.type === 'a' && node.props.to === '/orders/dispatch'));
            for (const key of ['assignDriver', 'reassignDriver', 'unassignDriver']) assert(!nodes.some(node => node.type === 'button' && node.props['aria-label'] === t(key)), key);
            assert(!nodes.some(node => node.props.children === '654321'));
        }
    });

    test(`unmanaged orders preserve manual assignment, reassign/unassign and PIN presentation (${language})`, () => {
        let nodes = detail({});
        assert(nodes.some(node => node.type === 'matching-status' && node.props.canAssign === true));
        assert(!nodes.some(node => node.type === 'reservation'));
        nodes = detail({ deliveryId: 'driver', driver: { id: 'driver', name: 'QA driver' }, deliveryPin: '654321' });
        for (const key of ['reassignDriver', 'unassignDriver']) assert(nodes.some(node => node.type === 'button' && node.props['aria-label'] === t(key)), key);
        assert(nodes.some(node => node.props.children === '654321'));
    });
}
