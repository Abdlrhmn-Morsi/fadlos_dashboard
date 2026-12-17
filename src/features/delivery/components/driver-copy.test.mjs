import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';
const actionHelper = componentHarness(new URL('../hiring-request-actions.ts', import.meta.url), {}, [], 'storeHiringActions');
const typeHelper = componentHarness(new URL('../hiring-request-actions.ts', import.meta.url), {}, [], 'hiringWorkType');
const hiringHelpers = { storeHiringActions: request => actionHelper.render(request), hiringWorkType: request => typeHelper.render(request) };

for (const language of ['en', 'ar']) {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['common', 'delivery', 'dashboard']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'common', initImmediate: false });
    const dependencies = {
        '../hiring-request-actions': hiringHelpers,
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        '../../../types/permissions': { Permissions: { DELIVERY_DRIVERS_CREATE: 'delivery_drivers.create', DELIVERY_DRIVERS_UPDATE: 'delivery_drivers.update' } },
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../../contexts/operational-cache': { invalidateOrderCycleCaches() {} },
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({}), useLocation: () => ({}), Link: 'a' },
    };
    test(`driver list explains app registration and has no account creation action (${language})`, () => {
        const page = componentHarness(new URL('../pages/DeliveryDriversPage.tsx', import.meta.url), {
            ...dependencies,
            'react-router-dom': { Link: 'a', useSearchParams: () => [new URLSearchParams(), () => {}] },
            '../components': { DeliveryDriversList: 'div', FreelancerMarketplace: 'div' },
        });
        const view = page.render();
        const html = renderToStaticMarkup(view);
        assert(html.includes(i18n.t('delivery:drivers.app_registration_notice')));
        assert(!html.includes(i18n.t('delivery:drivers.add_new')));
        assert(!elements(view).some(element => element.props?.href === '/delivery-drivers/new'));
    });
    for (const requestedDriverType of ['FREELANCER', 'STORE_DRIVER']) test(`sending a ${requestedDriverType} invitation preserves intent and reloads canonical state (${language})`, async () => {
        const messages = []; const sent = [];
        const marketplace = componentHarness(new URL('./FreelancerMarketplace.tsx', import.meta.url), {
            ...dependencies,
            '../../../components/ui/WorkspaceDialog': { default: 'WorkspaceDialog' },
            '../../../utils/toast': { toast: { success: message => messages.push(message), error() {} } },
            '../api/delivery-drivers.api': {
                sendHiringRequest: async body => { sent.push(body); return { id: 'invitation', status: 'PENDING' }; },
                searchFreelancers: async () => ({ data: [{ id: 'driver', hiringStatus: 'PENDING', hiringRequestSenderRole: 'STORE', hiringRequestRequestedDriverType: requestedDriverType }] }),
            },
        }, [[{ id: 'driver' }], false, false, null, [], [], false, null, true, 'driver']);
        marketplace.render(); marketplace.states[14] = requestedDriverType; marketplace.states[15] = '  Agreed terms  ';
        const dialog = elements(marketplace.render()).find(element => element.type === 'WorkspaceDialog' && element.props.isOpen);
        await elements(dialog.props.footer).filter(element => element.type === 'button').at(-1).props.onClick();
        assert.deepEqual(JSON.parse(JSON.stringify(sent)), [{ targetId: 'driver', requestedDriverType, notes: 'Agreed terms' }]);
        assert.equal(marketplace.states[0][0].hiringStatus, 'PENDING');
        assert.equal(marketplace.states[0][0].hiringRequestRequestedDriverType, requestedDriverType);
        assert.equal(messages[0], language === 'ar' ? 'تم إرسال الدعوة. يجب أن يقبلها المندوب للانضمام.' : 'Invitation sent. The driver must accept it to join.');
    });
    test(`request rows explain a withheld pending username without inventing an identity (${language})`, () => {
        const explanation = language === 'ar' ? 'لا تتم مشاركة اسم المستخدم للطلبات المعلقة.' : 'Username not shared for pending requests.';
        for (const tab of ['sent', 'incoming']) {
            for (const [status, username] of [['PENDING', undefined], ['PENDING', 'qa_shared'], ['ACCEPTED', undefined], ['ACCEPTED', 'qa_shared']]) {
                const requests = { requests: [{ id: 'request', status, updatedAt: '2026-12-09T12:00:00Z', delivery: { profile: { user: { name: 'QA Driver', username } }, verificationStatus: 'VERIFIED' } }], page: 1, totalPages: 1 };
                const empty = { requests: [], page: 1, totalPages: 1 };
                const requestList = componentHarness(new URL('./HiringRequestsList.tsx', import.meta.url), dependencies);
                const page = componentHarness(new URL('../pages/DeliveryDriversPage.tsx', import.meta.url), {
                    ...dependencies,
                    '../components/HiringRequestsList': { default: props => requestList.render(props) },
                    '../hiring-request-actions': hiringHelpers,
                '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
                    '../../../hooks/useSubscription': { useSubscription: () => ({ usage: null }) },
                    'react-router-dom': { useNavigate: () => () => {}, useLocation: () => ({}), useSearchParams: () => [new URLSearchParams({ mainTab: tab }), () => {}] },
                }, [false, tab === 'incoming' ? requests : empty, tab === 'sent' ? requests : empty]);
                const html = renderToStaticMarkup(page.render());
                assert(!html.includes('@unknown'), 'an absent username must never become an invented handle');
                assert.equal(html.includes(explanation), status === 'PENDING' && !username, `${tab}/${status} privacy explanation must match actual withholding`);
                assert.equal(html.includes('@qa_shared'), !!username, 'provided usernames must remain visible');
            }
        }
    });
    test(`the pending marketplace invitation cancel control is named correctly and still cancels its request (${language})`, async () => {
        const cancelled = [];
        const marketplace = componentHarness(new URL('./FreelancerMarketplace.tsx', import.meta.url), {
            ...dependencies,
            '../../../components/ConfirmModal': { ConfirmModal: 'ConfirmModal' },
            '../../../utils/toast': { toast: { success() {}, error() {} } },
            '../api/delivery-drivers.api': { cancelHiringRequest: async id => cancelled.push(id), searchFreelancers: async () => ({ data: [{ id: 'driver', hiringStatus: null, hiringRequestId: null }] }) },
        }, [[{ id: 'driver', hiringStatus: 'PENDING', hiringRequestId: 'invitation', hiringRequestSenderRole: 'STORE', profile: { user: { name: 'QA Driver' } } }]]);
        const label = language === 'ar' ? 'إلغاء الدعوة' : 'Cancel Invitation';
        const button = elements(marketplace.render()).find(element => element.type === 'button' && element.props.title);
        assert.equal(button.props.title, label);
        assert.equal(button.props['aria-label'], label, 'icon-only cancellation needs the invitation-specific accessible name');
        button.props.onClick();
        assert.deepEqual(cancelled, [], 'opening confirmation must not cancel immediately');
        const modal = elements(marketplace.render()).find(element => element.type === 'ConfirmModal' && element.props.isOpen);
        await modal.props.onConfirm();
        assert.deepEqual(cancelled, ['invitation']);
        assert.equal(marketplace.states[0][0].hiringStatus, null);
        assert.equal(marketplace.states[0][0].hiringRequestId, null);
    });
}

