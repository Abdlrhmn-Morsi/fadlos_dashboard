import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

const file = new URL('./DispatchDurationPicker.tsx', import.meta.url);
const props = { id: 'response', value: '90', unit: 'seconds', min: 15, max: 300, label: 'Response', help: 'Time to respond.', onChange() {} };
const create = () => componentHarness(file, {
    'react-i18next': { useTranslation: () => ({ t: key => key }) },
    '../../../components/ui/WorkspaceDialog': { default: 'dialog' },
});
const find = (h, p, id) => elements(h.render(p)).find(n => n.props?.id === id);
const apply = (h, p) => elements(h.render(p)).find(n => n.type === 'dialog').props.footer.props.children[1].props.onClick();

test('saved response and minute-based rules display elapsed MM:SS, including hour boundaries', () => {
    const h = create();
    assert.equal(find(h, props, 'response-value').props.children, '01:30');
    assert.equal(find(h, { ...props, value: '30' }, 'response-value').props.children, '00:30');
    assert.equal(find(h, { ...props, value: '10', unit: 'minutes', max: 60, min: 1 }, 'response-value').props.children, '10:00');
    assert.equal(find(h, { ...props, value: '60', unit: 'minutes', max: 240, min: 1 }, 'response-value').props.children, '60:00');
    assert.equal(find(h, { ...props, value: '240', unit: 'minutes', max: 240, min: 1 }, 'response-value').props.children, '240:00');
});
test('selecting seconds preserves exact precision and commits only on Apply', () => {
    const changes = [], p = { ...props, onChange: v => changes.push(v) }, h = create();
    find(h, p, 'response').props.onClick();
    find(h, p, 'response-seconds').props.onChange({ target: { value: '45' } });
    assert.deepEqual(changes, []);
    apply(h, p);
    assert.deepEqual(changes, ['105']);
    assert.equal(find(h, p, 'response').props['aria-expanded'], false);
});
test('dismissal discards the selection and reopening restores the current saved draft', () => {
    const h = create();
    find(h, props, 'response').props.onClick();
    find(h, props, 'response-minutes').props.onChange({ target: { value: '4' } });
    elements(h.render(props)).find(n => n.type === 'dialog').props.onClose();
    find(h, props, 'response').props.onClick();
    assert.equal(find(h, props, 'response-minutes').props.value, 1);
    assert.equal(find(h, props, 'response-seconds').props.value, 30);
});
test('minute-based rules fix seconds at zero and save minutes, not seconds', () => {
    const changes = [], p = { ...props, value: '10', unit: 'minutes', min: 1, max: 30, onChange: v => changes.push(v) }, h = create();
    find(h, p, 'response').props.onClick();
    assert.equal(find(h, p, 'response-seconds').props.disabled, true);
    find(h, p, 'response-minutes').props.onChange({ target: { value: '12' } });
    apply(h, p);
    assert.deepEqual(changes, ['12']);
});
test('upper/lower boundaries cannot offer invalid durations; saving blocks picker edits', () => {
    const h = create();
    find(h, props, 'response').props.onClick();
    find(h, props, 'response-minutes').props.onChange({ target: { value: '5' } });
    assert.equal(find(h, props, 'response-seconds').props.value, 0);
    assert.equal(elements(find(h, props, 'response-seconds')).find(n => n.type === 'option' && n.props.value === 1).props.disabled, true);
    find(h, props, 'response-minutes').props.onChange({ target: { value: '0' } });
    assert.equal(find(h, props, 'response-seconds').props.value, 15);
    assert.equal(find(h, { ...props, disabled: true }, 'response').props.disabled, true);
    assert.equal(elements(h.render({ ...props, disabled: true })).find(n => n.type === 'dialog').props.isOpen, false);
});
test('all seven dispatch fields use the picker and the submitted API units stay unchanged', () => {
    const policy = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./dispatch-policy.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: policy });
    const writes = [];
    const h = componentHarness(new URL('./DispatchSettingsPanel.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        './dispatch-policy': policy,
        './DispatchDurationPicker': { default: 'duration' },
    });
    const p = { value: { enabled: true, capacity: 5, offerTimeoutSeconds: 90, ackTimeoutSeconds: 60, additionTimeoutSeconds: 45, defaultPrepMinutes: 15, pickupGraceMinutes: 10, maxFoodHoldMinutes: 30, searchWindowMinutes: 10 }, saving: false, onSave: async v => writes.push(v) };
    let nodes = elements(h.render(p));
    assert.equal(nodes.filter(n => n.type === 'duration').length, 7);
    assert.equal(nodes.filter(n => n.props?.type === 'number').length, 0);
    nodes.find(n => n.props?.id === 'dispatch-offerTimeoutSeconds').props.onChange('105');
    nodes = elements(h.render(p));
    nodes.find(n => n.props?.id === 'dispatch-searchWindowMinutes').props.onChange('12');
    nodes = elements(h.render(p));
    nodes.find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
    assert.equal(writes[0].offerTimeoutSeconds, 105);
    assert.equal(writes[0].searchWindowMinutes, 12);
    assert.equal(writes[0].defaultPrepMinutes, 15);
});
