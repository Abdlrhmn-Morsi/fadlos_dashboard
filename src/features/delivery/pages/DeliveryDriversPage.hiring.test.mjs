import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';
const actionHelper = componentHarness(new URL('../hiring-request-actions.ts', import.meta.url), {}, [], 'storeHiringActions');
const typeHelper = componentHarness(new URL('../hiring-request-actions.ts', import.meta.url), {}, [], 'hiringWorkType');
const helpers = { storeHiringActions: request => actionHelper.render(request), hiringWorkType: request => typeHelper.render(request) };
const empty = { requests: [], page: 1, totalPages: 1 };
function fixture({ tab = 'incoming', sender = 'DRIVER', status = 'PENDING', workType = 'STORE_DRIVER', permitted = true, defer } = {}) {
    const calls = []; const request = { id: 'exact-request', requestToken: 'b981ec91-152d-40ca-8063-291c5180c528', status, requestedDriverType: workType, initiatedBy: sender, senderRole: sender, ...(status === 'TRANSITION_OFFER' ? { type: 'TO_STORE_DRIVER' } : {}), notes: 'Exact offered terms', updatedAt: '2026-12-17T10:00:00Z' };
    const h = componentHarness(new URL('./DeliveryDriversPage.tsx', import.meta.url), {
        '../hiring-request-actions': helpers,
        '../components/HiringRequestsList': { default: 'HiringRequestsList' },
        '../../../components/ui/ConfirmationModal': { default: 'ConfirmationModal' },
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => permitted }) },
        '../../../types/permissions': { Permissions: { DELIVERY_DRIVERS_CREATE: 'create', DELIVERY_DRIVERS_UPDATE: 'update' } },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../../contexts/operational-cache': { invalidateOrderCycleCaches() {} },
        '../../../utils/toast': { toast: { success() {}, error() {} } },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { useSearchParams: () => [new URLSearchParams({ mainTab: tab }), () => {}] },
        '../api/delivery-drivers.api': {
            respondToHiringRequest: async (...args) => { calls.push(['hiring', ...args]); await defer; },
            respondToTransition: async (...args) => { calls.push(['transition', ...args]); },
            cancelHiringRequest: async (...args) => { calls.push(['cancel', ...args]); },
            getReceivedHiringRequests: async () => ({ data: [] }), getSentHiringRequests: async () => ({ data: [] }), getPendingCounts: async () => ({ incoming: 0, sent: 0, resignations: 0 }),
        },
    }, [false, tab === 'incoming' ? { ...empty, requests: [request] } : empty, tab === 'sent' ? { ...empty, requests: [request] } : empty]);
    return { h, calls, request, list: () => elements(h.render()).find(n => n.type === 'HiringRequestsList'), confirm: () => elements(h.render()).find(n => n.type === 'ConfirmationModal' && n.props.isOpen) };
}
for (const workType of ['FREELANCER', 'STORE_DRIVER']) test(`store can accept exact incoming ${workType} without changing request intent`, async () => {
    const f = fixture({ workType }); await f.list().props.onAction(f.request, 'ACCEPT');
    assert(f.confirm().props.message.includes(workType === 'STORE_DRIVER' ? 'acceptExclusive' : 'acceptFreelance'));
    await f.confirm().props.onConfirm(); assert.deepEqual(f.calls, [['hiring', 'exact-request', 'ACCEPTED', undefined, f.request.requestToken]]); assert.equal(f.h.states[1].requests.length, 0);
});
test('driver-origin upgrade uses legacy transition endpoint while own transition offer can be cancelled', async () => {
    const incoming = fixture({ status: 'TRANSITION_OFFER' }); await incoming.list().props.onAction(incoming.request, 'ACCEPT'); await incoming.confirm().props.onConfirm(); assert.deepEqual(incoming.calls, [['transition', 'exact-request', true, undefined, incoming.request.requestToken]]);
    const sent = fixture({ tab: 'sent', sender: 'STORE', status: 'TRANSITION_OFFER' }); await sent.list().props.onAction(sent.request, 'CANCEL'); await sent.confirm().props.onConfirm(); assert.deepEqual(sent.calls, [['cancel', 'exact-request', sent.request.requestToken]]);
});
test('wrong origin, wrong tab and view-only staff cannot open mutation confirmation', async () => {
    for (const options of [{ sender: 'STORE' }, { sender: 'UNKNOWN' }, { tab: 'sent', sender: 'DRIVER' }, { permitted: false }]) {
        const f = fixture(options); await f.list().props.onAction(f.request, options.tab === 'sent' ? 'CANCEL' : 'ACCEPT'); assert.equal(f.confirm(), undefined); assert.deepEqual(f.calls, []);
    }
});
test('changed intent or notes invalidates an already-open acceptance', async () => {
    for (const mutation of [{ requestedDriverType: 'FREELANCER' }, { notes: 'Changed terms' }, { initiatedBy: 'STORE' }, { requestToken: 'f69a725b-b48b-45da-b163-dfa4c30c21d2' }]) {
        const f = fixture(); await f.list().props.onAction(f.request, 'ACCEPT'); f.h.states[1] = { ...empty, requests: [{ ...f.request, ...mutation }] }; await f.confirm().props.onConfirm(); assert.deepEqual(f.calls, []);
    }
});
test('duplicate confirmation cannot submit twice while first response is pending', async () => {
    let resolve; const defer = new Promise(done => { resolve = done; }); const f = fixture({ defer }); await f.list().props.onAction(f.request, 'ACCEPT'); const confirm = f.confirm().props.onConfirm; const first = confirm(); await confirm(); assert.equal(f.calls.length, 1); resolve(); await first;
});
