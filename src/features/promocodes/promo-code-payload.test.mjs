import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('./promo-code-payload.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const exports = {};
vm.runInNewContext(outputText, { exports });
const { buildPromoCodePayload } = exports;
const form = {
    code: 'DASHBOARDQA10', type: 'percentage', value: '10', minOrderAmount: '0',
    maxDiscountAmount: '', maxUses: '100', startsAt: '2026-12-04', expiresAt: '2026-12-31',
};
const sentPayload = (fields) => JSON.parse(JSON.stringify(buildPromoCodePayload({ ...form, ...fields })));

test('a default campaign sends no minimum amount as null instead of rejected zero', () => {
    assert.equal(sentPayload({}).minOrderAmount, null);
});

test('clearing a saved minimum persists null when the update merges into the old campaign', () => {
    const saved = { minOrderAmount: 150, maxDiscountAmount: 50 };
    const updated = { ...saved, ...sentPayload({ minOrderAmount: '', maxDiscountAmount: '' }) };
    assert.equal(updated.minOrderAmount, null);
    assert.equal(updated.maxDiscountAmount, null);
});

test('zero optional discount caps mean no cap rather than a rejected amount', () => {
    for (const maxDiscountAmount of ['0', '0.00', 0, '', null]) {
        assert.equal(sentPayload({ maxDiscountAmount }).maxDiscountAmount, null);
    }
});

test('positive amounts preserve precision and required discount/date fields', () => {
    const payload = sentPayload({ minOrderAmount: '25.75', maxDiscountAmount: '12.50' });
    assert.equal(payload.minOrderAmount, 25.75);
    assert.equal(payload.maxDiscountAmount, 12.5);
    assert.equal(payload.value, 10);
    assert.equal(payload.maxUses, 100);
    assert.equal(payload.expiresAt, '2026-12-31T00:00:00.000Z');
});

test('negative and nonfinite amounts are rejected rather than silently removing restrictions', () => {
    for (const field of ['minOrderAmount', 'maxDiscountAmount']) {
        for (const value of ['-1', 'bad', 'Infinity', '0.001', Number.NaN]) {
            assert.throws(() => buildPromoCodePayload({ ...form, [field]: value }), new RegExp(`${field}Invalid`));
        }
    }
});
