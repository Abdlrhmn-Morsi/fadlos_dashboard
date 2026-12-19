import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

const base = { orderId: 'a/b', state: 'needs_attention', canSearchAgain: true, canChooseDriver: true, searchStartedAt: '2026-12-19T10:00:00.000Z' };
const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children || '');
for (const language of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url)));
    const t = key => key.split('.').reduce((a, p) => a?.[p], strings) ?? key;
    const setup = write => componentHarness(new URL('./DispatchSearchActions.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t }) },
        'react-router-dom': { Link: 'a' },
        './dispatch.api': { dispatchApi: { searchAgain: write } },
    });
    test(`search and driver selection are separate visible actions (${language})`, () => {
        const f = setup();
        const nodes = elements(f.render({ data: base, canAssign: true, onChanged() {} }));
        assert(nodes.some(n => n.type === 'button' && text(n).includes(t('matching.searchAgain')) && n.props.className.includes('primary')));
        assert(nodes.some(n => n.type === 'a' && n.props.to === '/orders/batch-assign?orderId=a%2Fb' && text(n).includes(t('matching.chooseDriver'))));
        assert.equal(f.render({ data: base, canAssign: false, onChanged() {} }), null);
        assert.equal(f.render({ data: { ...base, canSearchAgain: false, canChooseDriver: false }, canAssign: true, onChanged() {} }), null);
    });
    test(`restarts once with the previous round marker and keeps preparation out of the request (${language})`, async () => {
        const calls = []; let finish; const changed = [];
        const f = setup((...args) => { calls.push(args); return new Promise(resolve => { finish = resolve; }); });
        const props = { data: base, canAssign: true, onChanged: n => changed.push(n) };
        f.render(props); await f.effects();
        const click = elements(f.render(props)).find(n => n.type === 'button').props.onClick;
        click(); click();
        assert.deepEqual(calls, [['a/b', base.searchStartedAt]]);
        assert(elements(f.render(props)).find(n => n.type === 'button').props.disabled);
        finish({ ...base, state: 'searching', canSearchAgain: false }); await new Promise(resolve => setImmediate(resolve));
        assert.equal(changed.length, 1);
        f.unmount();
    });
    test(`errors are announced without replay and old order responses are ignored (${language})`, async () => {
        let finish;
        const f = setup(() => new Promise(resolve => { finish = resolve; }));
        let changed = 0; const props = { data: base, canAssign: true, onChanged() { changed++; } };
        f.render(props); await f.effects(); elements(f.render(props)).find(n => n.type === 'button').props.onClick();
        f.render({ ...props, data: { ...base, orderId: 'other' } }); await f.effects(); finish(base); await new Promise(resolve => setImmediate(resolve)); assert.equal(changed, 0);
        f.unmount();
        const fail = setup(async () => { throw Error('conflict'); });
        fail.render(props); await fail.effects(); elements(fail.render(props)).find(n => n.type === 'button').props.onClick(); await new Promise(resolve => setImmediate(resolve));
        assert(elements(fail.render(props)).some(n => n.props.role === 'alert' && text(n) === t('matching.searchError')));
    });
}
test('search again sends no preparation or status mutation and resend confirmation names the exact order IDs', async () => {
    const calls = []; const exports = {};
    const api = { post: async (...args) => { calls.push(args); return { data: { data: {} } }; } };
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./dispatch.api.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: () => ({ default: api }) });
    await exports.dispatchApi.searchAgain('a/b', base.searchStartedAt);
    await exports.dispatchApi.propose(['one'], 'driver', ['one']);
    assert.equal(calls[0][0], '/dispatch/store/orders/a%2Fb/search-again');
    assert.equal(JSON.stringify(calls[0][1]), JSON.stringify({ searchStartedAt: base.searchStartedAt }));
    assert.equal(JSON.stringify(calls[1][1]), JSON.stringify({ orderIds: ['one'], deliveryId: 'driver', declinedOrderIds: ['one'] }));
});
