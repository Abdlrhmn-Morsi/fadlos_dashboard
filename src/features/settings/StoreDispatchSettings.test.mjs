import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

const settings = { enabled: false, configured: true, capacity: 5, offerTimeoutSeconds: 90, ackTimeoutSeconds: 60, additionTimeoutSeconds: 45, defaultPrepMinutes: 25, pickupGraceMinutes: 10, maxFoodHoldMinutes: 30, maxAttempts: 5, searchWindowMinutes: 12 };
const flush = () => new Promise(resolve => setImmediate(resolve));
function harness(role, api) {
    return componentHarness(new URL('./StoreDispatchSettings.tsx', import.meta.url), {
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role } }) },
        '../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: 'a' },
        '../orders/dispatch/DispatchSettingsPanel': { default: 'panel' },
        '../orders/dispatch/dispatch.api': { dispatchApi: api },
    });
}
test('dispatch settings denies employees without reading or writing policy', async () => {
    let reads = 0;
    const f = harness('employee', { settings: async () => { reads++; } });
    assert.equal(f.render({ onSaved() {} }), null);
    await f.effects();
    assert.equal(reads, 0);
});
test('owner loads saved policy and cannot accidentally save during load', async () => {
    let writes = 0;
    const f = harness('store_owner', { settings: async () => settings, saveSettings: async () => { writes++; } });
    assert.equal(elements(f.render({ onSaved() {} })).filter(n => n.type === 'panel').length, 0);
    await f.effects();
    const panel = elements(f.render({ onSaved() {} })).find(n => n.type === 'panel');
    assert.equal(panel.props.value, settings);
    assert.equal(writes, 0);
});
test('save uses the canonical response and blocks duplicate writes', async () => {
    let resolve;
    const saved = [];
    const writes = [];
    const f = harness('store_owner', { settings: async () => settings, saveSettings: draft => { writes.push(draft); return new Promise(done => { resolve = done; }); } });
    const busyStates = [];
    const props = { onSaved: value => saved.push(value), onSavingChange: value => busyStates.push(value) };
    f.render(props); await f.effects();
    const panel = elements(f.render(props)).find(n => n.type === 'panel');
    const draft = { ...settings, defaultPrepMinutes: 30 };
    const request = panel.props.onSave(draft);
    await panel.props.onSave(draft);
    assert.equal(writes.length, 1);
    assert.equal(elements(f.render(props)).find(n => n.type === 'panel').props.saving, true);
    const canonical = { ...draft, capacity: 8 };
    resolve(canonical); await request;
    assert.equal(saved[0], canonical);
    assert.equal(busyStates.join(','), 'true,false');
    assert.equal(elements(f.render(props)).find(n => n.type === 'panel').props.value, canonical);
});
test('failed load can retry and late reads cannot revive an unmounted form', async () => {
    let reads = 0;
    let resolve;
    const f = harness('store_owner', { settings: () => ++reads === 1 ? Promise.reject(new Error('offline')) : new Promise(done => { resolve = done; }) });
    const props = { onSaved() {} };
    f.render(props); await f.effects();
    let nodes = elements(f.render(props));
    assert(nodes.some(n => n.props?.role === 'alert'));
    nodes.find(n => n.type === 'button').props.onClick();
    f.render(props); await f.effects();
    f.unmount(); resolve(settings); await flush();
    assert.equal(f.states[0], null);
});
test('failed save preserves the editable policy and does not report success', async () => {
    let saved = false;
    const f = harness('store_owner', { settings: async () => settings, saveSettings: async () => { throw new Error('offline'); } });
    const props = { onSaved: () => { saved = true; } };
    f.render(props); await f.effects();
    await elements(f.render(props)).find(n => n.type === 'panel').props.onSave(settings);
    const nodes = elements(f.render(props));
    assert(nodes.some(n => n.props?.role === 'alert'));
    assert.equal(nodes.find(n => n.type === 'panel').props.saving, false);
    assert.equal(saved, false);
});

