import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentHarness } from '../../../test-utils/component-harness.mjs';
test('the populated driver detail renders its identity and workflow without missing React imports', () => {
    const driver = {
        id: 'qa',
        name: 'QA Store Driver',
        storeDriverStatus: 'RESIGNATION_PENDING',
        deliveryProfile: {
            driverType: 'STORE_DRIVER',
            verificationStatus: 'VERIFIED',
            towns: [],
            places: [],
        },
        resignation: {
            phase: 'NOTICE',
            requestedAt: '2026-12-16',
            deadline: '2026-12-19',
            activeOrders: 2,
            unsettledCashCount: 1,
        },
    };
    const f = componentHarness(
        new URL('./DriverDetail.tsx', import.meta.url),
        {
            'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
            'react-router-dom': {
                useParams: () => ({ id: 'qa' }),
                useNavigate: () => () => {},
                useLocation: () => ({ state: null }),
            },
            '../../../contexts/LanguageContext': {
                useLanguage: () => ({ isRTL: false }),
            },
            '../../../contexts/AuthContext': {
                useAuth: () => ({
                    user: { role: 'store_owner' },
                    hasPermission: () => true,
                }),
            },
            '../../../contexts/CacheContext': {
                useCache: () => ({ invalidateCache() {} }),
            },
        },
        [driver, false, false, null],
    );
    const html = renderToStaticMarkup(f.render());
    assert(html.includes('QA Store Driver'));
    assert(html.includes('delivery:handover.salary'));
    assert(!html.includes('toggle-busy'));
});

for (const language of ['en', 'ar']) {
    test(`exclusive-work offers require driver-update permission, including an already-open dialog (${language})`, async () => {
        const { elements } = await import('../../../test-utils/component-harness.mjs');
        const { readFileSync } = await import('node:fs');
        const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/delivery.json`, import.meta.url), 'utf8'));
        const t = key => key.startsWith('delivery:') ? key.slice('delivery:'.length).split('.').reduce((value, part) => value?.[part], strings) ?? key : key;
        let permitted = false;
        let requests = 0;
        const driver = { id: 'qa', name: 'QA Freelancer', storeDriverStatus: 'ACCEPTED', deliveryProfile: { driverType: 'FREELANCER', towns: [], places: [] } };
        const f = componentHarness(new URL('./DriverDetail.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            'react-router-dom': { useParams: () => ({ id: 'qa' }), useNavigate: () => () => {}, useLocation: () => ({ state: null }) },
            '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
            '../../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'employee' }, hasPermission: () => permitted }) },
            '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
            '../api/delivery-drivers.api': { initiateTransition: async () => { requests++; }, getDriverById: async () => driver },
        }, [driver, false, false, null]);
        let nodes = elements(f.render());
        assert(!nodes.some(node => node.type === 'button' && node.props.children?.includes?.(strings.drivers.transition.make_store_driver)));
        permitted = true;
        nodes = elements(f.render());
        const offer = nodes.find(node => node.type === 'button' && node.props.children?.includes?.(strings.drivers.transition.make_store_driver));
        assert(offer);
        offer.props.onClick();
        nodes = elements(f.render());
        const submit = nodes.find(node => node.type === 'button' && node.props.children === 'common:confirm');
        assert(submit);
        permitted = false;
        await submit.props.onClick();
        assert.equal(requests, 0);
        nodes = elements(f.render());
        assert(!nodes.some(node => node.type === 'button' && node.props.children === 'common:confirm'));
    });
}
