import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url)));
    const t = (key, values = {}) => (key.split('.').reduce((obj, part) => obj?.[part], strings) ?? key).replace(/{{(\w+)}}/g, (_, name) => String(values[name]));
    const deps = {
        'react-i18next': { useTranslation: () => ({ t }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../../utils/time-format': { formatClock: () => language === 'ar' ? '10:30 م' : '10:30 PM' },
    };
    const props = { orderId: 'qa', status: 'pending', onPrepared() {} };
    const globals = { setInterval: () => 1, clearInterval() {} };
    test(`quick choices select durations without typing or submitting (${language})`, () => {
        const calls = [];
        const picker = componentHarness(new URL('../../../components/common/PreparationTimePicker.tsx', import.meta.url), { 'react-i18next': deps['react-i18next'] });
        const view = picker.render({ id: 'qa-duration', value: '15', onChange: value => calls.push(value), required: true });
        const nodes = elements(view);
        assert.equal(view.type, 'fieldset');
        assert(!nodes.some(node => node.type === 'input' || node.type === 'select'));
        const buttons = nodes.filter(node => node.type === 'button');
        assert.equal(buttons.length, 6);
        assert(buttons.every(node => node.props.type === 'button'));
        for (const [index, duration] of [10, 15, 20, 30, 45].entries()) {
            assert.equal(buttons[index].props['aria-pressed'], duration === 15);
            buttons[index].props.onClick();
        }
        assert.deepEqual(calls, ['10', '15', '20', '30', '45']);
        assert(renderToStaticMarkup(view).includes(strings.preparation.duration));
    });
    test(`custom hours and minutes retain suggestions and enforce duration bounds (${language})`, () => {
        let value = '75';
        const picker = componentHarness(new URL('../../../components/common/PreparationTimePicker.tsx', import.meta.url), { 'react-i18next': deps['react-i18next'] });
        const render = () => elements(picker.render({ id: 'qa-duration', value, onChange: next => { value = next; } }));
        let nodes = render();
        assert.equal(nodes.find(node => node.props.id === 'qa-duration-hours').props.value, 1);
        assert.equal(nodes.find(node => node.props.id === 'qa-duration-minutes').props.value, 15);
        nodes.find(node => node.props.id === 'qa-duration-minutes').props.onChange({ target: { value: '30' } });
        assert.equal(value, '90');
        nodes = render();
        nodes.find(node => node.props.id === 'qa-duration-hours').props.onChange({ target: { value: '4' } });
        assert.equal(value, '240');
        nodes = render();
        const minuteOptions = elements(nodes.find(node => node.props.id === 'qa-duration-minutes')).filter(node => node.type === 'option' && node.props.value !== '');
        assert.deepEqual(minuteOptions.map(node => node.props.value), [0]);
        nodes.find(node => node.props.id === 'qa-duration-hours').props.onChange({ target: { value: '0' } });
        assert.equal(value, '1');
        nodes = render();
        nodes.find(node => node.props['aria-controls'] === 'qa-duration-custom').props.onClick();
        nodes = render();
        nodes.find(node => node.type === 'button' && renderToStaticMarkup(node).includes('10 ')).props.onClick();
        assert.equal(value, '10');
        assert(!render().some(node => node.type === 'select'));
    });
    test(`custom selection never invents a value and inheritance can be restored (${language})`, () => {
        const calls = [];
        const picker = componentHarness(new URL('../../../components/common/PreparationTimePicker.tsx', import.meta.url), { 'react-i18next': deps['react-i18next'] });
        const props = { id: 'qa-duration', value: '', onChange: value => calls.push(value), placeholder: 'Inherit', required: true };
        elements(picker.render(props)).find(node => node.props['aria-controls'] === 'qa-duration-custom').props.onClick();
        let nodes = elements(picker.render(props));
        assert.equal(calls.length, 0);
        assert.equal(nodes.find(node => node.props.id === 'qa-duration-minutes').props.value, '');
        assert.equal(nodes.find(node => node.props.id === 'qa-duration-minutes').props.required, true);
        nodes = elements(picker.render({ ...props, value: '75', required: false }));
        nodes.find(node => node.props.className === 'preparation-time-picker-inherit').props.onClick();
        assert.deepEqual(calls, ['']);
        nodes = elements(picker.render({ ...props, value: '75', disabled: true }));
        assert(nodes.filter(node => node.type === 'select' || node.type === 'button').every(node => node.props.disabled));
        assert(!elements(picker.render({ ...props, required: false, allowUnset: false })).some(node => node.props.className === 'preparation-time-picker-inherit'));
    });
    test(`automatic duration is adjustable and an estimate never accepts the order (${language})`, async () => {
        const calls = [];
        const f = componentHarness(new URL('./PrepareOrderAction.tsx', import.meta.url), { ...deps, './dispatch.api': { dispatchApi: {
            preparationEstimate: async () => ({ suggestedMinutes: 15, source: 'store' }),
            prepare: async (...args) => calls.push(args),
        } } }, [], 'default', globals);
        f.render(props); await f.effects();
        let nodes = elements(f.render(props));
        assert.equal(nodes.find(node => node.props.id === 'prep-qa').props.value, '15');
        assert.equal(calls.length, 0);
        nodes.find(node => node.props.children === strings.preparation.moreFive).props.onClick();
        nodes = elements(f.render(props));
        assert.equal(nodes.find(node => node.props.id === 'prep-qa').props.value, '20');
        await nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.deepEqual(calls, [['qa', 20]]);
        f.unmount();
    });
    test(`saved ready deadlines stay fixed until an explicit duration change (${language})`, async () => {
        const deadline = '2030-01-01T21:13:00Z';
        const clocks = [], calls = [];
        let tick;
        const f = componentHarness(new URL('./PrepareOrderAction.tsx', import.meta.url), {
            ...deps,
            '../../../utils/time-format': { formatClock: value => { clocks.push(value); return String(value); } },
            './dispatch.api': { dispatchApi: { preparationEstimate: async () => ({ suggestedMinutes: 15, source: 'remaining', currentReadyAt: deadline }), prepare: async (...args) => calls.push(args) } },
        }, [], 'default', { setInterval: fn => { tick = fn; return 1; }, clearInterval() {} });
        const p = { ...props, status: 'preparing' };
        f.render(p); await f.effects();
        let nodes = elements(f.render(p));
        assert.equal(clocks.at(-1), deadline);
        assert.equal(nodes.find(node => node.type === 'button' && node.props.type === 'submit').props.disabled, true);
        tick(); nodes = elements(f.render(p));
        assert.equal(clocks.at(-1), deadline);
        await nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.equal(calls.length, 0);
        nodes.find(node => node.props.id === 'prep-qa').props.onChange('20');
        nodes = elements(f.render(p));
        assert.equal(typeof clocks.at(-1), 'number');
        assert.equal(nodes.find(node => node.type === 'button' && node.props.type === 'submit').props.disabled, false);
        await nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
        assert.deepEqual(calls, [['qa', 20]]);
        f.unmount();
    });
    test(`a delayed suggestion cannot replace a manual selection (${language})`, async () => {
        let resolve;
        const f = componentHarness(new URL('./PrepareOrderAction.tsx', import.meta.url), { ...deps, './dispatch.api': { dispatchApi: { preparationEstimate: () => new Promise(done => { resolve = done; }) } } }, [], 'default', globals);
        f.render(props); await f.effects();
        elements(f.render(props)).find(node => node.props.id === 'prep-qa').props.onChange('25');
        resolve({ suggestedMinutes: 10, source: 'products' });
        await new Promise(done => setImmediate(done));
        assert.equal(elements(f.render(props)).find(node => node.props.id === 'prep-qa').props.value, '25');
        f.unmount();
    });
    test(`failed suggestions retain a usable picker and retry (${language})`, async () => {
        const f = componentHarness(new URL('./PrepareOrderAction.tsx', import.meta.url), { ...deps, './dispatch.api': { dispatchApi: { preparationEstimate: async () => { throw new Error('offline'); } } } }, [], 'default', globals);
        f.render(props); await f.effects();
        const view = f.render(props);
        assert(renderToStaticMarkup(view).includes(strings.preparation.loadError));
        assert(elements(view).some(node => node.props.id === 'prep-qa'));
        f.unmount();
    });
}
