import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const output = ts.transpileModule(readFileSync(new URL('./BusinessTypePicker.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 },
}).outputText;
function render(props = {}, language = 'en') {
    const react = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const exports = {};
    vm.runInNewContext(output, { exports, require: id => {
        if (id === 'react') return { ...react, default: react };
        if (id === 'react-i18next') return { useTranslation: () => ({ t: key => key, i18n: { language } }) };
        return new Proxy({}, { get: (_, key) => String(key) });
    } });
    const changes = [];
    const types = [{ id: 'cafe', code: 'cafe', en_name: 'Cafe', ar_name: 'مقهى' }, { id: 'bakery', code: 'bakery', en_name: 'Bakery', ar_name: 'مخبز' }];
    const tree = exports.default({ types, value: 'cafe', onChange: id => changes.push(id), ...props });
    const flatten = node => !node || typeof node !== 'object' ? [] : [node, ...node.props.children.flat(Infinity).flatMap(flatten)];
    return { tree, nodes: flatten(tree), changes };
}
test('business types are one named native radio group with the saved value checked', () => {
    const { tree, nodes } = render();
    assert.equal(tree.type, 'fieldset');
    const inputs = nodes.filter(n => n.type === 'input');
    assert.equal(inputs.length, 2);
    assert(inputs.every(n => n.props.type === 'radio' && n.props.name === 'store-business-type'));
    assert.equal(inputs.filter(n => n.props.checked).length, 1);
    assert.equal(inputs.find(n => n.props.checked).props.value, 'cafe');
});
test('selecting a type emits its ID through the existing change callback', () => {
    const { nodes, changes } = render();
    nodes.filter(n => n.type === 'input')[1].props.onChange();
    assert.deepEqual(changes, ['bakery']);
});
test('Arabic locale variants use Arabic labels, with an English fallback', () => {
    const { nodes } = render({}, 'ar-EG');
    assert(nodes.some(n => n.type === 'span' && n.props.children.includes('مقهى')));
    const fallback = render({ types: [{ id: 'unknown', code: 'unknown', en_name: 'Other', ar_name: '' }] }, 'ar');
    assert(fallback.nodes.some(n => n.type === 'span' && n.props.children.includes('Other')));
});
test('read-only mode disables the complete native fieldset', () => {
    assert.equal(render({ disabled: true }).tree.props.disabled, true);
});
