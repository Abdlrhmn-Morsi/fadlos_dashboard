import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const source = readFileSync(
    new URL('./GoogleIdentityButton.tsx', import.meta.url),
    'utf8',
).replace('import.meta.env.VITE_GOOGLE_CLIENT_ID', "'dummy-web-client'");
const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
}).outputText;
function harness() {
    let callback,
        button,
        cleanup,
        index = 0;
    let initialized = 0;
    const identities = [];
    const React = {
        createElement: (type, props, ...children) => ({
            type,
            props: { ...props, children },
        }),
    };
    const identity = {
        initialize: (options) => {
            initialized++;
            callback = options.callback;
        },
        renderButton: (_el, options) => (button = options),
    };
    const dependencies = {
        react: {
            useState: () => [false, () => {}],
            useRef: (initial) => {
                index++;
                return {
                    current:
                        index % 2 === 1 ? { replaceChildren() {} } : initial,
                };
            },
            useEffect: (effect) => {
                cleanup = effect();
            },
        },
        'react-i18next': {
            useTranslation: () => ({
                t: (key) => key,
                i18n: { language: 'en' },
            }),
        },
    };
    const exports = {};
    vm.runInNewContext(output, {
        exports,
        React,
        window: { google: { accounts: { id: identity } } },
        require: (id) => dependencies[id],
    });
    return {
        mount: async (disabled = false) => {
            index = 0;
            exports.default({
                disabled,
                onCredential: (token) => identities.push(token),
            });
            await Promise.resolve();
        },
        click: () => button.click_listener(),
        credential: (token) => callback({ credential: token }),
        unmount: () => cleanup(),
        identities,
        initialized: () => initialized,
    };
}
test('Google credentials are accepted only for an explicitly clicked active button', async () => {
    const h = harness();
    await h.mount();
    h.credential('unsolicited');
    assert.equal(h.identities.length, 0);
    h.click();
    h.credential('dummy-proof');
    h.credential('duplicate');
    assert.deepEqual(h.identities, ['dummy-proof']);
});
test('a late response after navigation cannot reach the next screen', async () => {
    const h = harness();
    await h.mount();
    h.click();
    h.unmount();
    await h.mount();
    h.credential('old-screen-proof');
    assert.equal(h.identities.length, 0);
    assert.equal(h.initialized(), 1);
    h.click();
    h.credential('current-screen-proof');
    assert.deepEqual(h.identities, ['current-screen-proof']);
});
test('disabled Google buttons cannot authorize a second mutation', async () => {
    const h = harness();
    await h.mount(true);
    h.click();
    h.credential('dummy-proof');
    assert.equal(h.identities.length, 0);
});
