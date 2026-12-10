import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

const promo = { id: 'code', code: 'CODE10', description: 'CODE10', descriptionAr: 'للمتابعين', type: 'percentage', value: 10, currentUses: 0, maxUses: 10, isActive: true };
function view(props = {}, language = 'en') {
    const page = componentHarness(new URL('./PromoCampaignCard.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ language }) },
    });
    return elements(page.render({ promo, canUpdate: false, canDelete: false, ...props }));
}

test('campaign actions respect update and delete permissions', () => {
    assert.equal(view().filter(x => x.type === 'button').length, 0);
    const calls = [];
    const buttons = view({ canUpdate: true, canDelete: true, onEdit: () => calls.push('edit'), onToggle: () => calls.push('toggle'), onDelete: () => calls.push('delete') }).filter(x => x.type === 'button');
    buttons.forEach(x => x.props.onClick());
    assert.deepEqual(calls, ['edit', 'toggle', 'delete']);
});

test('usage shows zero accurately and unlimited use has no misleading progress bar', () => {
    const progress = view().find(x => x.type === 'progress');
    assert.equal(progress.props.value, 0);
    assert.equal(progress.props.max, 10);
    assert.equal(view({ promo: { ...promo, maxUses: null, currentUses: 8 } }).filter(x => x.type === 'progress').length, 0);
});

test('campaign code is displayed once and Arabic description is selected', () => {
    assert.equal(view().filter(x => x.type === 'bdi' && x.props.children === 'CODE10').length, 1);
    assert.ok(view({}, 'ar').some(x => x.type === 'p' && x.props.children === 'للمتابعين'));
});

test('automatic campaigns retain the API isAutoApply flag', () => {
    assert.ok(view({ promo: { ...promo, isAutoApply: true } }).some(x => x.type === 'span' && x.props.children === 'autoApply'));
});
