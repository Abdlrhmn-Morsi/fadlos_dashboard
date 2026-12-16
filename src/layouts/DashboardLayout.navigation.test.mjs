import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function load(file, dependencies = {}, globals = {}) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } });
    const exports = {};
    vm.runInNewContext(outputText, { exports, require: (id) => dependencies[id] ?? { default: id }, ...globals });
    return exports;
}
const { UserRole } = load('../types/user-role.ts');
const { Permissions } = load('../types/permissions.ts');
const { AdminPermissions } = load('../types/admin-permissions.ts');
const { PlanFeature } = load('../types/plan-feature.ts');

/** Render the actual layout permission branches without browser effects or HTTP. */
function linksFor(role, grants, pathname = '/', activeOnly = false, features = []) {
    const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
    const layout = load('./DashboardLayout.tsx', {
        react: {
            default: { createElement }, useEffect: () => {}, useRef: (current) => ({ current }),
            useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
        },
        'react-router-dom': { useLocation: () => ({ pathname }), useNavigate: () => () => {}, Link: 'Link', Outlet: 'Outlet' },
        'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
        'lucide-react': new Proxy({}, { get: (_target, property) => String(property) }),
        clsx: { default: (...values) => values.filter(Boolean).join(' ') },
        '../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../contexts/AuthContext': { useAuth: () => ({
            user: { role, name: 'Test staff' }, logout: () => {},
            hasPermission: (permission) => role === UserRole.STORE_OWNER || grants.includes(permission),
            hasAdminPermission: () => false,
        }) },
        '../hooks/useSubscription': { useSubscription: () => ({ hasFeature: feature => features.includes(feature), usage: null }) },
        '../types/user-role': { UserRole }, '../types/permissions': { Permissions },
        '../types/admin-permissions': { AdminPermissions }, '../types/plan-feature': { PlanFeature },
    }, { window: { matchMedia: () => ({ matches: false }) } });
    function flatten(element) {
        if (Array.isArray(element)) return element.flatMap(flatten);
        if (!element || typeof element !== 'object') return [];
        return [element, ...flatten(element.props?.children ?? [])];
    }
    const elements = flatten(layout.default());
    if (activeOnly) {
        return new Set(elements
            .filter(element => typeof element.type === 'function' && element.type.name === 'SidebarItem')
            .filter(element => element.type(element.props).props['aria-current'] === 'page')
            .map(element => element.props.to));
    }
    return new Set(elements.map((element) => element.props?.to).filter(Boolean));
}

test('read-only staff retain product/category navigation without an unauthorized Addons link', () => {
    const links = linksFor(UserRole.EMPLOYEE, [Permissions.STORE_VIEW, Permissions.ORDERS_VIEW]);
    assert.equal(links.has('/products'), true);
    assert.equal(links.has('/categories'), true);
    assert.equal(links.has('/addons'), false);
});

test('an addon create grant alone does not expose a list route requiring addon view', () => {
    assert.equal(linksFor(UserRole.EMPLOYEE, [Permissions.ADDONS_CREATE]).has('/addons'), false);
});

test('addon viewers and store owners retain the Addons navigation link', () => {
    assert.equal(linksFor(UserRole.EMPLOYEE, [Permissions.ADDONS_VIEW]).has('/addons'), true);
    assert.equal(linksFor(UserRole.STORE_OWNER, []).has('/addons'), true);
});


test('settings-only staff retain branches without a delivery area link', () => {
    const links = linksFor(UserRole.EMPLOYEE, [Permissions.SETTINGS_VIEW]);
    assert.equal(links.has('/branches'), true);
    assert.equal(links.has('/delivery-areas'), false);
});

test('delivery-area readers see their link without acquiring branches or general settings access', () => {
    const links = linksFor(UserRole.EMPLOYEE, [Permissions.DELIVERY_AREAS_VIEW]);
    assert.equal(links.has('/delivery-areas'), true);
    assert.equal(links.has('/branches'), false);
});


test('Orders stays active on its list and detail routes', () => {
    for (const path of ['/orders', '/orders/order-123']) {
        assert.equal(linksFor(UserRole.STORE_OWNER, [], path, true).has('/orders'), true, path);
    }
});

test('batch assignment and settlement activate only their own sidebar entries', () => {
    for (const path of ['/orders/batch-assign', '/orders/batch-assign/history', '/orders/settlement', '/orders/settlement/example']) {
        const active = linksFor(UserRole.STORE_OWNER, [], path, true);
        assert.equal(active.has('/orders'), false, path);
        assert.equal(active.has(path.startsWith('/orders/batch-assign') ? '/orders/batch-assign' : '/orders/settlement'), true, path);
    }
    assert.equal(linksFor(UserRole.STORE_OWNER, [], '/orders-archive', true).has('/orders'), false);
});

test('Clients remains active on a customer detail route without activating Followers', () => {
    for (const path of ['/clients', '/clients/customer-123']) {
        const active = linksFor(UserRole.STORE_OWNER, [], path, true, [PlanFeature.STORE_CLIENTS_MANAGEMENT, PlanFeature.STORE_FOLLOWERS_MANAGEMENT]);
        assert.equal(active.has('/clients'), true, path);
        assert.equal(active.has('/followers'), false, path);
    }
});

test('dispatch and manual recovery require assignment permission and keep Orders separate', () => {
    for (const permission of [Permissions.ORDERS_VIEW, Permissions.ORDERS_UPDATE]) {
        const links = linksFor(UserRole.EMPLOYEE, [permission]);
        assert.equal(links.has('/orders/dispatch'), false);
        assert.equal(links.has('/orders/batch-assign'), false);
    }
    const links = linksFor(UserRole.EMPLOYEE, [Permissions.ORDERS_ASSIGN_DRIVER]);
    assert.equal(links.has('/orders/dispatch'), true);
    assert.equal(links.has('/orders/batch-assign'), true);
    const active = linksFor(UserRole.STORE_OWNER, [], '/orders/dispatch', true);
    assert.equal(active.has('/orders/dispatch'), true);
    assert.equal(active.has('/orders'), false);
});
