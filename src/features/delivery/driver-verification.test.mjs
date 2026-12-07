import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const output = ts.transpileModule(readFileSync(new URL('./driver-verification.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const policy = {};
vm.runInNewContext(output, { exports: policy });

test('verified drivers can revoke verification but cannot be verified again', () => {
    assert.deepEqual(Array.from(policy.getDriverVerificationActions('VERIFIED')), ['REVOKE']);
    assert.equal(policy.canSubmitDriverVerification('VERIFIED', 'VERIFIED'), false);
});
test('pending applications can be verified or rejected, rejected applications can be verified', () => {
    assert.deepEqual(Array.from(policy.getDriverVerificationActions('UNDER_REVIEW')), ['REJECT', 'VERIFY']);
    assert.deepEqual(Array.from(policy.getDriverVerificationActions('REJECTED')), ['VERIFY']);
    assert.deepEqual(Array.from(policy.getDriverVerificationActions('UNKNOWN')), []);
});
test('rejection and revocation require a nonblank reason and duplicate decisions are blocked', () => {
    assert.equal(policy.canSubmitDriverVerification('UNDER_REVIEW', 'VERIFIED'), true);
    assert.equal(policy.canSubmitDriverVerification('VERIFIED', 'REJECTED', '  '), false);
    assert.equal(policy.canSubmitDriverVerification('VERIFIED', 'REJECTED', 'Documents need a new review'), true);
    assert.equal(policy.canSubmitDriverVerification('REJECTED', 'REJECTED', 'Duplicate'), false);
    assert.equal(policy.canSubmitDriverVerification('UNKNOWN', 'VERIFIED'), false);
});
