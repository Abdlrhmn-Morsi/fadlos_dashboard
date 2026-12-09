import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as jsxRuntime from 'react/jsx-runtime';

const output = ts.transpileModule(readFileSync(new URL('./LoadingSkeleton.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
}).outputText;
const exports = {};
vm.runInNewContext(output, { exports, require: id => {
    if (id === 'react/jsx-runtime') return jsxRuntime;
    if (id === 'react-i18next') return { useTranslation: () => ({ t: () => 'جارٍ التحميل' }) };
    throw new Error(`Unexpected import ${id}`);
} });

test('content loading announces one localized status and hides decorative placeholders', () => {
    const html = renderToStaticMarkup(React.createElement(exports.default));
    assert.equal((html.match(/role="status"/g) || []).length, 1);
    assert.match(html, /aria-label="جارٍ التحميل" aria-busy="true"/);
    assert.match(html, /class="skeleton-content" aria-hidden="true"/);
    assert(!html.includes('<button'));
});

test('inline fetching placeholders remain valid phrasing content with a descriptive label', () => {
    const html = renderToStaticMarkup(React.createElement(exports.default, { variant: 'inline', label: 'Loading places' }));
    assert(html.startsWith('<span'));
    assert(!html.includes('<div'));
    assert.match(html, /aria-label="Loading places"/);
});

test('table loading occupies a valid spanning data cell rather than nesting divs inside tbody', () => {
    const html = renderToStaticMarkup(React.createElement('table', null, React.createElement('tbody', null,
        React.createElement(exports.LoadingTableRows, { columns: 7, rows: 3 }))));
    assert.match(html, /<tbody><tr><td colSpan="7"/i);
    assert.equal((html.match(/role="status"/g) || []).length, 1);
    assert.equal((html.match(/class="skeleton-row"/g) || []).length, 3);
});
