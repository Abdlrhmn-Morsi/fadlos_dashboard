import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';
const policy = { maxStoresPerFreelancer: 5, version: 3, cityChangeCooldownDays: 7 };
function setup(api, states = [policy, '2', false, false, false, '', false]) {
    return componentHarness(new URL('./DriverWorkSettings.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: true }) },
        'react-router-dom': { Link: 'a' },
        '../../components/ConfirmModal': { ConfirmModal: 'ConfirmModal' },
        '../delivery/api/work-policy.api': api,
    }, states);
}
test('changing the driver quota requires confirmation, sends the loaded version and ignores duplicate confirmation', async () => {
    const calls = []; let resolve;
    const page = setup({ updateDriverWorkPolicy: body => { calls.push(body); return new Promise(done => { resolve = done; }); } });
    elements(page.render()).find(e => e.type === 'form').props.onSubmit({ preventDefault() {} });
    assert.equal(calls.length, 0);
    const modal = elements(page.render()).find(e => e.type === 'ConfirmModal');
    assert.equal(modal.props.isOpen, true);
    const save = modal.props.onConfirm(); await modal.props.onConfirm();
    assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{ maxStoresPerFreelancer: 2, version: 3 }]);
    resolve({ ...policy, maxStoresPerFreelancer: 2, version: 4 }); await save;
    assert.equal(page.states[0].version, 4); assert.equal(page.states[6], true);
});
test('a conflicting quota edit stays unsaved and offers an explicit refresh', async () => {
    const page = setup({ updateDriverWorkPolicy: async () => { throw { response: { status: 409 } }; } });
    await elements(page.render()).find(e => e.type === 'ConfirmModal').props.onConfirm();
    assert.equal(page.states[0].version, 3); assert.equal(page.states[6], false);
    assert.equal(page.states[5], 'workflow.changedSettings');
    assert(elements(page.render()).some(e => e.type === 'button' && e.props.children === 'common:refresh'));
});
test('invalid quota values never open a confirmation or save', () => {
    for (const value of ['', '0', '101', '2.5']) {
        const page = setup({}, [policy, value, false, false, false, '', false]);
        elements(page.render()).find(e => e.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(page.states[4], false, value);
    }
});
