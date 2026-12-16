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