test('store settings deep link has an independent form and synchronizes the saved preparation draft', () => {
    const f = componentHarness(new URL('./StoreSettings.tsx', import.meta.url), {
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
        '../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner' } },
        '../../types/permissions': { Permissions: { STORE_VIEW: 'store.view', STORE_UPDATE: 'store.update' } },
        '../../hooks/useSubscription': { useSubscription: () => ({ hasFeature: () => true }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        'react-i18next': { useTranslation: () => ({ t: key => key, i18n: { language: 'en' } }) },
        'react-router-dom': { useNavigate: () => () => {}, useSearchParams: () => [new URLSearchParams('tab=dispatch')] },
        './StoreDispatchSettings': { default: 'dispatch-settings' },
        '../../components/common/PreparationTimePicker': { default: 'prep-picker' },
    }, [false, false, { id: 'store', defaultPrepMinutes: 15 }]);
    let nodes = elements(f.render());
    assert.equal(nodes.filter(n => n.type === 'form').length, 0);
    assert.equal(nodes.filter(n => n.type === 'button' && n.props.type === 'submit').length, 0);
    nodes.find(n => n.type === 'dispatch-settings').props.onSavingChange(true);
    nodes = elements(f.render());
    assert(nodes.filter(n => n.type === 'button' && n.props['aria-pressed'] !== undefined).every(n => n.props.disabled));
    nodes.find(n => n.type === 'dispatch-settings').props.onSavingChange(false);
    nodes.find(n => n.type === 'dispatch-settings').props.onSaved(settings);
    nodes.find(n => n.type === 'button' && n.props['aria-label'] === 'management').props.onClick();
    nodes = elements(f.render());
    assert.equal(nodes.find(n => n.type === 'prep-picker').props.value, '25');
    assert.equal(nodes.filter(n => n.type === 'form').length, 1);
    assert.equal(nodes.find(n => n.type === 'button' && n.props.type === 'submit').props.form, 'store-settings-form');
});


test('missing timings are suggestions only and saved values always win', async () => {
    const policy = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../orders/dispatch/dispatch-policy.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: policy });
    const writes = [];
    const create = () => componentHarness(new URL('../orders/dispatch/DispatchSettingsPanel.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        './dispatch-policy': policy,
        '../../../components/common/PreparationTimePicker': { default: 'picker' },
    });
    const missing = { ...settings, configured: false, offerTimeoutSeconds: null, ackTimeoutSeconds: null, additionTimeoutSeconds: null, defaultPrepMinutes: null, pickupGraceMinutes: null, maxFoodHoldMinutes: null, maxAttempts: null, searchWindowMinutes: null };
    const f = create();
    const props = { value: missing, saving: false, onSave: async value => writes.push(value) };
    let nodes = elements(f.render(props));
    assert.equal(writes.length, 0);
    assert.equal(f.states[0].enabled, false);
    assert.equal(f.states[0].offerTimeoutSeconds, '60');
    assert.equal(f.states[0].defaultPrepMinutes, '15');
    assert.equal(f.states[0].pickupGraceMinutes, '10');
    assert.equal(f.states[0].maxFoodHoldMinutes, '30');
    assert.equal(f.states[0].searchWindowMinutes, '10');
    const toggle = nodes.find(n => n.props?.role === 'switch');
    assert.equal(toggle.props['aria-checked'], false);
    toggle.props.onChange({ target: { checked: true } });
    assert.equal(writes.length, 0);
    nodes = elements(f.render(props));
    assert.equal(nodes.find(n => n.props?.role === 'switch').props['aria-checked'], true);
    nodes.find(n => n.props?.role === 'switch').props.onChange({ target: { checked: false } });
    nodes = elements(f.render(props));
    await nodes.find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
    assert.equal(writes[0].enabled, false);
    const saved = create();
    nodes = elements(saved.render({ ...props, value: settings }));
    assert.equal(saved.states[0].offerTimeoutSeconds, '90');
    assert.equal(saved.states[0].defaultPrepMinutes, '25');
    assert.equal(saved.states[0].searchWindowMinutes, '12');
    assert.equal(nodes.some(n => n.props?.children === 'dispatch.suggestedTimings'), false);
});
