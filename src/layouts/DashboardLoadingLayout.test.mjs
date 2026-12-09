import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as jsx from 'react/jsx-runtime';

function load(source, dependencies) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
        { exports, require: id => { if (id === 'react/jsx-runtime') return jsx; if (id in dependencies) return dependencies[id]; if (id.endsWith('.css')) return {}; throw new Error(id); } });
    return exports;
}

test('session verification preserves dashboard chrome without mounting protected routes', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    const source = ts.createSourceFile('App.tsx', app, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const route = source.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(source) === 'ProtectedRoute'));
    let auth = { isLoading: true, isAuthenticated: false, user: null };
    const { ProtectedRoute } = load(`const useAuth = () => auth(); const portalAllowsRole = (_, role) => role === 'super_admin'; const getPortal = () => 'admin'; const Navigate = 'Navigate'; const Outlet = 'Outlet'; const DashboardLoadingLayout = 'DashboardLoadingLayout'; const BrandLogo = 'BrandLogo'; const LoadingSkeleton = 'LoadingSkeleton'; ${route.getText(source)}; export { ProtectedRoute };`.replace('auth()', 'require("auth")()'), { auth: () => auth });
    assert.equal(ProtectedRoute().type, 'DashboardLoadingLayout');
    auth = { isLoading: false, isAuthenticated: false, user: null };
    assert.equal(ProtectedRoute().type, 'Navigate');
    auth = { isLoading: false, isAuthenticated: true, user: { role: 'store_owner' } };
    assert.equal(ProtectedRoute().type, 'Navigate');
    auth = { isLoading: false, isAuthenticated: true, user: { role: 'super_admin' } };
    assert.equal(ProtectedRoute().type, 'Outlet');
});

for (const isRTL of [false, true]) test(`refresh shell retains sidebar, header and one loading announcement (${isRTL ? 'RTL' : 'LTR'})`, () => {
    const deps = {
        '../contexts/LanguageContext': { useLanguage: () => ({ isRTL }) },
        '../components/common/BrandLogo': { default: () => React.createElement('span', null, 'Fadlos') },
        '../components/common/LoadingSkeleton': { default: () => React.createElement('div', { role: 'status' }, 'Loading') },
    };
    const shell = load(readFileSync(new URL('./DashboardLoadingLayout.tsx', import.meta.url), 'utf8'), deps);
    const html = renderToStaticMarkup(React.createElement(shell.default));
    assert.match(html, /dashboard-sidebar/);
    assert.match(html, /dashboard-topbar/);
    assert.match(html, /<main/);
    assert.match(html, new RegExp(`dir="${isRTL ? 'rtl' : 'ltr'}"`));
    assert.equal((html.match(/role="status"/g) || []).length, 1);
    assert.doesNotMatch(html, /<(a|button|input|select)\b/);
});
