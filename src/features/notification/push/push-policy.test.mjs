import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
const exports = {};
vm.runInNewContext(
    ts.transpileModule(
        readFileSync(new URL('./push-policy.ts', import.meta.url), 'utf8'),
        { compilerOptions: { module: ts.ModuleKind.CommonJS } },
    ).outputText,
    { exports },
);
const { belongsToAccount, pushDestination } = exports;
const userId = '8cabaa54-1ba8-4cc1-a883-780806bc884d',
    bindingId = 'de7975a5-49e2-4899-b917-3699c608d993',
    eventId = 'c37fd904-1a42-4d86-b16c-acf14bc11aee';
const receipt = { userId, bindingId };
const data = { recipientId: userId, bindingId, eventId };
test('accepts only the current account, exact binding and valid event', () => {
    assert.equal(belongsToAccount(userId, receipt, data), true);
    for (const bad of [
        { ...data, recipientId: bindingId },
        { ...data, bindingId: eventId },
        { ...data, eventId: '../admin' },
        { ...data, eventId: undefined },
    ])
        assert.equal(belongsToAccount(userId, receipt, bad), false);
    assert.equal(belongsToAccount(undefined, null, data), false);
    assert.equal(
        belongsToAccount(
            userId,
            { ...receipt, bindingId: undefined },
            { ...data, bindingId: undefined },
        ),
        false,
    );
});
test('uses known routes and ignores arbitrary page/link data', () => {
    assert.equal(
        pushDestination({ ...data, isOrder: 'true', orderId: eventId }),
        `/orders/${eventId}`,
    );
    for (const bad of [
        { url: 'https://evil.invalid' },
        { page: '//evil.invalid' },
        { isOrder: 'true', orderId: '../settings' },
    ])
        assert.equal(pushDestination(bad), '/notifications');
});

test('dispatch push actions use a fixed internal workspace and ignore payload URLs', () => {
    for (const type of ['DISPATCH_OFFER', 'DISPATCH_TRIP_UPDATE', 'DISPATCH_EXCEPTION']) {
        assert.equal(pushDestination({ ...data, type, url: 'https://evil.invalid' }), '/orders/dispatch');
    }
});
