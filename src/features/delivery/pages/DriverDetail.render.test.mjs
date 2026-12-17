import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentHarness } from '../../../test-utils/component-harness.mjs';
const actionHelper = componentHarness(new URL('../hiring-request-actions.ts', import.meta.url), {}, [], 'storeHiringActions');
test('the populated driver detail renders its identity and workflow without missing React imports', () => {
    const driver = {
        id: 'qa',
        name: 'QA Store Driver',
        storeDriverStatus: 'RESIGNATION_PENDING',
        deliveryProfile: {
            driverType: 'STORE_DRIVER',
            verificationStatus: 'VERIFIED',
            towns: [],
            places: [],
        },
        resignation: {
            phase: 'NOTICE',
            requestedAt: '2026-12-16',
            deadline: '2026-12-19',
            activeOrders: 2,
            unsettledCashCount: 1,
        },
    };
    const f = componentHarness(
        new URL('./DriverDetail.tsx', import.meta.url),
        {
            '../hiring-request-actions': { storeHiringActions: request => actionHelper.render(request) },
            'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
            'react-router-dom': {
                useParams: () => ({ id: 'qa' }),
                useNavigate: () => () => {},
                useLocation: () => ({ state: null }),
            },
            '../../../contexts/LanguageContext': {
                useLanguage: () => ({ isRTL: false }),
            },
            '../../../contexts/AuthContext': {
                useAuth: () => ({
                    user: { role: 'store_owner' },
                    hasPermission: () => true,
                }),
            },
            '../../../contexts/CacheContext': {
                useCache: () => ({ invalidateCache() {} }),
            },
        },
        [driver, false, false, null],
    );
    const html = renderToStaticMarkup(f.render());
    assert(html.includes('QA Store Driver'));
    assert(html.includes('delivery:handover.salary'));
    assert(!html.includes('toggle-busy'));
});

for (const language of ['en', 'ar']) {
    test(`exclusive-work offers require driver-update permission, including an already-open dialog (${language})`, async () => {
        const { elements } = await import('../../../test-utils/component-harness.mjs');
        const { readFileSync } = await import('node:fs');
        const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/delivery.json`, import.meta.url), 'utf8'));
        const t = key => key.startsWith('delivery:') ? key.slice('delivery:'.length).split('.').reduce((value, part) => value?.[part], strings) ?? key : key;
        let permitted = false;
        let requests = 0;
        const driver = { id: 'qa', name: 'QA Freelancer', storeDriverStatus: 'ACCEPTED', deliveryProfile: { driverType: 'FREELANCER', towns: [], places: [] } };
        const f = componentHarness(new URL('./DriverDetail.tsx', import.meta.url), {
            '../hiring-request-actions': { storeHiringActions: request => actionHelper.render(request) },
            'react-i18next': { useTranslation: () => ({ t }) },
            'react-router-dom': { useParams: () => ({ id: 'qa' }), useNavigate: () => () => {}, useLocation: () => ({ state: null }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'employee' }, hasPermission: () => permitted }) },
            '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
            '../api/delivery-drivers.api': { initiateTransition: async () => { requests++; }, getDriverById: async () => driver },
        }, [driver, false, false, null]);
        let nodes = elements(f.render());
        assert(!nodes.some(node => node.type === 'button' && node.props.children?.includes?.(strings.drivers.transition.make_store_driver)));
        permitted = true;
        nodes = elements(f.render());
        const offer = nodes.find(node => node.type === 'button' && node.props.children?.includes?.(strings.drivers.transition.make_store_driver));
        assert(offer);
        offer.props.onClick();
        nodes = elements(f.render());
        const submit = nodes.find(node => node.type === 'button' && node.props.children === 'common:confirm');
        assert(submit);
        permitted = false;
        await submit.props.onClick();
        assert.equal(requests, 0);
        nodes = elements(f.render());
        assert(!nodes.some(node => node.type === 'button' && node.props.children === 'common:confirm'));
    });
}

test('existing freelancer upgrades route to the actual counterpart queue instead of resending', async () => {
    const { elements } = await import('../../../test-utils/component-harness.mjs');
    for (const sender of ['DRIVER', 'STORE']) {
        const navigations = []; const sent = [];
        const driver = { id: 'qa', name: 'QA Freelancer', storeDriverStatus: 'ACCEPTED', pendingTransition: { id: 'upgrade', initiatedBy: sender, type: 'TO_STORE_DRIVER' }, deliveryProfile: { driverType: 'FREELANCER', towns: [], places: [] } };
        const f = componentHarness(new URL('./DriverDetail.tsx', import.meta.url), {
            '../hiring-request-actions': { storeHiringActions: request => actionHelper.render(request) },
            'react-i18next': { useTranslation: () => ({ t: key => key }) },
            'react-router-dom': { useParams: () => ({ id: 'qa' }), useNavigate: () => url => navigations.push(url), useLocation: () => ({ state: null }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
            '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
            '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
            '../api/delivery-drivers.api': { initiateTransition: async (...args) => sent.push(args) },
        }, [driver, false, false, null]);
        const label = sender === 'DRIVER' ? 'delivery:workflow.reviewApplication' : 'dashboard:sentInvitations';
        elements(f.render()).find(n => n.type === 'button' && n.props.children?.includes?.(label)).props.onClick();
        assert.deepEqual(navigations, [`/delivery-drivers?mainTab=${sender === 'DRIVER' ? 'incoming' : 'sent'}`]); assert.deepEqual(sent, []);
    }
});

test('detail cancellation is limited to own pending invitation and its exact version', async () => {
    const { elements } = await import('../../../test-utils/component-harness.mjs');
    for (const sender of ['DRIVER', 'STORE', undefined]) {
        const cancelled = [];
        const driver = { id: 'qa', name: 'QA Freelancer', storeDriverStatus: 'PENDING', storeDriverRequestId: 'request', storeDriverRequestSenderRole: sender, storeDriverRequestToken: 'b981ec91-152d-40ca-8063-291c5180c528', deliveryProfile: { driverType: 'FREELANCER', towns: [], places: [] } };
        const f = componentHarness(new URL('./DriverDetail.tsx', import.meta.url), {
            '../hiring-request-actions': { storeHiringActions: request => actionHelper.render(request) },
            'react-i18next': { useTranslation: () => ({ t: key => key }) },
            'react-router-dom': { useParams: () => ({ id: 'qa' }), useNavigate: () => () => {}, useLocation: () => ({ state: null }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
            '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
            '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
            '../../../components/ConfirmModal': { ConfirmModal: 'ConfirmModal' },
            '../api/delivery-drivers.api': { cancelHiringRequest: async (...args) => cancelled.push(args) },
        }, [driver, false, false, null]);
        const cancel = elements(f.render()).find(n => n.type === 'button' && n.props['aria-label'] === 'delivery:drivers.drivers.cancel_hiring');
        assert.equal(!!cancel, sender === 'STORE');
        if (cancel) { cancel.props.onClick(); f.states[0] = { ...driver, storeDriverRequestToken: 'f69a725b-b48b-45da-b163-dfa4c30c21d2' }; await elements(f.render()).find(n => n.type === 'ConfirmModal' && n.props.isOpen).props.onConfirm(); assert.deepEqual(cancelled, []); }
    }
});
