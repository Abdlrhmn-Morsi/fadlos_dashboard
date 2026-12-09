import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const compile = (path) => ts.transpileModule(
    readFileSync(new URL(path, import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } },
).outputText;
const roleModule = {};
vm.runInNewContext(compile('../../../types/user-role.ts'), { exports: roleModule });
const storeStatusModule = {};
vm.runInNewContext(compile('../../stores/store-status.ts'), { exports: storeStatusModule });
const detailLinksModule = {};
vm.runInNewContext(compile('../../../utils/detail-links.ts'), { exports: detailLinksModule });
const empty = () => null;
const dashboard = {};
vm.runInNewContext(compile('./StoreDashboard.tsx'), {
    exports: dashboard,
    require: (name) => {
        if (name === 'react/jsx-runtime' || name === 'lucide-react') return require(name);
        if (name === 'react-router-dom') return { Link: ({ to, children, ...props }) => React.createElement('a', { href: to, ...props }, children) };
        if (name === 'react-i18next') return { useTranslation: () => ({ t: (key) => key, i18n: { language: 'en' } }) };
        if (name.endsWith('/LanguageContext')) return { useLanguage: () => ({ isRTL: false }) };
        if (name.endsWith('/detail-links')) return detailLinksModule;
        if (name.endsWith('/user-role')) return roleModule;
        if (name.endsWith('/store-status')) return storeStatusModule;
        if (name === './DashboardUI') return { DashboardHeading: empty, Metric: empty, PanelHeading: empty };
        if (name.endsWith('/CountdownTimer') || name === './HospitalityBanner' || name === './RevenueChart') return { default: empty };
        throw new Error(`Unexpected dashboard dependency: ${name}`);
    },
});

function renderSummary(statusCounts) {
    const html = renderToStaticMarkup(React.createElement(dashboard.default, {
        stats: { totalRevenue: 0, totalOrders: 20, totalProducts: 1, totalCategories: 1, avgOrderValue: 0, statusCounts },
        user: { role: roleModule.UserRole.STORE_OWNER, name: 'QA Owner' },
        storeDetails: { status: 'ACTIVE', isVerified: true, logo: 'store.png' },
        subscription: null,
        hasPermission: (permission) => permission === 'orders.view',
    }));
    const summary = html.match(/<section class="dashboard-panel dashboard-orders">([\s\S]*?)<\/section>/);
    assert.ok(summary, 'The actual dashboard should render its order summary');
    return summary[1];
}

function count(summary, label) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = summary.match(new RegExp(`${escaped}<\\/span><strong>([^<]+)<\\/strong>`));
    assert.ok(match, `Missing visible status count for ${label}`);
    return Number(match[1].replaceAll(',', ''));
}

test('the store summary renders lowercase API status counts in every group', () => {
    const html = renderSummary({ pending: 1, confirmed: 2, preparing: 3, ready: 4, driver_assigned: 5, out_for_delivery: 6, delivered: 7, cancelled: 8, returned: 9 });
    assert.equal(count(html, 'status.pending'), 1);
    assert.equal(count(html, 'workspace.inProgress'), 14);
    assert.equal(count(html, 'status.out_for_delivery'), 6);
    assert.equal(count(html, 'status.delivered'), 7);
    assert.equal(count(html, 'status.cancelled'), 8);
    assert.equal(count(html, 'status.returned'), 9);
    assert.ok(!html.includes('workspace.noOrdersIntro'));
});

test('settled delivered aliases do not count the same delivered order twice', () => {
    const html = renderSummary({ DELIVERED: 2, DELIVERED_CONFIRMED: 1 });
    assert.equal(count(html, 'status.delivered'), 2);
});

test('legacy uppercase and canonical lowercase status data render consistently', () => {
    const html = renderSummary({ PENDING: 1, preparing: 2, OUT_FOR_DELIVERY: 3, delivered: 4, DELIVERED_CONFIRMED: 2 });
    assert.equal(count(html, 'status.pending'), 1);
    assert.equal(count(html, 'workspace.inProgress'), 2);
    assert.equal(count(html, 'status.out_for_delivery'), 3);
    assert.equal(count(html, 'status.delivered'), 4);
});
