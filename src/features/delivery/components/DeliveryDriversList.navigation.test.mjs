import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, createSearchParams } from 'react-router-dom';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function setup(initialEntries = ['/delivery-drivers?keep=original']) {
    const router = createMemoryRouter([{ path: '*', element: React.createElement('div') }], { initialEntries });
    const requests = [];
    const roster = componentHarness(new URL('./DriverRosterCards.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: ({ children }) => React.createElement('span', null, children) },
    });
    const page = componentHarness(new URL('./DeliveryDriversList.tsx', import.meta.url), {
        './DriverRosterCards': { default: props => roster.render(props) },
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => true }) },
        '../../../contexts/CacheContext': { useCache: () => ({ getCache() {}, setCache() {}, invalidateCache() {} }) },
        '../api/delivery-drivers.api': { getStoreDrivers: params => new Promise(resolve => requests.push({ params, resolve })) },
        'react-router-dom': {
            Link: 'a',
            useNavigate: () => router.navigate,
            useLocation: () => router.state.location,
            useSearchParams() {
                // React Router setters capture the search snapshot of their render.
                // Navigation/history and query serialization use the actual router.
                const snapshot = createSearchParams(router.state.location.search);
                return [snapshot, (next, options) => router.navigate({ search: `?${createSearchParams(typeof next === 'function' ? next(createSearchParams(snapshot)) : next)}` }, options)];
            },
        },
    });
    const render = () => page.render({ pendingCounts: { incoming: 0, sent: 0, resignations: 1 } });
    const effects = async () => { render(); await page.effects(); };
    const choose = async tab => {
        const key = tab === 'active' ? 'delivery:drivers.active_drivers' : tab === 'resignations' ? 'delivery:drivers.resignations' : 'delivery:drivers.history.title';
        const button = elements(render()).find(element => element.type === 'button' && element.props['aria-label'] === key);
        assert(button, `${tab} control must be exercised`);
        button.props.onClick();
        await effects();
    };
    const respond = async (index, name) => {
        requests[index].resolve({ data: [{ id: name, name, username: name, deliveryProfile: { hiringRequestStatus: requests[index].params.status } }], meta: { total: 1, page: requests[index].params.page, limit: 10, totalPages: 3, maxOrdersPerDriver: 5 } });
        await new Promise(resolve => setImmediate(resolve));
    };
    const close = () => { page.unmount(); router.dispose(); };
    return { page, router, requests, render, effects, choose, respond, close };
}

test('an early Resignations click survives the initial debounce and delayed initial response', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = setup();
    try {
        await f.effects();
        assert.equal(f.requests[0].params.status, 'ACCEPTED');
        await f.choose('resignations');
        assert.equal(new URLSearchParams(f.router.state.location.search).get('tab'), 'resignations');
        t.mock.timers.tick(500);
        await new Promise(resolve => setImmediate(resolve));
        await f.respond(0, 'ReserveDriver');
        await f.effects();
        assert.equal(new URLSearchParams(f.router.state.location.search).get('tab'), 'resignations', 'mount-time work cannot erase a user tab selection');
        assert.equal(new URLSearchParams(f.router.state.location.search).get('keep'), 'original');
        assert.equal(f.requests.at(-1).params.status, 'RESIGNATION_PENDING');
        assert.equal(f.page.states[1], true, 'obsolete responses cannot hide the selected tab’s loading state');
    } finally { f.close(); }
});

test('a late Active response cannot replace the selected Resignations rows', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = setup();
    try {
        await f.effects();
        await f.choose('resignations');
        await f.respond(1, 'PendingF1');
        await f.respond(0, 'ReserveDriver');
        const html = renderToStaticMarkup(f.render());
        assert(html.includes('PendingF1'));
        assert(!html.includes('ReserveDriver'));
        assert.equal(f.page.states[1], false);
    } finally { f.close(); }
});

test('deep-linked tab/page and unrelated query parameters survive mount and browser back/forward', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const entries = ['/delivery-drivers?mainTab=my-drivers&tab=history&page=3&keep=first', '/delivery-drivers?mainTab=my-drivers&tab=resignations&page=2&keep=second'];
    const f = setup(entries);
    try {
        await f.effects();
        t.mock.timers.tick(500);
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(`${f.router.state.location.pathname}${f.router.state.location.search}`, entries[1]);
        assert.equal(f.requests[0].params.page, 2);
        assert.equal(f.requests[0].params.status, 'RESIGNATION_PENDING');
        await f.router.navigate(-1);
        await f.effects();
        assert.equal(`${f.router.state.location.pathname}${f.router.state.location.search}`, entries[0]);
        assert.equal(f.requests.at(-1).params.page, 3);
        assert.equal(f.requests.at(-1).params.status, 'REMOVED');
        await f.router.navigate(1);
        await f.effects();
        assert.equal(`${f.router.state.location.pathname}${f.router.state.location.search}`, entries[1]);
        assert.equal(f.requests.at(-1).params.status, 'RESIGNATION_PENDING');
    } finally { f.close(); }
});

test('a pending search debounce preserves a newer tab choice and only resets its page', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = setup(['/delivery-drivers?mainTab=my-drivers&page=4&keep=original']);
    try {
        await f.effects();
        elements(f.render()).find(element => element.type === 'input' && element.props.type === 'search').props.onChange({ target: { value: 'F1' } });
        await f.effects();
        await f.choose('resignations');
        t.mock.timers.tick(500);
        await new Promise(resolve => setImmediate(resolve));
        await f.effects();
        const params = new URLSearchParams(f.router.state.location.search);
        assert.equal(params.get('tab'), 'resignations');
        assert.equal(params.get('mainTab'), 'my-drivers');
        assert.equal(params.get('keep'), 'original');
        assert.equal(params.has('page'), false);
        assert.equal(f.requests.at(-1).params.search, 'F1');
        assert.equal(f.requests.at(-1).params.status, 'RESIGNATION_PENDING');
    } finally { f.close(); }
});
