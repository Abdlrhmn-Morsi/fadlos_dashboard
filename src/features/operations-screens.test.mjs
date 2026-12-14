import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../test-utils/component-harness.mjs';

function translations(language, namespace) {
    const i18n = i18next.createInstance();
    const resources = Object.fromEntries(
        ['subscriptions', 'dashboard', 'clients', 'common'].map((ns) => [
            ns,
            JSON.parse(
                readFileSync(new URL(`../locales/${language}/${ns}.json`, import.meta.url), 'utf8'),
            ),
        ]),
    );
    i18n.init({
        lng: language,
        defaultNS: namespace,
        resources: { [language]: resources },
        initImmediate: false,
    });
    return { t: i18n.t.bind(i18n), i18n };
}
const link = 'a';
function dependencies(language, namespace) {
    return {
        'react-i18next': { useTranslation: () => translations(language, namespace) },
        'react-router-dom': { Link: link, useNavigate: () => () => {}, useParams: () => ({}) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
    };
}

test('usage retains actual counts for unlimited resources and handles zero and exceeded limits in both languages', async () => {
    for (const language of ['en', 'ar']) {
        const harness = componentHarness(
            new URL('./subscriptions/pages/UsagePage.tsx', import.meta.url),
            {
                ...dependencies(language, 'subscriptions'),
                '../api/subscriptions.api': {
                    getMySubscriptionUsage: async () => ({
                        plan: 'pro',
                        limits: { products: -1, branches: 0, drivers: 10, staff_accounts: 5 },
                        usage: { products: 123, branches: 1, drivers: 12, staff_accounts: 4 },
                        features: [],
                        allAvailableFeatures: [],
                    }),
                },
            },
        );
        harness.render();
        await harness.effects();
        const tree = harness.render();
        const rows = elements(tree).filter((el) => el.type === 'li');
        const quantity = (row) =>
            elements(row).find((el) => el.props?.className === 'usage-resource-quantity');
        assert.equal(quantity(rows[0]).props.dir, 'ltr');
        assert.equal(
            elements(quantity(rows[0])).find((el) => el.type === 'strong').props.children,
            '123',
        );
        assert.equal(
            elements(rows[0]).some((el) => el.type === 'progress'),
            false,
        );
        assert.equal(
            elements(rows[1]).some((el) => el.type === 'progress'),
            false,
        );
        const progress = elements(rows[2]).find((el) => el.type === 'progress');
        assert.equal(progress.props.value, 10);
        assert.equal(progress.props.max, 10);
        assert.match(progress.props['aria-valuetext'], /12.*10/);
        const html = renderToStaticMarkup(tree);
        assert(!/[٠-٩]/.test(html));
        assert(html.includes(language === 'en' ? 'Over limit' : 'تجاوز الحد'));
        harness.unmount();
    }
});

test('billing localizes three-month cycles, protects subscription-code references, and preserves paid currency', async () => {
    for (const language of ['en', 'ar']) {
        const harness = componentHarness(
            new URL('./subscriptions/components/BillingHistory.tsx', import.meta.url),
            {
                ...dependencies(language, 'subscriptions'),
                '../../../utils/time-format': { formatClock: () => '11:00 PM' },
                '../api/subscriptions.api': {
                    getBillingHistory: async () => ({
                        data: [
                            {
                                id: 'code',
                                plan: 'pro',
                                amount: 0,
                                currency: 'USD',
                                status: 'completed',
                                billingCycle: '3_months',
                                createdAt: '2026-12-07T21:00:00Z',
                                paddleTransactionId: 'code:private-code:private-user',
                            },
                            {
                                id: 'paid',
                                plan: 'pro',
                                amount: 25,
                                currency: 'EGP',
                                status: 'paid',
                                createdAt: '2026-12-07T21:00:00Z',
                                paddleTransactionId: 'txn_public-reference',
                            },
                        ],
                    }),
                },
            },
        );
        harness.render();
        await harness.effects();
        const html = renderToStaticMarkup(harness.render());
        assert(!html.includes('private-code'));
        assert(!html.includes('3_months'));
        assert(html.includes(language === 'en' ? '3 Months' : '3 أشهر'));
        assert(html.includes(language === 'en' ? 'FREE' : 'مجاني'));
        assert(html.includes('25.00'));
        assert(html.includes('EGP'));
        assert(html.includes('txn_public-reference'));
        harness.unmount();
    }
});

const customer = {
    id: 'record-1',
    customerId: 'customer-1',
    client: { name: 'Sample Customer' },
    stats: { totalOrders: 2, totalSpent: 300 },
    createdAt: '2026-12-10T12:00:00Z',
};
function clientHarness(id, calls) {
    return componentHarness(new URL('./clients/ClientList.tsx', import.meta.url), {
        ...dependencies('en', 'clients'),
        'react-router-dom': {
            Link: link,
            useParams: () => ({ id }),
            useNavigate: () => (path) => calls.push(path),
        },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: false }) },
        '../../contexts/CacheContext': {
            useCache: () => ({ getCache: () => null, setCache() {} }),
        },
        '../../contexts/AuthContext': {
            useAuth: () => ({ hasPermission: () => true, user: { role: 'store_owner' } }),
        },
        '../../types/user-role': { UserRole: { EMPLOYEE: 'employee' } },
        '../../types/permissions': { Permissions: {} },
        '../notification/api/promotions.api': {
            PromotionTargetType: { ALL_CLIENTS: 'ALL_CLIENTS' },
        },
        './api/clients.api': {
            default: {
                getStoreClients: async () => {
                    calls.push('list');
                    return { data: [customer] };
                },
                getStoreClient: async (key) => {
                    calls.push(`customer:${key}`);
                    return customer;
                },
                getClientOrders: async (key) => {
                    calls.push(`orders:${key}`);
                    return { data: [] };
                },
            },
        },
    });
}

test('client name and row both navigate to the dedicated customer URL', async () => {
    const calls = [];
    const harness = clientHarness(undefined, calls);
    harness.render();
    await harness.effects();
    const tree = harness.render();
    const name = elements(tree).find((el) => el.props?.to === '/clients/customer-1');
    assert(name, 'customer name must be a native link');
    const row = elements(tree).find((el) => el.type === 'tr' && el.props.onClick);
    row.props.onClick();
    assert(calls.includes('/clients/customer-1'));
    harness.unmount();
});

test('a customer deep link loads its own profile and history without fetching the directory or rendering a dialog', async () => {
    const calls = [];
    const harness = clientHarness('customer-1', calls);
    harness.render();
    await harness.effects();
    const tree = harness.render();
    assert.deepEqual(calls, ['customer:customer-1', 'orders:customer-1']);
    assert(
        elements(tree).some((el) => el.type === 'h1' && el.props.children === 'Sample Customer'),
    );
    assert(elements(tree).some((el) => el.props?.to === '/clients'));
    assert.equal(
        elements(tree).some((el) => el.props?.role === 'dialog'),
        false,
    );
    harness.unmount();
});
