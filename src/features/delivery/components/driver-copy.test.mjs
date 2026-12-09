import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['common', 'delivery', 'dashboard']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'common', initImmediate: false });
    const dependencies = {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../../contexts/operational-cache': { invalidateOrderCycleCaches() {} },
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({}), useLocation: () => ({}), Link: 'a' },
    };
    test(`driver photo upload exposes a translated instruction and accessible input name (${language})`, () => {
        const form = componentHarness(new URL('./DeliveryDriverForm.tsx', import.meta.url), dependencies);
        const view = form.render();
        const html = renderToStaticMarkup(view);
        assert(!html.includes('common.click_to_upload'), 'upload instruction must resolve the common namespace');
        const photoInput = elements(view).find(element => element.type === 'input' && element.props.type === 'file' && element.props['aria-label'] === i18n.t('common:click_to_upload'));
        assert(photoInput, 'avatar upload must have the translated accessible name');
    });
    test(`sending a Pending invitation reports sent, not hired (${language})`, async () => {
        const messages = [];
        const marketplace = componentHarness(new URL('./FreelancerMarketplace.tsx', import.meta.url), {
            ...dependencies,
            '../../../components/ConfirmModal': { ConfirmModal: 'ConfirmModal' },
            '../../../utils/toast': { toast: { success: message => messages.push(message), error() {} } },
            '../api/delivery-drivers.api': { hireFreelancer: async () => ({ relation: { id: 'pending-relation' } }) },
        }, [[{ id: 'driver' }], false, null, [], [], false, null, true, 'driver']);
        await elements(marketplace.render()).find(element => element.type === 'ConfirmModal' && element.props.isOpen).props.onConfirm();
        assert.equal(marketplace.states[0][0].hiringStatus, 'PENDING');
        assert.equal(messages[0], language === 'ar' ? 'تم إرسال الدعوة. يجب أن يقبلها المندوب للانضمام.' : 'Invitation sent. The driver must accept it to join.');
    });
    test(`request rows explain a withheld pending username without inventing an identity (${language})`, () => {
        const explanation = language === 'ar' ? 'لا تتم مشاركة اسم المستخدم للطلبات المعلقة.' : 'Username not shared for pending requests.';
        for (const tab of ['sent', 'incoming']) {
            for (const [status, username] of [['PENDING', undefined], ['PENDING', 'qa_shared'], ['ACCEPTED', undefined], ['ACCEPTED', 'qa_shared']]) {
                const requests = { requests: [{ id: 'request', status, updatedAt: '2026-12-09T12:00:00Z', delivery: { profile: { user: { name: 'QA Driver', username } }, verificationStatus: 'VERIFIED' } }], page: 1, totalPages: 1 };
                const empty = { requests: [], page: 1, totalPages: 1 };
                const page = componentHarness(new URL('../pages/DeliveryDriversPage.tsx', import.meta.url), {
                    ...dependencies,
                    '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
                    '../../../hooks/useSubscription': { useSubscription: () => ({ usage: null }) },
                    'react-router-dom': { useNavigate: () => () => {}, useLocation: () => ({}), useSearchParams: () => [new URLSearchParams({ mainTab: tab }), () => {}] },
                }, [tab === 'incoming' ? requests : empty, tab === 'sent' ? requests : empty]);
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
            '../api/delivery-drivers.api': { cancelHiringRequest: async id => cancelled.push(id) },
        }, [[{ id: 'driver', hiringStatus: 'PENDING', hiringRequestId: 'invitation', profile: { user: { name: 'QA Driver' } } }]]);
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
    test(`successful company-driver creation reports account creation after saving (${language})`, async () => {
        const messages = [], errors = [], destinations = [], created = [];
        let completeCreation;
        let invalidations = 0;
        const saved = new Promise(resolve => { completeCreation = resolve; });
        const form = componentHarness(new URL('./DeliveryDriverForm.tsx', import.meta.url), {
            ...dependencies,
            'react-router-dom': { useNavigate: () => destination => destinations.push(destination), useParams: () => ({}), useLocation: () => ({}), Link: 'a' },
            '../../../utils/toast': { toast: { success: message => messages.push(message), error: message => errors.push(message) } },
            '../../../contexts/operational-cache': { invalidateOrderCycleCaches() { invalidations++; } },
            '../api/delivery-drivers.api': {
                createStoreDriver: data => { created.push(data); return saved; },
                updateStoreDriver: () => assert.fail('creation must use the company-driver create endpoint'),
            },
        }, [false, false, { name: 'QA Store Driver', username: 'qa_driver', email: 'c2.d2@example.test', phone: '01099004002', password: '12345678', vehicleType: 'motorcycle', townIds: ['town'], placeIds: ['place'] }]);
        const submitting = elements(form.render()).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(created.length, 1);
        assert.equal(created[0].email, 'c2.d2@example.test');
        assert.equal(created[0].vehicleType, 'motorcycle');
        assert.equal(messages.length, 0, 'success cannot be announced before creation completes');
        assert.equal(destinations.length, 0);
        completeCreation({ id: 'created-company-driver' });
        await submitting;
        assert.deepEqual(messages, [language === 'ar' ? 'تم إنشاء حساب مندوب المتجر بنجاح.' : 'Store driver account created successfully.']);
        assert.equal(errors.length, 0);
        assert.equal(invalidations, 1);
        assert.deepEqual(destinations, ['/delivery-drivers']);
        assert.equal(form.states[0], false);
    });
    test(`company-driver updates retain their update confirmation (${language})`, async () => {
        const messages = [], updated = [];
        const data = { name: 'QA Store Driver', username: 'qa_driver', email: 'c2.d2@example.test', phone: '01099004002', password: '', vehicleType: 'motorcycle', townIds: [], placeIds: [] };
        const form = componentHarness(new URL('./DeliveryDriverForm.tsx', import.meta.url), {
            ...dependencies,
            'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({ id: 'existing-company-driver' }), useLocation: () => ({}), Link: 'a' },
            '../../../utils/toast': { toast: { success: message => messages.push(message), error() {} } },
            '../api/delivery-drivers.api': {
                createStoreDriver: () => assert.fail('editing must not create another account'),
                updateStoreDriver: async (id, payload) => updated.push({ id, payload }),
            },
        }, [false, false, data, [], [], [], '', null, null, data]);
        await elements(form.render()).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(updated.length, 1);
        assert.equal(updated[0].id, 'existing-company-driver');
        assert(!('password' in updated[0].payload), 'unchanged empty passwords remain omitted');
        assert.deepEqual(messages, [i18n.t('common:update_success')]);
    });
}
