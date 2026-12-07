import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compile = file => ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 },
}).outputText;
const utils = {};
vm.runInNewContext(compile('./auth.utils.ts'), { exports: utils, require: () => ({}) });
const output = compile('./VerificationCodeInput.tsx');

function setup() {
    let state, focus = -1;
    const changes = [];
    const refs = { current: Array.from({ length: 6 }, (_, i) => ({ focus: () => { focus = i; }, select() {} })) };
    const React = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const exports = {};
    vm.runInNewContext(output, { exports, React, require: id => ({
        react: { useState: initial => [state ??= typeof initial === 'function' ? initial() : initial, next => { state = next; }], useRef: () => refs },
        'react-i18next': { useTranslation: () => ({ t: (key, options) => `${key}:${options?.position ?? ''}` }) },
        './auth.utils': utils,
    })[id] });
    const flatten = node => !node || typeof node !== 'object' ? [] : [node, ...node.props.children.flat(Infinity).flatMap(flatten)];
    const inputs = () => flatten(exports.default({ onChange: value => changes.push(value) })).filter(node => node.type === 'input');
    return { inputs, changes, focus: () => focus };
}

test('six individually named numeric fields keep a left-to-right code order', () => {
    const { inputs } = setup();
    assert.equal(inputs().length, 6);
    assert.equal(new Set(inputs().map(input => input.props['aria-label'])).size, 6);
    assert(inputs().every(input => input.props.inputMode === 'numeric'));
    assert.equal(inputs()[0].props.autoComplete, 'one-time-code');
});

test('typing advances focus and replacing a selected digit keeps the other digits', () => {
    const s = setup();
    for (let i = 0; i < 6; i++) s.inputs()[i].props.onChange({ target: { value: String(i + 1) } });
    assert.equal(s.changes.at(-1), '123456');
    assert.equal(s.focus(), 5);
    s.inputs()[2].props.onChange({ target: { value: '9' } });
    assert.equal(s.changes.at(-1), '129456');
});

test('pasting a complete Arabic code from any box replaces the full code', () => {
    const s = setup();
    let prevented = false;
    s.inputs()[3].props.onPaste({ preventDefault: () => { prevented = true; }, clipboardData: { getData: () => '١٢٣ ٤٥٦' } });
    assert(prevented);
    assert.equal(s.changes.at(-1), '123456');
    assert.equal(s.focus(), 5);
});

test('autofill distributes digits, ignores letters and caps the code at six', () => {
    const s = setup();
    s.inputs()[0].props.onChange({ target: { value: 'a۱۲۳۴۵۶۷' } });
    assert.equal(s.changes.at(-1), '123456');
    assert(s.inputs().every(input => input.props.value.length === 1));
});

test('Backspace clears a digit, then moves back from an empty box; arrows stay bounded', () => {
    const s = setup();
    s.inputs()[0].props.onChange({ target: { value: '12' } });
    const key = (index, value) => s.inputs()[index].props.onKeyDown({ key: value, preventDefault() {} });
    key(1, 'Backspace');
    assert.equal(s.changes.at(-1), '1');
    key(1, 'Backspace');
    assert.equal(s.changes.at(-1), '');
    assert.equal(s.focus(), 0);
    key(0, 'ArrowLeft');
    assert.equal(s.focus(), 0);
    key(5, 'ArrowRight');
    assert.equal(s.focus(), 5);
});