for (const language of ['en', 'ar']) {
    test(`marketplace distinguishes driver applications, store invitations and unknown senders (${language})`, () => {
        const resources = {};
        for (const ns of ['common', 'delivery', 'dashboard']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url)));
        const i18n = i18next.createInstance();
        i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'common', initImmediate: false });
        for (const sender of ['DRIVER', 'STORE', undefined]) {
            const marketplace = componentHarness(new URL('./FreelancerMarketplace.tsx', import.meta.url), {
                '../hiring-request-actions': hiringHelpers,
                '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
                '../../../types/permissions': { Permissions: {} },
                'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
                '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
                '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
                'react-router-dom': { Link: ({ to, children, ...props }) => React.createElement('a', { ...props, href: to }, children) },
            }, [[{ id: 'driver', hiringStatus: 'PENDING', hiringRequestId: 'request', hiringRequestSenderRole: sender, profile: { user: { name: 'QA Driver' } } }]]);
            const view = marketplace.render();
            const html = renderToStaticMarkup(view);
            const nodes = elements(view);
            assert.equal(html.includes(i18n.t('delivery:workflow.applicationReceived')), sender === 'DRIVER');
            assert.equal(html.includes(i18n.t('common:requestSent')), sender === 'STORE');
            assert.equal(nodes.some(node => node.props?.to === '/delivery-drivers?mainTab=incoming'), sender === 'DRIVER');
            assert.equal(nodes.some(node => node.props?.['aria-label'] === i18n.t('dashboard:cancelInvitation')), sender === 'STORE');
        }
    });
}

test('a stale store-invitation confirmation cannot cancel a driver application', async () => {
    const cancelled = [];
    const f = componentHarness(new URL('./FreelancerMarketplace.tsx', import.meta.url), {
        '../hiring-request-actions': hiringHelpers,
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        '../../../types/permissions': { Permissions: {} },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../../components/ConfirmModal': { ConfirmModal: 'ConfirmModal' },
        '../api/delivery-drivers.api': { cancelHiringRequest: async id => cancelled.push(id), searchFreelancers: async () => ({ data: [{ id: 'driver', hiringStatus: null, hiringRequestId: null }] }) },
    }, [[{ id: 'driver', hiringStatus: 'PENDING', hiringRequestId: 'request', hiringRequestSenderRole: 'STORE' }]]);
    elements(f.render()).find(node => node.type === 'button' && node.props.title).props.onClick();
    f.states[0] = [{ id: 'driver', hiringStatus: 'PENDING', hiringRequestId: 'request', hiringRequestSenderRole: 'DRIVER' }];
    const modal = elements(f.render()).find(node => node.type === 'ConfirmModal' && node.props.isOpen);
    await modal.props.onConfirm();
    assert.deepEqual(cancelled, []);
});


test('a reissued marketplace invitation cannot be cancelled with a stale confirmation token', async () => {
    const cancelled = [];
    const f = componentHarness(new URL('./FreelancerMarketplace.tsx', import.meta.url), {
        '../hiring-request-actions': hiringHelpers,
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        '../../../types/permissions': { Permissions: {} },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../../components/ConfirmModal': { ConfirmModal: 'ConfirmModal' },
        '../api/delivery-drivers.api': { cancelHiringRequest: async (...args) => cancelled.push(args) },
    }, [[{ id: 'driver', hiringStatus: 'PENDING', hiringRequestId: 'request', hiringRequestSenderRole: 'STORE', hiringRequestRequestToken: 'b981ec91-152d-40ca-8063-291c5180c528' }]]);
    elements(f.render()).find(node => node.type === 'button' && node.props.title).props.onClick();
    f.states[0] = [{ ...f.states[0][0], hiringRequestRequestToken: 'f69a725b-b48b-45da-b163-dfa4c30c21d2' }];
    await elements(f.render()).find(node => node.type === 'ConfirmModal' && node.props.isOpen).props.onConfirm();
    assert.deepEqual(cancelled, []);
});
