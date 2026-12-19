import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import i18next from 'i18next';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

for (const language of ['en', 'ar']) {
    const i18n = i18next.createInstance();
    i18n.init({ lng: language, resources: { [language]: { orders: JSON.parse(readFileSync(new URL(`../../../locales/${language}/orders.json`, import.meta.url))) } }, defaultNS: 'orders', initImmediate: false });
    const t = i18n.t.bind(i18n);
    const fixture = { orderId: 'order', orderStatus: 'preparing', state: 'searching', reason: null, enabled: true, configured: true, tripId: null, deliveryId: null, responseDeadline: null, retryAt: null, canChooseDriver: true };
    function setup(read) {
        const intervals = [];
        const document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
        const globals = { AbortController, document, window: { setInterval: fn => { intervals.push(fn); return intervals.length; }, clearInterval() {}, addEventListener() {}, removeEventListener() {} } };
        const f = componentHarness(new URL('./OrderDispatchStatus.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            'react-router-dom': { Link: 'a' },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            '../../../utils/time-format': { formatClock: () => '11:15 PM' },
            './dispatch.api': { dispatchApi: { orderStatus: read } },
            './DispatchSearchActions': { default: 'search-actions' },
        }, [], 'default', globals);
        return { f, intervals, document };
    }
    const props = { orderId: 'order', orderStatus: 'preparing', canAssign: true, onOrderChange() {} };
    test(`search animation and manual choice reflect canonical state (${language})`, async () => {
        let response = fixture;
        const { f, intervals } = setup(async () => response);
        f.render(props); await f.effects();
        let nodes = elements(f.render(props));
        assert(nodes.some(node => node.props['data-searching'] === true));
        assert(nodes.some(node => node.type === 'search-actions' && node.props.data.canChooseDriver && node.props.canAssign));
        for (const state of ['off', 'unconfigured', 'awaiting_response', 'assigned', 'needs_attention']) {
            response = { ...fixture, state, canChooseDriver: false, tripId: state === 'awaiting_response' ? 'trip' : null };
            intervals[0](); await new Promise(resolve => setImmediate(resolve));
            nodes = elements(f.render(props));
            assert(!nodes.some(node => node.props['data-searching'] === true), state);
            assert(!nodes.some(node => node.type === 'search-actions' && node.props.data.canChooseDriver), state);
        }
        f.unmount();
    });
    test(`polls only visible pages and refreshes assignment once without a write (${language})`, async () => {
        let reads = 0, changes = 0;
        let response = fixture;
        const { f, intervals, document } = setup(async () => { reads++; return response; });
        const p = { ...props, onOrderChange() { changes++; } };
        f.render(p); await f.effects();
        document.visibilityState = 'hidden'; intervals[0](); await new Promise(resolve => setImmediate(resolve));
        assert.equal(reads, 1);
        document.visibilityState = 'visible'; response = { ...fixture, state: 'awaiting_response', tripId: 'trip', canChooseDriver: false };
        intervals[0](); await new Promise(resolve => setImmediate(resolve));
        intervals[0](); await new Promise(resolve => setImmediate(resolve));
        assert.equal(changes, 1);
        assert.equal(reads, 3);
        assert(!elements(f.render({ ...p, canAssign: false })).some(node => node.type === 'a'));
        f.unmount();
    });
    test(`unavailable status stops searching and cancelled responses cannot update the card (${language})`, async () => {
        let fail = false;
        const { f, intervals } = setup(async () => { if (fail) throw new Error('offline'); return fixture; });
        f.render(props); await f.effects(); fail = true;
        intervals[0](); await new Promise(resolve => setImmediate(resolve));
        const nodes = elements(f.render(props));
        assert(!nodes.some(node => node.props['data-searching'] === true));
        assert(nodes.some(node => node.props.children === t('matching.unavailable')));
        assert(nodes.some(node => node.type === 'button' && node.props.children === t('dispatch.refresh')));
        f.unmount();
        let resolve, signal;
        const late = setup((_id, suppliedSignal) => { signal = suppliedSignal; return new Promise(done => { resolve = done; }); }).f;
        late.render(props); await late.effects(); late.unmount();
        assert.equal(signal.aborted, true);
        resolve(fixture); await new Promise(done => setImmediate(done));
        assert.equal(late.states[0], null);
    });
}
