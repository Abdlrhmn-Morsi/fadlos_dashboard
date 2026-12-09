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

for (const language of ['ar', 'en']) test(`code-funded billing uses localized labels without exposing internal code IDs (${language})`, () => {
    const resources = {};
    for (const ns of ['subscriptions', 'dashboard', 'common']) resources[ns] = JSON.parse(readFileSync(new URL(`../../../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    const i18n = i18next.createInstance();
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'dashboard', initImmediate: false });
    let state = 0;
    const codeId = '699145d3-f1d7-4720-b405-ba6430bf02b4';
    const row = { id: 'billing-id', amount: 0, paddleTransactionId: `code:${codeId}:store-id`, createdAt: '2026-12-07T10:00:00Z', billingCycle: '6_months', plan: 'premium', status: 'completed', store: { name: 'Store', nameAr: 'المتجر' } };
    const fakeReact = { ...React, useEffect() {}, useCallback: fn => fn, useRef: current => ({ current }), useState: initial => [state++ === 0 ? false : state === 2 ? [row] : initial, () => {}] };
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./AdminBillingTransactions.tsx', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText, { exports, require: id => {
        if (id === 'react') return { ...fakeReact, default: fakeReact };
        if (id === 'clsx') return { default: require(id) };
        if (['react/jsx-runtime', 'lucide-react'].includes(id)) return require(id);
        if (id === 'react-i18next') return { useTranslation: () => ({ t: i18n.t.bind(i18n) }) };
        if (id.endsWith('/ThemeContext')) return { useTheme: () => ({ isDark: false }) };
        if (id.endsWith('/LanguageContext')) return { useLanguage: () => ({ isRTL: language === 'ar' }) };
        if (id.endsWith('/WorkspaceTableScroll')) return { default: ({ children }) => React.createElement('div', null, children) };
        return { default: () => null };
    } });
    const html = renderToStaticMarkup(React.createElement(exports.default, {}));
    assert.doesNotMatch(html, /billingHistory\.(amountFree|promoCode)/);
    assert.match(html, language === 'ar' ? /مجاني/ : /FREE/);
    assert.match(html, language === 'ar' ? /تم التفعيل بكود اشتراك/ : /Activated with a subscription code/);
    assert(!html.includes(codeId));
});
