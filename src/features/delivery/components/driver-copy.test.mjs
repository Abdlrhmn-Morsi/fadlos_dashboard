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
    for (const ns of ['common', 'delivery']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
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
}
