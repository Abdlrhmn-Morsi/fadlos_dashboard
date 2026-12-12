import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const compile = (path) =>
    ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.React,
        },
    }).outputText;
const registration = {};
vm.runInNewContext(compile('./google-registration.ts'), {
    exports: registration,
});
function googleHook(response, portal = 'business') {
    const states = [],
        navigations = [],
        logins = [],
        requests = [];
    const dependencies = {
        react: {
            useRef: (value) => ({ current: value }),
            useState: () => [false, (value) => states.push(value)],
        },
        'react-router-dom': {
            useNavigate:
                () =>
                (...args) =>
                    navigations.push(args),
        },
        'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
        '../../contexts/AuthContext': {
            useAuth: () => ({ login: async (user) => logins.push(user) }),
        },
        '../notification/context/NotificationContext': {
            useNotification: () => ({ loginOneSignal: () => {} }),
        },
        './api/auth.api': {
            default: {
                googleBusiness: async (token) => {
                    requests.push(token);
                    return typeof response === 'function'
                        ? response()
                        : response;
                },
            },
        },
        '../../portal': {
            getPortal: () => portal,
            portalAllowsRole: (_portal, role) =>
                ['store_owner', 'employee'].includes(role),
        },
        './google-registration': registration,
        './auth.utils': { authError: (_error, fallback) => fallback },
    };
    const exports = {};
    vm.runInNewContext(compile('./useBusinessGoogle.ts'), {
        exports,
        require: (id) => dependencies[id],
    });
    return {
        ...exports.useBusinessGoogle(),
        states,
        navigations,
        logins,
        requests,
    };
}
test('new Google owner reaches registration with credentials kept only in memory', async () => {
    registration.clearGoogleRegistration();
    const h = googleHook({
        requiresRegistration: true,
        registrationToken: 'dummy-ticket',
        googleProfile: { name: 'QA Owner', email: 'qa@example.test' },
    });
    await h.signIn('dummy-google-proof');
    assert.equal(h.navigations[0][0], '/register');
    assert.equal(h.navigations[0].length, 1);
    assert.equal(h.logins.length, 0);
    assert.equal(
        registration.pendingGoogleRegistration().registrationToken,
        'dummy-ticket',
    );
    registration.clearGoogleRegistration();
    assert.equal(registration.pendingGoogleRegistration(), undefined);
});
test('linked Google owner enters their existing business account', async () => {
    const h = googleHook({ user: { id: 'owner-one', role: 'store_owner' } });
    await h.signIn('dummy-proof');
    assert.equal(h.logins[0].id, 'owner-one');
    assert.equal(h.navigations[0][0], '/');
});
test('customer, staff and administrator responses cannot be admitted through owner Google login', async () => {
    for (const role of ['customer', 'employee', 'admin', 'super_admin']) {
        const h = googleHook({ user: { id: 'wrong-role', role } });
        await h.signIn('dummy-proof');
        assert.equal(h.logins.length, 0);
        assert.equal(h.navigations.length, 0);
        assert.ok(h.states.includes('googleSignInFailed'));
    }
});
test('unverified owners complete email verification before an authenticated dashboard mounts', async () => {
    const h = googleHook({
        user: { id: 'owner-one', role: 'store_owner' },
        requiresVerification: true,
        verificationToken: 'dummy-verification',
    });
    await h.signIn('dummy-proof');
    assert.equal(h.logins.length, 0);
    assert.equal(h.navigations[0][0], '/verify-email');
});
test('admin portals do not call Google business authentication', async () => {
    const h = googleHook({}, 'admin');
    await h.signIn('dummy-proof');
    assert.equal(h.requests.length, 0);
});
test('Google business duplicate submissions produce one request', async () => {
    let finish;
    const pending = new Promise((resolve) => (finish = resolve));
    const h = googleHook(() => pending);
    const first = h.signIn('dummy-proof');
    await h.signIn('another-proof');
    assert.equal(h.requests.length, 1);
    finish({ user: { id: 'owner', role: 'store_owner' } });
    await first;
});
function registerForm(draft) {
    const state = [],
        calls = [],
        completed = [];
    let index = 0;
    let cleared = 0;
    const React = {
        createElement: (type, props, ...children) => ({
            type,
            props: { ...props, children },
        }),
    };
    const dependencies = {
        react: {
            useState: (initial) => {
                const i = index++;
                if (!(i in state))
                    state[i] =
                        typeof initial === 'function' ? initial() : initial;
                return [
                    state[i],
                    (value) =>
                        (state[i] =
                            typeof value === 'function'
                                ? value(state[i])
                                : value),
                ];
            },
            useRef: (initial) => {
                const i = index++;
                state[i] ??= { current: initial };
                return state[i];
            },
        },
        'react-router-dom': { Link: 'Link', useNavigate: () => () => {} },
        'lucide-react': {},
        'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
        './api/auth.api': {
            default: {
                registerGoogleStoreOwner: async (data) => {
                    calls.push(data);
                    return { user: { id: 'owner', role: 'store_owner' } };
                },
                registerStoreOwner: async (data) => {
                    calls.push(data);
                    return {};
                },
            },
        },
        '../../services/tools.api': { default: {} },
        '../../contexts/CacheContext': {
            useCache: () => ({ clearAllCache() {} }),
        },
        './AuthLayout': { default: 'AuthLayout' },
        './AuthUI': {
            AuthField: 'AuthField',
            AuthMessage: 'AuthMessage',
            AuthSubmit: 'AuthSubmit',
        },
        './auth.utils': { authError: () => '' },
        '../../portal': { getPortal: () => 'business' },
        './GoogleIdentityButton': { default: 'GoogleIdentityButton' },
        './useBusinessGoogle': {
            useBusinessGoogle: () => ({
                loading: false,
                complete: async (data) => completed.push(data),
            }),
        },
        './google-registration': {
            ...registration,
            pendingGoogleRegistration: () => draft,
            clearGoogleRegistration: () => cleared++,
        },
    };
    const exports = {};
    vm.runInNewContext(compile('./Register.tsx'), {
        exports,
        React,
        require: (id) => dependencies[id],
    });
    const flatten = (e) =>
        !e || typeof e !== 'object'
            ? []
            : [e, ...(e.props?.children ?? []).flat(Infinity).flatMap(flatten)];
    const render = () => {
        index = 0;
        return flatten(exports.default());
    };
    return {
        render,
        calls,
        completed,
        cleared: () => cleared,
        submit: () =>
            render()
                .find((e) => e.type === 'form')
                .props.onSubmit({ preventDefault() {} }),
    };
}
test('Google business registration hides password, fixes email and submits only business details plus its ticket', async () => {
    const h = registerForm({
        registrationToken: 'dummy-ticket',
        googleProfile: { name: 'Google Owner', email: 'owner@example.test' },
    });
    const fields = h.render().filter((e) => e.type === 'AuthField');
    assert.ok(!fields.some((e) => e.props.name === 'password'));
    assert.equal(
        fields.find((e) => e.props.name === 'email').props.readOnly,
        true,
    );
    await h.submit();
    assert.equal(h.calls[0].registrationToken, 'dummy-ticket');
    assert.ok(!('password' in h.calls[0]));
    assert.ok(!('email' in h.calls[0]));
    assert.ok(!('role' in h.calls[0]));
    assert.equal(h.completed.length, 1);
    assert.equal(h.cleared(), 1);
});
test('ordinary email registration keeps its password field', () => {
    const h = registerForm();
    assert.ok(
        h
            .render()
            .some((e) => e.type === 'AuthField' && e.props.name === 'password'),
    );
});
