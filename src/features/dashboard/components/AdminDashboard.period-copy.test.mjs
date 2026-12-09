import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
const require = createRequire(import.meta.url);

for (const language of ['en', 'ar']) test(`new-store summary describes the existing rolling30-day metric (${language})`, () => {
    const resources = {};
    for (const ns of ['dashboard', 'common']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    const i18n = i18next.createInstance();
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'dashboard', initImmediate: false });
    const exports = {};
    const Empty = () => null;
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./AdminDashboard.tsx', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
        exports,
        require(id) {
            if (['react/jsx-runtime', 'lucide-react'].includes(id)) return require(id);
            if (id === 'react-i18next') return { useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }) };
            if (id === 'react-router-dom') return { Link: ({ children }) => React.createElement('a', null, children) };
            if (id.endsWith('/LanguageContext')) return { useLanguage: () => ({ isRTL: language === 'ar' }) };
            if (id.endsWith('/AuthContext')) return { useAuth: () => ({ user: { role: 'super_admin' }, hasAdminPermission: () => true }) };
            if (id.endsWith('/admin-permissions')) return { AdminPermissions: {} };
            if (id.endsWith('/user-role')) return { UserRole: { SUPER_ADMIN: 'super_admin' } };
            if (id === './DashboardUI') return { DashboardHeading: Empty, PanelHeading: Empty, Metric: ({ title, detail }) => React.createElement('article', null, title, ' ', detail) };
            return { default: Empty };
        },
    });
    const html = renderToStaticMarkup(React.createElement(exports.default, { stats: { newStoresCount: 3, platformGrowth: 10 } }));
    assert(html.includes(language === 'ar' ? '3 متاجر جديدة خلال آخر 30 يومًا' : '3 new stores in the last 30 days'), 'store-count period must match the rolling30-day backend contract');
});
