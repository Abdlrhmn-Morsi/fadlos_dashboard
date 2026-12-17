import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url)));
    const t = (key, values = {}) => (key.split('.').reduce((obj, part) => obj?.[part], strings) ?? key).replace('{{count}}', String(values.count));
    const deps = {
        'react-i18next': { useTranslation: () => ({ t }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../../utils/time-format': { formatClock: () => language === 'ar' ? '10:30 م' : '10:30 PM' },
    };
    const props = { orderId: 'qa', status: 'pending', onPrepared() {} };
    const globals = { setInterval: () => 1, clearInterval() {} };
    test(`duration picker offers 1–240 minutes without a numeric typing field (${language})`, () => {
        const picker = componentHarness(new URL('../../../components/common/PreparationTimePicker.tsx', import.meta.url), { 'react-i18next': deps['react-i18next'] });
        const view = picker.render({ id: 'qa-duration', value: '15', onChange() {} });
        const nodes = elements(view);
        assert(!nodes.some(node => node.type === 'input'));
        const select = nodes.find(node => node.type === 'select');
        assert.equal(select.props.id, 'qa-duration');
        const choices = nodes.filter(node => node.type === 'option' && node.props.value !== '');
        assert.equal(choices.length, 240);
        assert.equal(choices[0].props.value, 1);
        assert.equal(choices.at(-1).props.value, 240);
        assert(renderToStaticMarkup(view).includes(strings.preparation.duration));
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
