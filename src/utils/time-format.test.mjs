import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
import { componentHarness, elements } from '../test-utils/component-harness.mjs';

function formatters(path = './time-format.ts') {
    const file = new URL(path, import.meta.url);
    if (!existsSync(file)) return {};
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
    return exports;
}

for (const language of ['en', 'ar']) {
    const locale = language === 'ar' ? 'ar-EG' : 'en-US';
    const i18n = i18next.createInstance();
    const resources = {};
    for (const ns of ['analytics', 'orders', 'common', 'dashboard']) resources[ns] = JSON.parse(readFileSync(new URL(`../locales/${language}/${ns}.json`, import.meta.url), 'utf8'));
    i18n.init({ lng: language, resources: { [language]: resources }, defaultNS: 'orders', initImmediate: false, interpolation: { escapeValue: false } });
    const deps = {
        'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
        '../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: language === 'ar' }) },
        '../../contexts/ThemeContext': { useTheme: () => ({ isDark: false }) },
        '../../contexts/AuthContext': { useAuth: () => ({ user: { role: 'store_owner' }, hasPermission: () => false }) },
        '../../contexts/CacheContext': { useCache: () => ({ getCache() {}, setCache() {}, invalidateCache() {} }) },
        '../../utils/time-format': formatters(),
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({ id: 'qa-order' }) },
    };

    test(`12-hour clock formatting preserves explicit Cairo time and localized periods (${language})`, () => {
        const f = formatters();
        assert.equal(typeof f.formatClock, 'function');
        for (const hour of [0, 12, 15]) {
            const date = new Date(Date.UTC(2026, 11, 9, hour - 2, 0));
            const result = f.formatClock(date.toISOString(), locale, { timeZone: 'Africa/Cairo' });
            assert.equal(result, new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: true }).format(date));
            assert.match(result, language === 'ar' ? /[صم]/ : /AM|PM/);
        }
        assert.match(f.formatClock('2026-12-09T15:00:00Z', 'en-GB', { timeZone: 'UTC' }), /3:00\s*pm/i, 'a locale whose default is 24-hour must still use 12-hour time');
    });
    test(`opening-hour display is 12-hour without modifying the stored clock value (${language})`, () => {
        const f = formatters();
        assert.equal(typeof f.formatClockTime, 'function');
        const values = ['00:00', '12:00', '15:30'];
        for (const value of values) {
            assert.match(f.formatClockTime(value, locale), language === 'ar' ? /[صم]/ : /AM|PM/);
        }
        assert.deepEqual(values, ['00:00', '12:00', '15:30']);
    });
    test(`actual peak chart ticks and tooltip use identical 12-hour Cairo bucket labels (${language})`, () => {
        const hourly = [{ hour: 0, count: 1 }, { hour: 12, count: 2 }, { hour: 15, count: 4 }];
        const page = componentHarness(new URL('../features/analytics/Analytics.tsx', import.meta.url), deps, ['7d', '', '', false, { timezone: 'Africa/Cairo', peakTimes: { hourly } }, { bestSellers: [] }, {}]);
        const chart = elements(page.render()).find(element => element.props?.data === hourly);
        assert(chart, 'actual numeric peak chart must be exercised');
        const axis = elements(chart).find(element => element.props?.dataKey === 'hour');
        const tooltip = elements(chart).find(element => element.props?.cursor && element.props?.formatter);
        assert.equal(typeof tooltip.props.labelFormatter, 'function', 'tooltip must not expose raw 24-hour bucket numbers');
        const expected = language === 'ar' ? ['12 ص', '12 م', '3 م'] : ['12 AM', '12 PM', '3 PM'];
        hourly.forEach((bucket, index) => {
            assert.equal(axis.props.tickFormatter(bucket.hour), expected[index]);
            assert.equal(tooltip.props.labelFormatter(bucket.hour), expected[index]);
        });
        assert.deepEqual(hourly, [{ hour: 0, count: 1 }, { hour: 12, count: 2 }, { hour: 15, count: 4 }]);
    });
    test(`actual order placement, history and printed invoice retain localized 12-hour timestamps (${language})`, () => {
        const timestamps = [0, 12, 15].map(hour => new Date(2026, 11, 9, hour, 0).toISOString());
        const order = { id: 'qa-order', orderNumber: 'QA-1', status: 'PENDING', createdAt: timestamps[2], items: [], subtotal: 0, total: 0, deliveryFee: 0, store: { name: 'QA' }, statusHistory: timestamps.map(timestamp => ({ timestamp, status: 'PENDING' })) };
        const page = componentHarness(new URL('../features/orders/OrderDetail.tsx', import.meta.url), deps, [order, false, false]);
        const view = page.render();
        const clocks = elements(view).filter(element => element.type === 'span' && element.props.className === 'text-xs text-slate-500 whitespace-nowrap');
        assert.equal(clocks.length, 3);
        timestamps.forEach((value, index) => assert.equal(clocks[index].props.children, new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(value))));
        const html = renderToStaticMarkup(view);
        assert(html.includes(new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).format(new Date(timestamps[2]))));
        assert(html.includes(new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(timestamps[2]))));
    });
    test(`order list shows a date and 12-hour placement time on desktop and mobile (${language})`, () => {
        const f = formatters();
        const page = componentHarness(new URL('../features/orders/components/OrderResults.tsx', import.meta.url), {
            'react-i18next': deps['react-i18next'],
            '../../../contexts/LanguageContext': deps['../../contexts/LanguageContext'],
            '../../../utils/time-format': f,
            'react-router-dom': { Link: 'a' },
        });
        for (const hour of [0, 12, 15]) {
            const createdAt = new Date(2026, 11, 17, hour, 5).toISOString();
            const view = page.render({ orders: [{ id: 'qa', status: 'pending', createdAt }], loading: false });
            const clocks = elements(view).filter(element => element.type === 'time');
            assert.equal(clocks.length, 2);
            for (const clock of clocks) {
                assert.equal(clock.props.dateTime, createdAt);
                const html = renderToStaticMarkup(clock);
                assert(html.includes(new Date(createdAt).toLocaleDateString(locale, { numberingSystem: 'latn', month: 'short', day: 'numeric', year: 'numeric' })));
                assert(html.includes(f.formatClock(createdAt, locale)));
                assert.match(html, language === 'ar' ? /[صم]/ : /AM|PM/);
            }
        }
    });
    test(`notification time follows the dashboard language and 12-hour preference (${language})`, () => {
        const timestamp = new Date(2026, 11, 9, 15, 0).toISOString();
        const page = componentHarness(new URL('../features/notification/pages/NotificationPage.tsx', import.meta.url), {
            ...deps,
            '../../../contexts/LanguageContext': deps['../../contexts/LanguageContext'],
            '../../../contexts/AuthContext': deps['../../contexts/AuthContext'],
            '../../../utils/time-format': formatters(),
            '../dispatch-notification-content': formatters('../features/notification/dispatch-notification-content.ts'),
            '../context/NotificationContext': { useNotification: () => ({ notifications: [{ id: 'n', title: 'QA', message: 'QA', createdAt: timestamp }], loading: false, markAsRead() {}, fetchNotifications() {} }) },
        }, [], 'NotificationPage');
        const html = renderToStaticMarkup(page.render());
        assert(html.includes(new Intl.DateTimeFormat(locale, { numberingSystem: 'latn', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(timestamp))));
    });
}
