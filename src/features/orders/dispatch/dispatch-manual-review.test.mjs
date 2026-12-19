import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function setup(api, allowed = true) {
    const errors = [], proposals = [];
    const f = componentHarness(new URL('../BatchAssign.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { useSearchParams: () => [new URLSearchParams()] },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => allowed }) },
        '../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../utils/toast': { toast: { error: message => errors.push(message), success() {} } },
        './components/BatchDriverPanel': { default: 'driver-panel' },
        '../../components/ui/ConfirmationModal': { default: 'review-modal' },
        './dispatch/dispatch.api': { dispatchApi: api, proposeStoreOrders: async (...args) => { proposals.push(args); return true; } },
    }, [[], null, [], false, false, { isOpen: false, orderIds: [], declinedOrderIds: [] }, { isOpen: false, orderId: '', status: '' }, [], ['one']]);
    return { f, errors, proposals };
}
test('manual selection reviews prior declines before requiring explicit resend confirmation', async () => {
    const calls = [];
    const { f } = setup({ settings: async () => ({ enabled: true }), reviewProposal: async (...args) => { calls.push(args); return { declinedOrderIds: ['one'], retryAt: new Date(0).toISOString() }; } });
    await elements(f.render()).find(n => n.type === 'driver-panel').props.onDispatch('driver', 'QA Driver');
    assert.equal(JSON.stringify(calls), JSON.stringify([[['one'], 'driver']]));
    const modal = elements(f.render()).find(n => n.type === 'review-modal');
    assert.equal(modal.props.isOpen, true);
    assert.equal(modal.props.confirmLabel, 'orders:matching.resendOffer');
    assert.equal(modal.props.type, 'warning');
});
test('selection changes during driver review never open a confirmation for old orders', async () => {
    let finish;
    const { f, errors } = setup({ settings: async () => ({ enabled: true }), reviewProposal: () => new Promise(resolve => { finish = resolve; }) });
    const pending = elements(f.render()).find(n => n.type === 'driver-panel').props.onDispatch('driver', 'QA Driver');
    await new Promise(resolve => setImmediate(resolve));
    f.states[8] = ['two']; f.render();
    finish({ declinedOrderIds: ['one'], retryAt: new Date(0).toISOString() }); await pending;
    assert.equal(elements(f.render()).find(n => n.type === 'review-modal').props.isOpen, false);
    assert.deepEqual(errors, ['orders:matching.selectionChanged']);
});
test('assignment permission is required before even reviewing offers', async () => {
    let requests = 0;
    const { f } = setup({ settings: async () => { requests++; return {}; } }, false);
    await elements(f.render()).find(n => n.type === 'driver-panel').props.onDispatch('driver', 'QA Driver');
    assert.equal(requests, 0);
});
