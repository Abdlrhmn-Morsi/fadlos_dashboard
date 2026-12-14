import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('./UsersList.tsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } });
const targetUser = { id: 'target-user', name: 'Target', username: 'target', email: 'target@example.test', role: 'customer', isActive: true, createdAt: '2026-12-01' };

function renderUsers(role, pendingConfirmation = false) {
    let stateIndex = 0;
    const requests = [];
    const updates = [];
    const useState = (initial) => {
        const index = stateIndex++;
        const seeded = pendingConfirmation && index === 2 ? true : pendingConfirmation && index === 3 ? targetUser : initial;
        return [seeded, (value) => updates.push({ index, value })];
    };
    const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
    const states = {
        users: [targetUser], loading: false,
        filters: { search: '', role: '', status: '' }, pagination: { page: 1, limit: 10, total: 20, totalPages: 2 },
    };
    const dependencies = {
        react: { default: { createElement, useState }, useEffect: () => {} },
        recoil: { useRecoilState: (key) => [states[key], (value) => updates.push({ key, value })] },
        'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
        'lucide-react': new Proxy({}, { get: (_target, property) => String(property) }),
        clsx: { default: (...values) => values.filter(Boolean).join(' ') },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../contexts/AuthContext': { useAuth: () => ({ user: { role, adminPermissions: ['admin.users.view', 'admin.users.manage'] } }) },
        '../../../types/user-role': { UserRole: { SUPER_ADMIN: 'super_admin', ADMIN: 'admin', STORE_OWNER: 'store_owner', EMPLOYEE: 'employee', CUSTOMER: 'customer', DELIVERY: 'delivery' } },
        '../store/users.store': { usersState: 'users', usersLoadingState: 'loading', usersFiltersState: 'filters', usersPaginationState: 'pagination' },
        '../api/users.api': { getUsers: async () => { throw new Error('Effects must be isolated'); }, toggleUserStatus: async (...args) => requests.push(args) },
        '../../../utils/toast': { toast: { success: () => {}, error: () => {} } },
        '../../../components/common/Pagination': { Pagination: 'Pagination' },
    };
    const exports = {};
    vm.runInNewContext(outputText, { exports, console, require: (id) => dependencies[id] ?? { default: id } });
    function flatten(element) {
        if (Array.isArray(element)) return element.flatMap(flatten);
        if (!element || typeof element !== 'object') return [];
        return [element, ...flatten(element.props?.children ?? [])];
    }
    return { elements: flatten(exports.default()), requests, updates };
}
const statusButton = (elements) => elements.find((element) => element.type === 'button' && element.props.className?.includes('group/status'));
const confirmation = (elements) => elements.find((element) => element.type === '../../../components/ui/ConfirmationModal');

test('delegated admin readers have passive status text while retaining search filters and pagination', () => {
    const { elements } = renderUsers('admin');
    assert.equal(statusButton(elements), undefined);
    assert.equal(elements.some((element) => element.type === 'input' && element.props.type === 'search'), true);
    assert.equal(elements.filter((element) => element.type === 'select').length, 2);
    assert.equal(elements.some((element) => element.type === 'Pagination' && typeof element.props.onPageChange === 'function'), true);
});

test('a stale confirmation cannot invoke user writes for delegated admins even with users.manage', async () => {
    const { elements, requests } = renderUsers('admin', true);
    assert.equal(confirmation(elements).props.isOpen, false);
    await confirmation(elements).props.onConfirm();
    assert.equal(requests.length, 0);
});

test('superadmins retain the status control and mutation', async () => {
    const { elements, requests } = renderUsers('super_admin', true);
    assert.equal(typeof statusButton(elements).props.onClick, 'function');
    assert.equal(confirmation(elements).props.isOpen, true);
    await confirmation(elements).props.onConfirm();
    assert.equal(requests.length, 1);
    assert.deepEqual(Array.from(requests[0]), ['target-user', false]);
});
