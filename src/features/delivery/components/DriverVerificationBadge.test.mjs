import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentHarness } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/delivery.json`, import.meta.url)));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
    const translation = { 'react-i18next': { useTranslation: () => ({ t }) } };
    const badge = componentHarness(new URL('./DriverVerificationBadge.tsx', import.meta.url), translation);
    const deps = {
        ...translation,
        './DriverVerificationBadge': { default: props => badge.render(props) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        'react-router-dom': { Link: ({ to, children }) => React.createElement('a', { href: to }, children) },
    };
    for (const [status, label] of [['VERIFIED', 'verified'], ['UNDER_REVIEW', 'not_verified'], ['REJECTED', 'not_verified'], [undefined, 'unavailable'], ['UNRECOGNIZED', 'unavailable']]) {
        test(`driver verification is visible on request and roster cards: ${language}/${status}`, () => {
            const request = componentHarness(new URL('./HiringRequestsList.tsx', import.meta.url), deps);
            const roster = componentHarness(new URL('./DriverRosterCards.tsx', import.meta.url), deps);
            const views = [
                request.render({ type: 'incoming', loading: false, requests: [{ id: 'qa', status: 'PENDING', updatedAt: '2026-12-17T10:00:00Z', delivery: { verificationStatus: status, profile: { user: { name: 'QA Driver' } } } }], onAction() {} }),
                request.render({ type: 'sent', loading: false, requests: [{ id: 'qa', status: 'PENDING', updatedAt: '2026-12-17T10:00:00Z', driver: { name: 'QA Driver', deliveryProfile: { verificationStatus: status } } }], onAction() {} }),
                roster.render({ drivers: [{ id: 'qa', name: 'QA Driver', deliveryProfile: { verificationStatus: status } }], canManage: false, onRemove() {}, onApprove() {} }),
            ];
            for (const view of views) {
                const html = renderToStaticMarkup(view);
                assert(html.includes(strings.drivers.verification[label]), 'status must appear as visible text, not only an icon');
                if (label !== 'verified') assert(!html.includes('data-state="verified"'), 'hiring or unknown states must not imply verification');
            }
        });
    }
}
