import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { elements } from '../test-utils/component-harness.mjs';

const require = createRequire(import.meta.url);
const src = new URL('../', import.meta.url);
const digits = /[٠-٩۰-۹]/;
function files(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
        return entry.isDirectory() ? files(url) : [url];
    });
}
function compile(url) {
    return ts.transpileModule(readFileSync(url, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
}

test('all dashboard date and number formatters explicitly use Latin digits', () => {
    const missing = [];
    for (const url of files(src).filter(url => /\.tsx?$/.test(url.pathname))) {
        const text = readFileSync(url, 'utf8');
        if (!/\b(NumberFormat|DateTimeFormat|toLocaleString|toLocaleDateString|toLocaleTimeString)\b/.test(text)) continue;
        const source = ts.createSourceFile(url.pathname, text, ts.ScriptTarget.Latest, true);
        function visit(node) {
            if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
                const name = node.expression.getText(source);
                if (/^Intl\.(DateTimeFormat|NumberFormat)$/.test(name) || /\.(toLocaleString|toLocaleDateString|toLocaleTimeString)$/.test(name)) {
                    const options = node.arguments?.[1];
                    const latin = options && ts.isObjectLiteralExpression(options) && options.properties.some(property =>
                        ts.isPropertyAssignment(property) && property.name.getText(source) === 'numberingSystem' && property.initializer.getText(source).replace(/['"]/g, '') === 'latn');
                    if (!latin) missing.push(`${url.pathname.split('/src/')[1]}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`);
                }
            }
            ts.forEachChild(node, visit);
        }
        visit(source);
    }
    assert.deepEqual(missing, []);
});

test('Arabic interface translations contain only English digits', () => {
    for (const url of files(new URL('locales/ar/', src)).filter(url => url.pathname.endsWith('.json'))) {
        assert.ok(!digits.test(readFileSync(url, 'utf8')), url.pathname);
    }
});

test('Arabic clocks and calendar labels retain Arabic wording with English digits', () => {
    for (const [file, name, value, options] of [
        ['time-format.ts', 'formatClock', '2026-12-10T13:30:00Z', { timeZone: 'Africa/Cairo', numberingSystem: 'arab' }],
        ['time-format.ts', 'formatHourBucket', 15],
        ['calendar-labels.ts', 'formatCalendarDate', '2026-12-10'],
    ]) {
        const exports = {};
        vm.runInNewContext(compile(new URL(file, import.meta.url)), { exports });
        const result = exports[name](value, 'ar-EG', options);
        assert.match(result, /[0-9]/);
        assert.ok(!digits.test(result));
        assert.match(result, /[ء-ي]/, 'Arabic month/period words remain Arabic');
    }
});

test('Arabic revenue totals, chart ticks and tooltips use English digits', () => {
    const exports = {};
    vm.runInNewContext(compile(new URL('features/dashboard/components/RevenueChart.tsx', src)), {
        exports,
        require(id) {
            if (id === 'react') return { useState: () => [30, () => {}], useId: () => 'qa' };
            if (id === 'react-i18next') return { useTranslation: () => ({ t: key => key, i18n: { language: 'ar' } }) };
            if (id.endsWith('/LanguageContext')) return { useLanguage: () => ({ isRTL: true }) };
            if (id.endsWith('/ThemeContext')) return { useTheme: () => ({ isDark: false }) };
            if (id === './DashboardUI') return { PanelHeading: () => null };
            return require(id);
        },
    });
    const view = elements(exports.default({ data: [{ label: 'latest', revenue: 123456.75 }] }));
    const total = view.find(x => x.props?.className === 'dashboard-chart-total').props.children[0];
    const xAxis = view.find(x => x.props?.dataKey === 'label');
    const yAxis = view.find(x => x.props?.tickFormatter && x.props?.width === 48);
    const tooltip = view.find(x => x.props?.formatter && x.props?.contentStyle);
    for (const value of [total, xAxis.props.tickFormatter('2026-12-10'), yAxis.props.tickFormatter(12000), tooltip.props.formatter(1234)[0]]) {
        assert.match(value, /[0-9]/);
        assert.ok(!digits.test(value), value);
    }
});
