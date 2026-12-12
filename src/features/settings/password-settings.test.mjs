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
const helper = {};
vm.runInNewContext(compile('./password-settings.ts'), { exports: helper });
function harness(
    user = {
        id: 'owner',
        role: 'store_owner',
        hasPassword: false,
        googleConnected: true,
    },
    update = async () => ({}),
) {
    const state = [],
        calls = [],
        errors = [];
    let index = 0;
    const React = {
        createElement: (type, props, ...children) => ({
            type,
            props: { ...props, children },
        }),
    };
    const dependencies = {
        react: {
            default: React,
            useState: (initial) => {
                const i = index++;
                if (!(i in state))
                    state[i] =
                        typeof initial === 'function' ? initial() : initial;
                return [
                    state[i],
                    (value) => {
                        state[i] =
                            typeof value === 'function'
                                ? value(state[i])
                                : value;
                    },
                ];
            },
            useEffect() {},
            useRef: (initial) => {
                const i = index++;
                state[i] ??= { current: initial };
                return state[i];
            },
        },
        'react-router-dom': {
            useSearchParams: () => [
                new URLSearchParams('tab=security'),
                () => {},
            ],
        },
        'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
        'lucide-react': {},
        clsx: { default: () => '' },
        '../../components/ui/WorkspaceIconButton': { default: 'IconButton' },
        './components/ResetPasswordModal': { default: 'ResetPasswordModal' },
        '../auth/api/auth.api': { default: { linkGoogle: async () => ({}) } },
        '../auth/GoogleIdentityButton': { default: 'GoogleIdentityButton' },
        './components/GooglePasswordConfirmation': {
            default: 'GoogleConfirmation',
        },
        './password-settings': helper,
        '../users/api/users.api': {
            updateProfile() {},
            updatePassword: async (data) => {
                calls.push(data);
                return update(data);
            },
        },
        '../../utils/toast': {
            toast: { success() {}, error: (error) => errors.push(error) },
        },
        '../../contexts/LanguageContext': {
            useLanguage: () => ({ isRTL: false }),
        },
        '../../contexts/AuthContext': {
            useAuth: () => ({ user, refreshProfile() {} }),
        },
    };
    const exports = {};
    vm.runInNewContext(compile('./ProfileSettings.tsx'), {
        exports,
        React,
        require: (id) => {
            if (!(id in dependencies))
                throw new Error(`Unexpected dependency ${id}`);
            return dependencies[id];
        },
    });
    const flatten = (e) =>
        !e || typeof e !== 'object'
            ? []
            : [e, ...(e.props?.children ?? []).flat(Infinity).flatMap(flatten)];
    const render = () => {
        index = 0;
        return flatten(exports.default());
    };
    const change = (name, value) =>
        render()
            .find((e) => e.type === 'input' && e.props.name === name)
            .props.onChange({ target: { name, value } });
    const submit = () =>
        render()
            .find((e) => e.type === 'form')
            .props.onSubmit({ preventDefault() {} });
    const confirm = (token) =>
        render()
            .find((e) => e.type === 'GoogleConfirmation')
            .props.onConfirm(token);
    return { render, change, submit, confirm, calls, errors };
}
test('Google-only owners see two new-password fields and no old-password field', () => {
    const h = harness();
    const inputs = h.render().filter((e) => e.type === 'input');
    assert.deepEqual(
        inputs.map((e) => e.props.name),
        ['newPassword', 'confirmPassword'],
    );
    assert.ok(
        inputs.every(
            (e) =>
                e.props.autoComplete === 'new-password' &&
                e.props.minLength === 8,
        ),
    );
});
test('first-password submission requires Google proof and never sends a current password', async () => {
    const h = harness();
    h.change('newPassword', 'DummyPassword123!');
    h.change('confirmPassword', 'DummyPassword123!');
    await h.submit();
    assert.equal(h.calls.length, 0);
    h.confirm('dummy-google-proof');
    await h.submit();
    assert.deepEqual(JSON.parse(JSON.stringify(h.calls)), [
        {
            newPassword: 'DummyPassword123!',
            googleIdToken: 'dummy-google-proof',
        },
    ]);
    const result = h.render();
    assert.equal(result.filter((e) => e.type === 'input').length, 0);
    assert.ok(
        JSON.stringify(result).includes('common:passwordSavedSignInAgain'),
    );
    assert.ok(result.some((e) => e.type === 'a' && e.props.href === '/login'));
    assert.ok(!JSON.stringify(result).includes('dummy-google-proof'));
});
test('existing password accounts use the current password and omit Google credentials', async () => {
    const h = harness({
        id: 'owner',
        role: 'store_owner',
        hasPassword: true,
        googleConnected: true,
    });
    assert.ok(!h.render().some((e) => e.type === 'GoogleConfirmation'));
    h.change('currentPassword', 'DummyOriginal123!');
    h.change('newPassword', 'DummyPassword123!');
    h.change('confirmPassword', 'DummyPassword123!');
    await h.submit();
    assert.deepEqual(JSON.parse(JSON.stringify(h.calls[0])), {
        currentPassword: 'DummyOriginal123!',
        newPassword: 'DummyPassword123!',
    });
});
test('unknown status and passwordless non-Google accounts fail closed', async () => {
    for (const user of [
        { role: 'store_owner' },
        { role: 'store_owner', hasPassword: false, googleConnected: false },
        { role: 'super_admin', hasPassword: false, googleConnected: true },
    ]) {
        const h = harness(user);
        assert.ok(!h.render().some((e) => e.type === 'GoogleConfirmation'));
        await h.submit();
        assert.equal(h.calls.length, 0);
        assert.equal(
            h
                .render()
                .find((e) => e.type === 'button' && e.props.type === 'submit')
                .props.disabled,
            true,
        );
    }
});
test('mismatched passwords never call the API', async () => {
    const h = harness();
    h.change('newPassword', 'DummyPassword123!');
    h.change('confirmPassword', 'different');
    h.confirm('dummy-proof');
    await h.submit();
    assert.equal(h.calls.length, 0);
    assert.equal(h.errors.length, 1);
});
test('duplicate saves are guarded until the first request completes', async () => {
    let finish;
    const pending = new Promise((resolve) => {
        finish = resolve;
    });
    const h = harness(undefined, () => pending);
    h.change('newPassword', 'DummyPassword123!');
    h.change('confirmPassword', 'DummyPassword123!');
    h.confirm('dummy-proof');
    const first = h.submit();
    await h.submit();
    assert.equal(h.calls.length, 1);
    finish({});
    await first;
});
test('rejected identity proofs are cleared and show an accessible error', async () => {
    const h = harness(undefined, async () => {
        throw { response: { data: { message: 'Confirm Google again' } } };
    });
    h.change('newPassword', 'DummyPassword123!');
    h.change('confirmPassword', 'DummyPassword123!');
    h.confirm('dummy-proof');
    await h.submit();
    assert.ok(h.render().some((e) => e.props.role === 'alert'));
    assert.equal(
        h.render().find((e) => e.type === 'button' && e.props.type === 'submit')
            .props.disabled,
        true,
    );
});

test('connecting Google reports a connection and asks for a new sign-in', async () => {
    const h = harness({
        id: 'owner',
        role: 'store_owner',
        hasPassword: true,
        googleConnected: false,
    });
    await h
        .render()
        .find((e) => e.type === 'GoogleIdentityButton')
        .props.onCredential('dummy-link-proof');
    assert.equal(h.calls.length, 0);
    assert.ok(
        JSON.stringify(h.render()).includes('common:googleLinkedSignInAgain'),
    );
});
