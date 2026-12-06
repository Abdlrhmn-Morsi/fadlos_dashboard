import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const output = ts.transpileModule(readFileSync(new URL('./CheckoutLinkPage.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
}).outputText;
function render(portal, search, initialize = async () => {}) {
    const effects = [], state = [];
    let calls = 0;
    const React = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const dependencies = {
        react: { useEffect: effect => effects.push(effect), useState: initial => [initial, value => state.push(value)] },
        'react-router-dom': { Link: 'Link', Navigate: 'Navigate', useLocation: () => ({ search }) },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../auth/AuthLayout': { default: 'AuthLayout' },
        '../../auth/AuthUI': { AuthMessage: 'AuthMessage' },
        '../../../hooks/usePaddle': { initializePaddle: () => { calls++; return initialize(); } },
        '../../../portal': { getPortal: () => portal },
        '../checkout-link': { checkoutTransactionFromSearch: query => {
            const values = new URLSearchParams(query).getAll('_ptxn');
            return values.length === 1 && /^txn_[a-z0-9]{26}$/.test(values[0]) ? values[0] : null;
        } },
    };
    const exports = {};
    vm.runInNewContext(output, { exports, React, require: id => dependencies[id] });
    const wrapper = exports.default();
    const tree = typeof wrapper.type === 'function' ? wrapper.type() : wrapper;
    return { tree, state, effects, calls: () => calls };
}
const query = '?_ptxn=txn_01m919tq5j00rgdpqzap8sg9qp';

test('a business payment link initializes Paddle without an application login', async () => {
    const result = render('business', query);
    assert.equal(result.tree.type, 'AuthLayout');
    const cleanup = result.effects[0]();
    await Promise.resolve();
    assert.equal(result.calls(), 1);
    cleanup();
});

test('admin and unconfigured portals cannot mount the public business checkout', () => {
    for (const portal of ['admin', 'legacy', 'unconfigured']) {
        const result = render(portal, query);
        assert.equal(result.tree.type, 'Navigate');
        assert.equal(result.tree.props.to, '/login');
        assert.equal(result.calls(), 0);
        assert.equal(result.effects.length, 0);
    }
});

test('invalid links avoid Paddle and SDK failures produce a visible error state', async () => {
    const invalid = render('business', '?_ptxn=bad');
    invalid.effects[0]();
    assert.equal(invalid.calls(), 0);
    const failed = render('business', query, async () => { throw new Error('unavailable'); });
    failed.effects[0]();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(failed.state, [true]);
});
