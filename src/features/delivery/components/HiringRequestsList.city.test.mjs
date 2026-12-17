import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentHarness } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/delivery.json`, import.meta.url)));
    const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
    const typeHelper = componentHarness(new URL('../hiring-request-actions.ts', import.meta.url), {}, [], 'hiringWorkType');
    const deps = {
        'react-i18next': { useTranslation: () => ({ t }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../hiring-request-actions': { hiringWorkType: request => typeHelper.render(request), storeHiringActions: () => ({}) },
    };
    for (const type of ['incoming', 'sent']) test(`hiring ${type} shows the saved delivery city instead of generic terms (${language})`, () => {
        const view = componentHarness(new URL('./HiringRequestsList.tsx', import.meta.url), deps);
        const towns = [{ arName: 'أسوان', enName: 'Aswan' }, { arName: 'أسوان', enName: 'Aswan' }];
        for (const requestedDriverType of ['FREELANCER', 'STORE_DRIVER']) {
            const request = { id: 'qa', status: 'PENDING', requestedDriverType, updatedAt: '2026-12-17T10:00:00Z',
                ...(type === 'incoming' ? { delivery: { towns } } : { driver: { deliveryProfile: { towns } } }) };
            const html = renderToStaticMarkup(view.render({ requests: [request], type, loading: false, onAction() {} }));
            assert(html.includes(strings.workflow.deliveryCity));
            assert.equal((html.match(language === 'ar' ? /أسوان/g : /Aswan/g) || []).length, 1);
            assert(!html.includes(strings.workflow.freelanceTerms));
            assert(!html.includes(strings.workflow.exclusiveTerms));
        }
    });
    test(`hiring city handles missing and untranslated names (${language})`, () => {
        const view = componentHarness(new URL('./HiringRequestsList.tsx', import.meta.url), deps);
        for (const [towns, expected] of [[undefined, strings.workflow.cityUnspecified], [[], strings.workflow.cityUnspecified], [[{ arName: ' ', enName: ' ' }], strings.workflow.cityUnspecified], [[{ enName: 'Cairo' }], 'Cairo'], [[{ arName: 'القاهرة' }], 'القاهرة']]) {
            const html = renderToStaticMarkup(view.render({ requests: [{ id: 'qa', status: 'PENDING', delivery: { towns } }], type: 'incoming', loading: false, onAction() {} }));
            assert(html.includes(expected));
            assert(!html.includes('undefined'));
        }
    });
}
