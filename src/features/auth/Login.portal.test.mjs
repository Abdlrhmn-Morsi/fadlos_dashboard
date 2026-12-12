import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const output = ts.transpileModule(readFileSync(new URL('./Login.tsx', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
async function submit(response, portal = 'business') {
    const navigations = [], logins = [], state = [];
    let index = 0;
    const React = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const dependencies = {
        react: { useState: (initial) => { const i = index++; return [initial, value => state.push({ i, value })]; } },
        'react-router-dom': { useNavigate: () => (...args) => navigations.push(args), Link: 'Link' },
        'lucide-react': {},
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        './GoogleIdentityButton': {default:'GoogleIdentityButton'},
        './useBusinessGoogle': {useBusinessGoogle:()=>({loading:false,signIn(){}})},
        './api/auth.api': { default: { login: async () => response } },
        '../notification/context/NotificationContext': { useNotification: () => ({ loginOneSignal: () => {} }) },
        '../../contexts/AuthContext': { useAuth: () => ({ login: async user => logins.push(user) }) },
        './AuthLayout': { default: 'AuthLayout' },
        './AuthUI': { AuthField: 'AuthField', AuthMessage: 'AuthMessage', AuthSubmit: 'AuthSubmit' },
        './auth.utils': { authError: (_error, fallback) => fallback },
        '../../portal': {
            getPortal: () => portal,
            portalAllowsRegistration: p => p === 'business',
            portalAllowsRole: (p, role) => (p === 'admin' ? ['admin', 'super_admin'] : ['store_owner', 'employee']).includes(role),
        },
    };
    const exports = {};
    vm.runInNewContext(output, { exports, React, require: id => dependencies[id] });
    const tree = exports.default();
    const flatten = e => !e || typeof e !== 'object' ? [] : [e, ...(e.props?.children ?? []).flat(Infinity).flatMap(flatten)];
    const form = flatten(tree).find(e => e.type === 'form');
    await form.props.onSubmit({ preventDefault() {} });
    return { tree, navigations, logins, state };
}

test('an unverified business login reaches verification instead of mounting an authenticated dashboard', async () => {
    const result = await submit({ user: { id: 'owner', role: 'store_owner' }, requiresVerification: true, verificationToken: 'dummy-temporary-token' });
    assert.equal(result.logins.length, 0);
    assert.equal(result.navigations[0][0], '/verify-email');
    assert.equal(result.navigations[0][1].state.token, 'dummy-temporary-token');
});

test('a foreign portal role cannot be admitted even if an API response contains a user', async () => {
    for (const [portal, role] of [['business', 'super_admin'], ['admin', 'store_owner']]) {
        const result = await submit({ user: { id: 'wrong-family', role } }, portal);
        assert.equal(result.logins.length, 0);
        assert.equal(result.navigations.length, 0);
        assert.ok(result.state.some(update => update.value === 'invalidCredentials'));
    }
});

test('verified administrators enter the admin portal with admin-specific sign-in copy', async () => {
    const result = await submit({ user: { id: 'platform-admin', role: 'super_admin' } }, 'admin');
    assert.equal(result.logins.length, 1);
    assert.equal(result.navigations[0][0], '/');
    assert.equal(result.tree.props.title, 'admin.signInTitle');
});
