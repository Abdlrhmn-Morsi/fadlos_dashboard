import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const roles = {
    DELIVERY: 'delivery', STORE_OWNER: 'store_owner', EMPLOYEE: 'employee',
    ADMIN: 'admin', SUPER_ADMIN: 'super_admin', CUSTOMER: 'customer',
};

const adminEnumSource = readFileSync(new URL('./types/admin-permissions.ts', import.meta.url), 'utf8');
const adminEnumExports = {};
vm.runInNewContext(ts.transpileModule(adminEnumSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: adminEnumExports });
const { AdminPermissions } = adminEnumExports;
const adminHomeSource = readFileSync(new URL('./admin-home.ts', import.meta.url), 'utf8');
const adminHomeExports = {};
vm.runInNewContext(ts.transpileModule(adminHomeSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports: adminHomeExports, require: () => ({ AdminPermissions }),
});

const permissionEnumSource = readFileSync(new URL('./types/permissions.ts', import.meta.url), 'utf8');
const permissionEnumExports = {};
vm.runInNewContext(ts.transpileModule(permissionEnumSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: permissionEnumExports });
const { Permissions } = permissionEnumExports;

function routesFor(role, adminPermissions = [], staffPermissions = [], source = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')) {
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
    });
    const exports = {};
    const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
    const dependencies = {
        react: { default: { createElement } },
        'react-router-dom': { Routes: 'Routes', Route: 'Route', Navigate: 'Navigate', Outlet: 'Outlet' },
        './contexts/ThemeContext': { ThemeProvider: 'ThemeProvider', useTheme: () => ({ isDark: false }) },
        './contexts/AuthContext': {
            AuthProvider: 'AuthProvider',
            useAuth: () => ({ user: { role }, hasPermission: (permission) => role === roles.STORE_OWNER || role === roles.SUPER_ADMIN || staffPermissions.includes(permission), hasAdminPermission: (permission) => role === roles.SUPER_ADMIN || adminPermissions.includes(permission) }),
        },
        './contexts/CacheContext': { CacheProvider: 'CacheProvider' },
        './features/notification/context/NotificationContext': { NotificationProvider: 'NotificationProvider' },
        './utils/toast': { Toaster: 'Toaster' },
        './types/user-role': { UserRole: roles },
        './types/permissions': { Permissions },
        './types/admin-permissions': { AdminPermissions },
        './admin-home': adminHomeExports,
        './portal': { getPortal: () => 'legacy', portalAllowsRegistration: () => true, portalAllowsRole: () => true },
    };
    vm.runInNewContext(outputText, { exports, require: (id) => dependencies[id] ?? { default: id } });
    function flatten(element) {
        if (!element || typeof element !== 'object') return [];
        return [element, ...(element.props?.children ?? []).flatMap(flatten)];
    }
    const content = flatten(exports.default()).find((element) => typeof element.type === 'function');
    return flatten(content.type()).filter((element) => element.type === 'Route');
}

test('drivers enter their dashboard from home and can open assigned-order details', () => {
    const routes = routesFor(roles.DELIVERY);
    const home = routes.find((route) => route.props.index).props.element;
    assert.equal(home.type, 'Navigate');
    assert.equal(home.props.to, '/delivery-dashboard');
    assert.equal(routes.find((route) => route.props.path === 'delivery-dashboard').props.element.type,
        './features/delivery/pages/DriverDashboard');
    assert.equal(routes.find((route) => route.props.path === 'orders/:id').props.element.type,
        './features/orders/OrderDetail');
});

test('store users retain the store home and cannot enter the driver-only dashboard', () => {
    const routes = routesFor(roles.STORE_OWNER);
    assert.equal(routes.find((route) => route.props.index).props.element.type, './features/dashboard/Dashboard');
    assert.equal(routes.find((route) => route.props.path === 'delivery-dashboard').props.element.type, 'Navigate');
});


test('a users-only admin lands on Users without mounting the analytics dashboard', () => {
    const routes = routesFor(roles.ADMIN, [AdminPermissions.USERS_VIEW]);
    const home = routes.find((route) => route.props.index).props.element;
    assert.equal(home.type, 'Navigate');
    assert.equal(home.props.to, '/users');
    const usersGate = routes.find((route) => route.props.path === 'users').props.element;
    assert.equal(usersGate.props.permission, AdminPermissions.USERS_VIEW);
    assert.notEqual(usersGate.type(usersGate.props).type, 'Navigate');
    const deniedStoreGate = routes.find((route) => route.props.path === 'stores').props.element;
    assert.equal(deniedStoreGate.type(deniedStoreGate.props).props.to, '/');
});

test('an admin without a readable section reaches profile settings and cannot loop on plan permissions', () => {
    for (const permissions of [[], [AdminPermissions.PLANS_VIEW], [AdminPermissions.USERS_MANAGE]]) {
        const home = routesFor(roles.ADMIN, permissions).find((route) => route.props.index).props.element;
        assert.equal(home.type, 'Navigate');
        assert.equal(home.props.to, '/profile-settings');
    }
});

test('analytics admins, superadmins, and employees retain their existing home dashboard', () => {
    for (const [role, permissions] of [[roles.ADMIN, [AdminPermissions.ANALYTICS_VIEW]], [roles.SUPER_ADMIN, []], [roles.EMPLOYEE, []]]) {
        const home = routesFor(role, permissions).find((route) => route.props.index).props.element;
        assert.equal(home.type, './features/dashboard/Dashboard');
    }
});


