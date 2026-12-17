import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness } from '../../test-utils/component-harness.mjs';
const helper = componentHarness(new URL('./hiring-request-actions.ts', import.meta.url), {}, [], 'storeHiringActions');
for (const status of ['PENDING', 'TRANSITION_OFFER']) {
    for (const sender of ['DRIVER', 'STORE', 'UNKNOWN']) {
        test(`${status} store actions follow ${sender} origin`, () => {
            assert.deepEqual(JSON.parse(JSON.stringify(helper.render({ id: 'request', status, initiatedBy: sender, requestToken: 'b981ec91-152d-40ca-8063-291c5180c528', type: status === 'TRANSITION_OFFER' ? 'TO_STORE_DRIVER' : undefined }))), { respond: sender === 'DRIVER', cancel: sender === 'STORE' });
        });
    }
}
test('unknown normal origins and terminal requests have no mutation actions', () => {
    for (const request of [{ id: 'request', status: 'PENDING' }, { id: 'request', status: 'PENDING', initiatedBy: 'DRIVER', requestedDriverType: 'UNKNOWN' }, { id: 'request', status: 'PENDING', initiatedBy: 'DRIVER', requestedDriverType: null }, { id: 'request', status: 'ACCEPTED', initiatedBy: 'DRIVER' }, { id: 'request', status: 'CANCELLED', initiatedBy: 'STORE' }, { status: 'PENDING', initiatedBy: 'DRIVER' }, { id: 'request', status: 'TRANSITION_OFFER', type: 'UNKNOWN', initiatedBy: 'DRIVER' }]) {
        assert.deepEqual(JSON.parse(JSON.stringify(helper.render(request))), { respond: false, cancel: false });
    }
});
test('legacy exclusive offers and exit requests preserve known historical direction', () => {
    assert.equal(helper.render({ id: 'offer', status: 'TRANSITION_OFFER', type: 'TO_STORE_DRIVER' }).cancel, true);
    assert.equal(helper.render({ id: 'exit', status: 'TRANSITION_OFFER', type: 'TO_FREELANCER' }).respond, true);
    assert.equal(helper.render({ id: 'offer', status: 'TRANSITION_OFFER', type: 'TO_STORE_DRIVER', initiatedBy: 'DRIVER', senderRole: 'STORE', requestToken: 'b981ec91-152d-40ca-8063-291c5180c528' }).respond, false);
});

test('direct exclusive requests without valid version tokens fail closed', () => {
    for (const sender of ['DRIVER', 'STORE']) for (const requestToken of [undefined, null, '', 'invalid']) assert.deepEqual(JSON.parse(JSON.stringify(helper.render({ id: 'request', status: 'PENDING', requestedDriverType: 'STORE_DRIVER', initiatedBy: sender, requestToken }))), { respond: false, cancel: false });
    assert.equal(helper.render({ id: 'upgrade', status: 'TRANSITION_OFFER', type: 'TO_STORE_DRIVER', initiatedBy: 'DRIVER' }).respond, false);
    assert.equal(helper.render({ id: 'legacy', status: 'TRANSITION_OFFER', type: 'TO_STORE_DRIVER', initiatedBy: 'STORE', requestToken: null }).cancel, true);
});

test('conflicting explicit origins fail closed while matching and single-field origins stay actionable', () => {
    for (const status of ['PENDING', 'TRANSITION_OFFER']) {
        const request = { id: 'request', status, requestedDriverType: 'STORE_DRIVER', type: status === 'TRANSITION_OFFER' ? 'TO_STORE_DRIVER' : undefined, requestToken: 'b981ec91-152d-40ca-8063-291c5180c528' };
        for (const [initiatedBy, senderRole] of [['DRIVER', 'STORE'], ['STORE', 'DRIVER']]) {
            assert.deepEqual(JSON.parse(JSON.stringify(helper.render({ ...request, initiatedBy, senderRole }))), { respond: false, cancel: false });
        }
        for (const sender of ['DRIVER', 'STORE']) {
            for (const origin of [{ initiatedBy: sender }, { senderRole: sender }, { initiatedBy: sender, senderRole: sender }]) {
                assert.deepEqual(JSON.parse(JSON.stringify(helper.render({ ...request, ...origin }))), { respond: sender === 'DRIVER', cancel: sender === 'STORE' });
            }
        }
    }
});
