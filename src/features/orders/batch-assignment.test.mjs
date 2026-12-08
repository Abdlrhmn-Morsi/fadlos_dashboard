import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const output = ts.transpileModule(readFileSync(new URL('./batch-assignment.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ESNext } }).outputText;
const policy = {};
vm.runInNewContext(output, { exports: policy });

test('visible-order selection preserves selections from other pages and deselects only visible orders', () => {
    assert.deepEqual(Array.from(policy.toggleVisibleOrders(['other-page'], ['a', 'b'])), ['other-page', 'a', 'b']);
    assert.deepEqual(Array.from(policy.toggleVisibleOrders(['other-page', 'a', 'b'], ['a', 'b'])), ['other-page']);
    assert.deepEqual(Array.from(policy.toggleVisibleOrders(['a'], ['a', 'b'])), ['a', 'b']);
    assert.deepEqual(Array.from(policy.toggleVisibleOrders(['a'], [])), ['a']);
});
test('only the next preparation step is offered, with no action for ready, terminal or unknown states', () => {
    assert.equal(policy.nextPreparationStage('pending'), 'confirmed');
    assert.equal(policy.nextPreparationStage('CONFIRMED'), 'preparing');
    assert.equal(policy.nextPreparationStage('preparing'), 'ready');
    for (const status of ['ready', 'driver_assigned', 'delivered', 'cancelled', 'unknown']) {
        assert.equal(policy.nextPreparationStage(status), null);
    }
});
test('address parsing accepts stored objects and JSON without crashing on absent or malformed data', () => {
    const address = {townEnName:'Aswan', addressDetails:'Street 1'};
    assert.equal(policy.parseBatchAddress(address), address);
    assert.equal(policy.parseBatchAddress(JSON.stringify(address)).townEnName, 'Aswan');
    for (const invalid of [null, undefined, '', 'not json', 'null', '[]', '4']) assert.equal(policy.parseBatchAddress(invalid), null);
});