test('every restricted admin landing section uses the same permission as its actual route guard', () => {
    for (const [permission, path] of [
        [AdminPermissions.USERS_VIEW, 'users'], [AdminPermissions.STORES_VIEW, 'stores'],
        [AdminPermissions.STORE_VERIFICATION_VIEW, 'stores/verification'],
        [AdminPermissions.DRIVER_VERIFICATION_VIEW, 'drivers/verification'],
        [AdminPermissions.REPORTED_REVIEWS_VIEW, 'reported-reviews'],
        [AdminPermissions.GLOBAL_PRODUCTS_VIEW, 'global-products'],
        [AdminPermissions.GLOBAL_CATEGORIES_VIEW, 'global-categories'],
        [AdminPermissions.GLOBAL_ADDONS_VIEW, 'global-addons'],
        [AdminPermissions.ADMIN_EMPLOYEES_VIEW, 'admin-employees'],
        [AdminPermissions.ADMIN_ROLES_MANAGE, 'admin-roles'],
        [AdminPermissions.CITIES_VIEW, 'cities'], [AdminPermissions.TOWNS_VIEW, 'towns'],
        [AdminPermissions.BUSINESS_TYPES_VIEW, 'business-types'],
        [AdminPermissions.BUSINESS_CATEGORIES_VIEW, 'business-categories'],
    ]) {
        const routes = routesFor(roles.ADMIN, [permission]);
        assert.equal(routes.find((route) => route.props.index).props.element.props.to, `/${path}`);
        const gate = routes.find((route) => route.props.path === path).props.element;
        assert.equal(gate.props.permission, permission);
        assert.notEqual(gate.type(gate.props).type, 'Navigate');
    }
});


test('store-view administration does not grant business writes or team management', () => {
    const routes = routesFor(roles.ADMIN, [AdminPermissions.STORES_VIEW]);
    for (const path of ['products/new', 'products/edit/:id', 'addons/new', 'roles/new', 'employees/new', 'promocodes/new']) {
        const gate = routes.find((route) => route.props.path === path).props.element;
        assert.equal(gate.type(gate.props).type, 'Navigate', path);
    }
});

test('addon detail preserves read-only viewers and authorized editors without granting unrelated staff access', () => {
    for (const permission of [Permissions.ADDONS_VIEW, Permissions.ADDONS_UPDATE]) {
        const route = routesFor(roles.EMPLOYEE, [], [permission]).find(route => route.props.path === 'addons/edit/:id');
        assert.notEqual(route.props.element.type(route.props.element.props).type, 'Navigate');
    }
    const denied = routesFor(roles.EMPLOYEE, [], []).find(route => route.props.path === 'addons/edit/:id');
    assert.equal(denied.props.element.type(denied.props.element.props).type, 'Navigate');
});

test('delivery area route requires its own read permission instead of general settings access', () => {
    const settingsRoutes = routesFor(roles.EMPLOYEE, [], [Permissions.SETTINGS_VIEW]);
    const denied = settingsRoutes.find((route) => route.props.path === 'delivery-areas').props.element;
    assert.equal(denied.type(denied.props).type, 'Navigate');
    const areaRoutes = routesFor(roles.EMPLOYEE, [], [Permissions.DELIVERY_AREAS_VIEW]);
    const allowed = areaRoutes.find((route) => route.props.path === 'delivery-areas').props.element;
    assert.equal(allowed.props.permission, Permissions.DELIVERY_AREAS_VIEW);
    assert.notEqual(allowed.type(allowed.props).type, 'Navigate');
});

test('assignment-only dispatchers can open assignment without gaining order updates or settlement', () => {
    const routes = routesFor(roles.EMPLOYEE, [], [Permissions.ORDERS_VIEW, Permissions.ORDERS_ASSIGN_DRIVER]);
    const assignment = routes.find(route => route.props.path === 'orders/batch-assign').props.element;
    assert.notEqual(assignment.type(assignment.props).type, 'Navigate');
    const settlement = routes.find(route => route.props.path === 'orders/settlement').props.element;
    assert.equal(settlement.type(settlement.props).type, 'Navigate');
});

test('view-only and status-update-only staff cannot open driver assignment', () => {
    for (const permissions of [[Permissions.ORDERS_VIEW], [Permissions.ORDERS_UPDATE]]) {
        const assignment = routesFor(roles.EMPLOYEE, [], permissions)
            .find(route => route.props.path === 'orders/batch-assign').props.element;
        assert.equal(assignment.type(assignment.props).type, 'Navigate');
    }
});

test('legacy driver create/edit URLs redirect for owners and staff even with old grants', () => {
    for (const role of [roles.STORE_OWNER, roles.EMPLOYEE, roles.SUPER_ADMIN]) {
        const routes = routesFor(role, [], [Permissions.DELIVERY_DRIVERS_CREATE, Permissions.DELIVERY_DRIVERS_UPDATE]);
        for (const path of ['delivery-drivers/new', 'delivery-drivers/edit/:id']) {
            const element = routes.find(route => route.props.path === path).props.element;
            assert.equal(element.type, 'Navigate');
            assert.equal(element.props.to, '/delivery-drivers');
            assert.equal(element.props.replace, true);
        }
    }
});

test('retired driver account-review routes no longer mount approval forms', () => {
    const routes = routesFor(roles.SUPER_ADMIN);
    for (const [path, to] of [['drivers/closure', '/'], ['delivery-drivers/closure', '/delivery-drivers']]) {
        const element = routes.find(route => route.props.path === path).props.element;
        assert.equal(element.type, 'Navigate');
        assert.equal(element.props.to, to);
    }
});
