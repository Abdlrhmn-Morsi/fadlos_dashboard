import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

function setup(fail = false) {
    const requests = [];
    const page = componentHarness(new URL('./ReviewList.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { useNavigate: () => () => {} },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false, language: 'en' }) },
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' } }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache() {}, setCache() {}, invalidateCache() {} }) },
        './api/reviews.api': { default: { getStoreManagementReviews: async params => {
            requests.push(params);
            if (fail) throw new Error('Unavailable');
            return { data: [], meta: { total: 0, totalPages: 1 } };
        } } },
    });
    return { page, requests, view: () => elements(page.render()) };
}

test('review tabs send the lowercase API enum values', async () => {
    const f = setup();
    f.view(); await f.page.effects();
    assert.equal(f.requests[0].type, 'store');
    f.view().find(x => x.props?.['aria-label'] === 'specificProducts').props.onClick();
    f.view(); await f.page.effects();
    assert.equal(f.requests.at(-1).type, 'product');
});

test('failed review requests show a retry error rather than an empty list', async () => {
    const f = setup(true);
    f.view(); await f.page.effects();
    const view = f.view();
    assert.ok(view.some(x => x.props?.role === 'alert'));
    assert.ok(!view.some(x => x.props?.children === 'noFeedbackYet'));
    await view.find(x => x.type === 'button' && x.props.children === 'common:retry').props.onClick();
    assert.equal(f.requests.length, 2);
});
