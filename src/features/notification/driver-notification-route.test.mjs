import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function load(file, deps = {}) {
    const exports = {};
    vm.runInNewContext(
        ts.transpileModule(
            readFileSync(new URL(file, import.meta.url), 'utf8'),
            { compilerOptions: { module: ts.ModuleKind.CommonJS } },
        ).outputText,
        { exports, require: (id) => deps[id] },
    );
    return exports;
}
const policy = load('./push/push-policy.ts');
const { driverNotificationRoute } = load('./driver-notification-route.ts', {
    './push/push-policy': policy,
});
const id = '11111111-1111-4111-8111-111111111111';
test('resignation notifications open a known scoped driver route only with driver-view permission', () => {
    const notice = {
        type: 'hiring',
        data: { type: 'driver_resignation', deliveryId: id },
    };
    assert.equal(
        driverNotificationRoute(notice, true),
        `/delivery-drivers/${id}`,
    );
    assert.equal(driverNotificationRoute(notice, false), null);
    assert.equal(
        driverNotificationRoute({ ...notice, type: 'order' }, true),
        null,
    );
    assert.equal(
        driverNotificationRoute(
            {
                ...notice,
                data: {
                    ...notice.data,
                    deliveryId: 'https://untrusted.invalid',
                },
            },
            true,
        ),
        '/delivery-drivers?mainTab=my-drivers&tab=resignations',
    );
});

test('dispatch inbox actions require assignment permission and use a fixed workspace', () => {
    const { dispatchNotificationRoute } = load('./driver-notification-route.ts', { './push/push-policy': policy });
    assert.equal(dispatchNotificationRoute({ data: { type: 'DISPATCH_EXCEPTION', url: '//evil.invalid' } }, true), '/orders/dispatch');
    assert.equal(dispatchNotificationRoute({ data: { type: 'DISPATCH_EXCEPTION' } }, false), null);
    assert.equal(dispatchNotificationRoute({ data: { type: 'unknown' } }, true), null);
});
