import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('./portal-policy.ts', import.meta.url), 'utf8');
const exports = {};
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
const { resolvePortal, portalAllowsRole, portalAuthPath, portalAllowsRegistration } = exports;

test('portal selection uses exact production hosts or an explicit deployment mode', () => {
    assert.equal(resolvePortal('admin.fadlos.com'), 'admin');
    assert.equal(resolvePortal('business.fadlos.com'), 'business');
    assert.equal(resolvePortal('nodejs-123.cloudwaysnodeapps.com', 'admin'), 'admin');
    assert.equal(resolvePortal('nodejs-123.cloudwaysnodeapps.com', 'business'), 'business');
    for (const host of ['admin.fadlos.com.attacker.test', 'business.fadlos.com.attacker.test', 'fadlos.com', 'localhost']) {
        assert.equal(resolvePortal(host), 'unconfigured');
    }
    assert.equal(resolvePortal('localhost', undefined, true), 'legacy');
    assert.equal(resolvePortal('admin.fadlos.com', 'business'), 'unconfigured');
    assert.equal(resolvePortal('business.fadlos.com', 'admin'), 'unconfigured');
});

test('each portal accepts only its role family, including an existing browser session', () => {
    for (const role of ['admin', 'super_admin', 'store_owner', 'employee', 'customer', 'delivery', undefined]) {
        assert.equal(portalAllowsRole('admin', role), ['admin', 'super_admin'].includes(role));
        assert.equal(portalAllowsRole('business', role), ['store_owner', 'employee'].includes(role));
        assert.equal(portalAllowsRole('unconfigured', role), false);
    }
});

test('login and recovery use role-scoped backend endpoints with no invalid-mode fallback', () => {
    for (const portal of ['admin', 'business']) {
        assert.equal(portalAuthPath(portal, 'login'), `/auth/login/${portal}`);
        assert.equal(portalAuthPath(portal, 'forgot-password'), `/auth/forgot-password/${portal}`);
    }
    assert.equal(portalAuthPath('legacy', 'login'), '/auth/login');
    assert.throws(() => portalAuthPath('unconfigured', 'login'));
});

test('store registration is unavailable in the administrator portal', () => {
    assert.equal(portalAllowsRegistration('admin'), false);
    assert.equal(portalAllowsRegistration('unconfigured'), false);
    assert.equal(portalAllowsRegistration('business'), true);
    assert.equal(portalAllowsRegistration('legacy'), true);
});
