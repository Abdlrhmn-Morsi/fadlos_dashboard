import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function transpiled(file, dependencies = {}) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
    });
    const exports = {};
    vm.runInNewContext(outputText, {
        exports,
        require(id) {
            if (!(id in dependencies)) throw new Error(`Unexpected isolated permission-test dependency: ${id}`);
            return dependencies[id];
        },
    });
    return exports;
}
const { UserRole } = transpiled('../types/user-role.ts');
const { Permissions } = transpiled('../types/permissions.ts');

/** Execute the actual AuthProvider permission closures; React lifecycle and HTTP stay isolated. */
function authFor(user, googleRegistration = { clearGoogleRegistration() {} }) {
    let stateIndex = 0;
    const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
    const forbiddenRequest = () => { throw new Error('Permission checks must not send HTTP requests'); };
    const context = transpiled('./AuthContext.tsx', {
        react: {
            default: { createElement },
            createContext: () => ({ Provider: 'AuthProvider' }),
            useContext: () => { throw new Error('This test reads the real provider value directly'); },
            useState: (initial) => [stateIndex++ === 0 ? user : initial, () => {}],
            useCallback: (callback) => callback,
            useEffect: () => {},
        },
        '../features/auth/google-registration': googleRegistration,
        '../features/notification/push/dashboard-push': { stopDashboardPush: async () => {} },
        '../services/api': { default: { get: forbiddenRequest, post: forbiddenRequest } },
        '../types/user-role': { UserRole },
        '../types/permissions': { Permissions },
        './CacheContext': { useCache: () => ({ clearAllCache: () => {} }) },
        '../portal': { getPortal: () => 'legacy', portalAllowsRole: () => true },
    });
    return context.AuthProvider({ children: null }).props.value;
}
const employee = (permissions = []) => ({
    id: 'validated-employee', username: 'fixture_staff', email: 'staff@fixture.invalid',
    role: UserRole.EMPLOYEE, isActive: true, isEmailVerified: true,
    store: { id: 'current-store' },
    employeeRole: { id: 'active-current-store-role', name: 'Operations', permissions },
});

for (const permission of [Permissions.PRODUCTS_VIEW, Permissions.CATEGORIES_VIEW]) {
    test(`a validated employee role without explicit view grants can use ${permission}`, () => {
        const auth = authFor(employee());
        assert.equal(auth.isAuthenticated, true);
        assert.equal(auth.hasPermission(permission), true);
    });
}

test('default catalog reads do not grant catalog writes or unrelated staff authority', () => {
    const auth = authFor(employee());
    for (const permission of [
        Permissions.PRODUCTS_CREATE, Permissions.PRODUCTS_UPDATE, Permissions.PRODUCTS_DELETE,
        Permissions.CATEGORIES_CREATE, Permissions.CATEGORIES_UPDATE, Permissions.CATEGORIES_DELETE,
        Permissions.VARIANTS_CREATE, Permissions.ADDONS_VIEW, Permissions.ORDERS_UPDATE,
        Permissions.ROLES_MANAGE, Permissions.CASH_SETTLEMENT_MANAGE,
    ]) assert.equal(auth.hasPermission(permission), false, permission);
});

test('explicit role grants and the existing product-management variant read fallback remain effective', () => {
    const auth = authFor(employee([Permissions.PRODUCTS_UPDATE, Permissions.ORDERS_VIEW]));
    assert.equal(auth.hasPermission(Permissions.PRODUCTS_UPDATE), true);
    assert.equal(auth.hasPermission(Permissions.ORDERS_VIEW), true);
    assert.equal(auth.hasPermission(Permissions.VARIANTS_VIEW), true);
    assert.equal(auth.hasPermission(Permissions.VARIANTS_UPDATE), false);
    assert.equal(auth.hasPermission(Permissions.CATEGORIES_UPDATE), false);
    assert.equal(auth.hasPermission(Permissions.CASH_SETTLEMENT_MANAGE), false);
});

test('anonymous, customer, delivery and platform-admin identities gain no employee default reads', () => {
    for (const user of [null, ...[UserRole.CUSTOMER, UserRole.DELIVERY, UserRole.ADMIN].map((role) => ({ id: 'other-role', role }))]) {
        const auth = authFor(user);
        assert.equal(auth.hasPermission(Permissions.PRODUCTS_VIEW), false);
        assert.equal(auth.hasPermission(Permissions.CATEGORIES_VIEW), false);
    }
});

test('store owners and super admins retain their existing scoped permission behavior', () => {
    for (const role of [UserRole.STORE_OWNER, UserRole.SUPER_ADMIN]) {
        const auth = authFor({ id: 'privileged-fixture', role });
        assert.equal(auth.hasPermission(Permissions.PRODUCTS_VIEW), true);
        assert.equal(auth.hasPermission(Permissions.CATEGORIES_VIEW), true);
        assert.equal(auth.hasPermission(Permissions.CASH_SETTLEMENT_MANAGE), true);
    }
});


test('sign-out clears pending Google registration credentials even if logout fails', async () => {
    const registration = transpiled('../features/auth/google-registration.ts');
    registration.rememberGoogleRegistration({registrationToken:'dummy-ticket',googleProfile:{name:'QA Owner',email:'owner@example.test'}});
    const auth = authFor(employee(), registration);
    await auth.logout();
    assert.equal(registration.pendingGoogleRegistration(), undefined);
});
