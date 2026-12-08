import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const code = ts.transpileModule(
    readFileSync(new URL('./store-status.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;
const api = {};
vm.runInNewContext(code, { exports: api });
test('operational status is separate from identity verification', () => {
    assert.equal(api.storeStatusTone('suspended'), 'danger');
    assert.equal(api.storeStatusTone('PENDING'), 'warning');
    assert.equal(api.storeStatusTone('ACTIVE'), 'success');
    assert.equal(api.storeStatusTone('INACTIVE'), 'neutral');
    assert.equal(api.storeStatusTone(undefined), 'neutral');
    assert.equal(api.verificationPresentation('APPROVED').status, 'APPROVED');
});
test('current rejection and pending review take precedence over a stale verified flag', () => {
    assert.equal(api.verificationPresentation('REJECTED', true).tone, 'danger');
    assert.equal(api.verificationPresentation('PENDING', true).tone, 'warning');
});
test('missing verification never reports approval without an explicit verified flag', () => {
    assert.equal(
        api.verificationPresentation(undefined, false).status,
        'NOT_SUBMITTED',
    );
    assert.equal(
        api.verificationPresentation(undefined, true).status,
        'APPROVED',
    );
});
