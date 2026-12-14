import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
} from 'recharts';
import {
    ArrowUpRight,
    ArrowDownRight,
    Clock,
    RefreshCw,
    AlertCircle,
    ArrowRight,
} from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { fetchSubscriptionAnalytics, fetchSystemAnalytics } from '../api/analytics.api';
import { formatCalendarDate, formatCalendarMonth } from '../../../utils/calendar-labels';

const PLAN_COLORS: Record<string, string> = {
    free: 'var(--analytics-mint)',
    pro: 'var(--analytics-cobalt)',
    premium: 'var(--analytics-gold)',
};
const CYCLE_COLORS: Record<string, string> = {
    monthly: 'var(--analytics-cobalt)',
    yearly: 'var(--analytics-mint)',
    '1_months': 'var(--analytics-cobalt)',
    '3_months': 'var(--analytics-mint)',
    '6_months': 'var(--analytics-gold)',
    '12_months': 'var(--analytics-slate)',
};

const AdminAnalytics: React.FC = () => {
    const { t } = useTranslation(['dashboard', 'common', 'analytics']);
    const { isDark } = useTheme();
    const { isRTL } = useLanguage();
    const [loading, setLoading] = useState(true);
    const [subData, setSubData] = useState<any>(null);
    const [sysData, setSysData] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'subscriptions' | 'system'>('subscriptions');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        const load = async () => {
            if (startDate && endDate && startDate > endDate) return;
            setLoading(true);
            setFailed(false);
            try {
                const [sub, sys] = await Promise.all([
                    fetchSubscriptionAnalytics(startDate, endDate),
                    fetchSystemAnalytics(startDate, endDate),
                ]);
                if (!active) return;
                setSubData(sub);
                setSysData(sys);
            } catch (err) {
                console.error('Failed to load admin analytics:', err);
                if (active) setFailed(true);
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => {
            active = false;
        };
    }, [startDate, endDate, retry]);

    const invalidRange = !!(startDate && endDate && startDate > endDate);
    const locale = isRTL ? 'ar-EG' : 'en-US';
    const number = (value: number | string = 0) =>
        Number(value || 0).toLocaleString(locale, { numberingSystem: 'latn' });
    const gridColor = isDark ? '#34415a' : '#dfe5e7';
    const textColor = isDark ? '#b3c0d5' : '#53627b';
    const chartColor = isDark ? '#a6bbff' : '#3155d9';
    const seriesColors = [
        chartColor,
        isDark ? '#e7c65b' : '#947317',
        isDark ? '#83c6a0' : '#36714d',
    ];
    const tooltipStyle = {
        background: 'var(--work-surface)',
        border: '1px solid var(--work-line)',
        borderRadius: 8,
        color: 'var(--work-ink)',
        fontSize: 12,
    };
    const formatDate = (dateStr: string) => formatCalendarDate(dateStr, locale);
    const getDateRangeLabel = () => {
        if (!startDate && !endDate) return t('dashboard:allTime');
        if (startDate && endDate)
            return `${t('common:from')} ${formatDate(startDate)} ${t('common:to')} ${formatDate(endDate)}`;
        return startDate
            ? `${t('common:from')} ${formatDate(startDate)}`
            : `${t('common:to')} ${formatDate(endDate)}`;
    };
    const distribution = (
        rows: { key: string; label: string; count: number; color: string }[],
        total: number,
    ) =>
        !total || !rows.length ? (
            <p role="status" className="analytics-empty">
                {t('common:noData')}
            </p>
        ) : (
            <dl className="analytics-distribution">
                {rows.map((row) => {
                    const pct = Math.min(100, (Math.max(0, Number(row.count) || 0) / total) * 100);
                    return (
                        <div key={row.key}>
                            <dt>
                                <i
                                    className="analytics-dot"
                                    style={{ background: row.color }}
                                    aria-hidden="true"
                                />
                                {row.label}
                            </dt>
                            <dd>
                                {number(row.count)} <small>({pct.toFixed(0)}%)</small>
                            </dd>
                            <div className="analytics-track" aria-hidden="true">
                                <span style={{ width: `${pct}%`, background: row.color }} />
                            </div>
                        </div>
                    );
                })}
            </dl>
        );
    const planRows = (subData?.planDistribution || []).map((row: any) => ({
        key: row.plan,
        label: t(`dashboard:plans.${String(row.plan).toUpperCase()}`, {
            defaultValue: row.plan,
        }),
        count: Number(row.count) || 0,
        color: PLAN_COLORS[String(row.plan).toLowerCase()] || 'var(--analytics-slate)',
    }));
    const cycleRows = (subData?.cycleDistribution || []).map((row: any) => ({
        key: row.billingCycle,
        label: t(`dashboard:${String(row.billingCycle).toLowerCase()}`, {
            defaultValue: row.billingCycle,
        }),
        count: Number(row.count) || 0,
        color: CYCLE_COLORS[String(row.billingCycle).toLowerCase()] || 'var(--analytics-slate)',
    }));
    const monthlyRevenue = subData?.monthlyRevenueTrend || [];
    const monthlyGrowth = sysData?.monthlyGrowth || [];

    if (loading && !subData && !sysData) return <LoadingSkeleton />;

    return (
        <div className="workspace-page analytics-page">
            <header className="analytics-heading">
                <div>
                    <p className="analytics-eyebrow">{t('analytics:platformOverview')}</p>
                    <h1 className="workspace-page-title">{t('dashboard:adminAnalytics')}</h1>
                    <p>{t('dashboard:adminAnalyticsDesc')}</p>
                </div>
                <span className="analytics-timezone">
                    <Clock size={14} aria-hidden="true" />
                    <bdi dir="ltr">Africa/Cairo</bdi>
                </span>
            </header>
            <div className="workspace-panel analytics-toolbar">
                <div className="analytics-filter-main">
                    <div
                        className="analytics-tabs"
                        role="group"
                        aria-label={t('dashboard:adminAnalytics')}
                    >
                        {(['subscriptions', 'system'] as const).map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                aria-pressed={activeTab === tab}
                                onClick={() => setActiveTab(tab)}
                            >
                                {t(
                                    tab === 'subscriptions'
                                        ? 'dashboard:subscriptionAnalytics'
                                        : 'dashboard:systemAnalytics',
                                )}
                            </button>
                        ))}
                    </div>
                    <div className="analytics-dates">
                        <label>
                            {t('common:from')}
                            <input
                                type="date"
                                className="workspace-input"
                                value={startDate}
                                max={endDate || undefined}
                                onChange={(e) => setStartDate(e.target.value)}
                                aria-label={t('common:workspace.startDate')}
                            />
                        </label>
                        <label>
                            {t('common:to')}
                            <input
                                type="date"
                                className="workspace-input"
                                value={endDate}
                                min={startDate || undefined}
                                onChange={(e) => setEndDate(e.target.value)}
                                aria-label={t('common:workspace.endDate')}
                            />
                        </label>
                        {(startDate || endDate) && (
                            <button
                                type="button"
                                className="analytics-reset"
                                onClick={() => {
                                    setStartDate('');
                                    setEndDate('');
                                }}
                            >
                                <RefreshCw size={14} aria-hidden="true" />
                                {t('analytics:resetDates')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
            {invalidRange && <p role="status">{t('analytics:chooseDates')}</p>}
            {failed && (
                <div className="analytics-error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <p>{t('analytics:loadFailed')}</p>
                    <button type="button" onClick={() => setRetry((v) => v + 1)}>
                        {t('analytics:retry')}
                    </button>
                </div>
            )}
            <p role="status" className="sr-only">
                {loading ? t('common:loading') : ''}
            </p>

            <div className="analytics-content" aria-busy={loading}>
                {!failed && !invalidRange && activeTab === 'subscriptions' && subData && (
                    <>
                        <div className="workspace-panel analytics-metrics">
                            <div className="analytics-metric">
                                <p>{t('dashboard:totalSystemProfit')}</p>
                                <div className="analytics-value">
                                    <bdi>{number(subData.totalSystemProfit)}</bdi>
                                    <span>{t('common:systemCurrency')}</span>
                                </div>
                                <small>{getDateRangeLabel()}</small>
                            </div>
                            <div className="analytics-metric">
                                <p>{t('dashboard:thisMonthRevenue')}</p>
                                <div className="analytics-value">
                                    <bdi>{number(subData.thisMonthRevenue)}</bdi>
                                    <span>{t('common:systemCurrency')}</span>
                                </div>
                                <span
                                    className={`analytics-change ${subData.revenueGrowth < 0 ? 'is-negative' : ''}`}
                                >
                                    {subData.revenueGrowth < 0 ? (
                                        <ArrowDownRight size={14} aria-hidden="true" />
                                    ) : (
                                        <ArrowUpRight size={14} aria-hidden="true" />
                                    )}
                                    <bdi dir="ltr">
                                        {subData.revenueGrowth < 0 ? '−' : '+'}
                                        {Math.abs(subData.revenueGrowth || 0).toFixed(1)}%
                                    </bdi>{' '}
                                    {t('dashboard:vsLastMonth')}
                                </span>
                                <details className="analytics-scope">
                                    <summary>{t('analytics:currentMonth')}</summary>
                                    <p>{t('dashboard:currentCairoMonthScope')}</p>
                                </details>
                            </div>
                            <div className="analytics-metric">
                                <p>{t('dashboard:activeSubscriptions')}</p>
                                <div className="analytics-value">
                                    {number(subData.totalActiveSubscriptions)}
                                </div>
                                <small>
                                    +{number(subData.newSubscriptionsThisMonth)}{' '}
                                    {subData.isFiltered
                                        ? t('common:newInPeriod')
                                        : t('dashboard:newThisMonth')}
                                </small>
                                <span className="analytics-scope-label">
                                    {t('analytics:currentState')}
                                </span>
                            </div>
                            <div className="analytics-metric">
                                <p>{t('dashboard:monthlyTransactions')}</p>
                                <div className="analytics-value">
                                    {number(subData.thisMonthTransactions)}
                                </div>
                                <small>
                                    {t('dashboard:lastMonth')}:{' '}
                                    {number(subData.lastMonthTransactions)}
                                </small>
                                <details className="analytics-scope">
                                    <summary>{t('analytics:currentMonth')}</summary>
                                    <p>{t('dashboard:currentCairoMonthScope')}</p>
                                </details>
                            </div>
                        </div>
                        <div className="analytics-admin-charts">
                            <section className="workspace-panel analytics-panel">
                                <div className="analytics-panel-heading">
                                    <div>
                                        <h2>{t('dashboard:subscriptionRevenueTrend')}</h2>
                                        <p>{t('analytics:sixMonths')}</p>
                                    </div>
                                    <span className="analytics-unit">
                                        {t('common:systemCurrency')}
                                    </span>
                                </div>
                                <div className="analytics-chart analytics-chart-tall">
                                    <ResponsiveContainer
                                        initialDimension={{ width: 320, height: 280 }}
                                        width="100%"
                                        height="100%"
                                    >
                                        <AreaChart
                                            data={monthlyRevenue}
                                            accessibilityLayer
                                            margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                                        >
                                            <defs>
                                                <linearGradient
                                                    id="adminAnalyticsRevenue"
                                                    x1="0"
                                                    y1="0"
                                                    x2="0"
                                                    y2="1"
                                                >
                                                    <stop
                                                        offset="0%"
                                                        stopColor={chartColor}
                                                        stopOpacity={0.18}
                                                    />
                                                    <stop
                                                        offset="100%"
                                                        stopColor={chartColor}
                                                        stopOpacity={0.01}
                                                    />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid
                                                strokeDasharray="3 5"
                                                vertical={false}
                                                stroke={gridColor}
                                            />
                                            <XAxis
                                                dataKey="month"
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: textColor, fontSize: 11 }}
                                                dy={8}
                                                reversed={isRTL}
                                                tickFormatter={(val) =>
                                                    formatCalendarMonth(val, locale)
                                                }
                                            />
                                            <YAxis
                                                width={48}
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fill: textColor, fontSize: 11 }}
                                                orientation={isRTL ? 'right' : 'left'}
                                                tickFormatter={number}
                                            />
                                            <Tooltip
                                                contentStyle={tooltipStyle}
                                                itemStyle={{ color: 'var(--work-action)' }}
                                                labelFormatter={(val) =>
                                                    formatCalendarMonth(String(val), locale)
                                                }
                                                formatter={(value: any) => [
                                                    `${number(value)} ${t('common:systemCurrency')}`,
                                                    t('dashboard:revenue'),
                                                ]}
                                            />
                                            <Area
                                                type="linear"
                                                dataKey="revenue"
                                                name={t('dashboard:revenue')}
                                                stroke={chartColor}
                                                strokeWidth={2.5}
                                                fill="url(#adminAnalyticsRevenue)"
                                                isAnimationActive={false}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                                {!monthlyRevenue.some((row: any) => row.revenue > 0) && (
                                    <p className="analytics-zero-note">
                                        {t('analytics:noRevenue')}
                                    </p>
                                )}
                                <details className="analytics-data">
                                    <summary>{t('analytics:viewChartData')}</summary>
                                    <p>{t('dashboard:fixedSixCairoMonthsScope')}</p>
                                    <div className="analytics-data-scroll">
                                        <table>
                                            <caption className="sr-only">
                                                {t('dashboard:subscriptionRevenueTrend')}
                                            </caption>
                                            <thead>
                                                <tr>
                                                    <th scope="col">{t('analytics:month')}</th>
                                                    <th scope="col">{t('dashboard:revenue')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {monthlyRevenue.map((row: any) => (
                                                    <tr key={row.month}>
                                                        <th scope="row">
                                                            {formatCalendarMonth(row.month, locale)}
                                                        </th>
                                                        <td>
                                                            {number(row.revenue)}{' '}
                                                            {t('common:systemCurrency')}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </details>
                            </section>
                            <div className="analytics-distribution-stack">
                                <section className="workspace-panel analytics-panel">
                                    <div className="analytics-panel-heading">
                                        <h2>{t('dashboard:planDistribution')}</h2>
                                        <span className="analytics-scope-label">
                                            {getDateRangeLabel()}
                                        </span>
                                    </div>
                                    {distribution(
                                        planRows,
                                        planRows.reduce(
                                            (sum: number, row: any) => sum + row.count,
                                            0,
                                        ),
                                    )}
                                </section>
                                <section className="workspace-panel analytics-panel">
                                    <div className="analytics-panel-heading">
                                        <h2>{t('dashboard:cycleDistribution')}</h2>
                                        <span className="analytics-scope-label">
                                            {getDateRangeLabel()}
                                        </span>
                                    </div>
                                    {distribution(
                                        cycleRows,
                                        cycleRows.reduce(
                                            (sum: number, row: any) => sum + row.count,
                                            0,
                                        ),
                                    )}
                                </section>
                            </div>
                        </div>
                        <section className="workspace-panel analytics-billing">
                            <div className="analytics-panel-heading">
                                <div>
                                    <h2>{t('dashboard:recentBillings')}</h2>
                                    <p>{t('analytics:latestTransactions')}</p>
                                </div>
                                <Link to="/billing-transactions" className="analytics-text-link">
                                    {t('common:viewAll')}
                                    <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                            </div>
                            <WorkspaceTableScroll>
                                <table className="workspace-table">
                                    <caption className="sr-only">
                                        {t('dashboard:recentBillings')}
                                    </caption>
                                    <thead>
                                        <tr>
                                            {[
                                                'dashboard:storeName',
                                                'common:plan',
                                                'dashboard:billingCycle',
                                                'dashboard:amount',
                                                'common:date',
                                            ].map((key) => (
                                                <th scope="col" key={key}>
                                                    {t(key)}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(subData.recentBillings || []).map((bill: any) => (
                                            <tr key={bill.id}>
                                                <th scope="row">
                                                    {isRTL
                                                        ? bill.storeNameAr || bill.storeName
                                                        : bill.storeName}
                                                </th>
                                                <td>
                                                    <span
                                                        className="analytics-plan"
                                                        data-plan={String(bill.plan).toLowerCase()}
                                                    >
                                                        {t(
                                                            `dashboard:plans.${String(bill.plan).toUpperCase()}`,
                                                            { defaultValue: bill.plan },
                                                        )}
                                                    </span>
                                                </td>
                                                <td>
                                                    {bill.billingCycle
                                                        ? t(
                                                              `dashboard:${String(bill.billingCycle).toLowerCase()}`,
                                                              { defaultValue: bill.billingCycle },
                                                          )
                                                        : '—'}
                                                </td>
                                                <td>
                                                    <bdi>
                                                        {number(bill.amount)}{' '}
                                                        {t('common:systemCurrency')}
                                                    </bdi>
                                                </td>
                                                <td>
                                                    {new Date(bill.createdAt).toLocaleDateString(
                                                        locale,
                                                        {
                                                            numberingSystem: 'latn',
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric',
                                                            timeZone: 'Africa/Cairo',
                                                        },
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {!subData.recentBillings?.length && (
                                            <tr>
                                                <td colSpan={5} className="analytics-empty">
                                                    {t('common:noData')}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </WorkspaceTableScroll>
                        </section>
                    </>
                )}

                {!failed && !invalidRange && activeTab === 'system' && sysData && (
                    <>
                        <div className="analytics-section-line">
                            <h2>{t('analytics:platformOverview')}</h2>
                            <span>{getDateRangeLabel()}</span>
                        </div>
                        <dl className="workspace-panel analytics-system-totals">
                            {[
                                ['dashboard:platformUsers', sysData.totals?.users],
                                ['dashboard:totalStores', sysData.totals?.stores],
                                ['dashboard:totalOrders', sysData.totals?.orders],
                                ['dashboard:totalProducts', sysData.totals?.products],
                                ['dashboard:totalCustomers', sysData.totals?.customers],
                                ['dashboard:platformDrivers', sysData.totals?.drivers],
                                ['dashboard:totalTowns', sysData.totals?.towns],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt>{t(label)}</dt>
                                    <dd>{number(value)}</dd>
                                </div>
                            ))}
                        </dl>
                        <section className="workspace-panel analytics-panel">
                            <div className="analytics-panel-heading">
                                <div>
                                    <h2>{t('dashboard:platformGrowthTrend')}</h2>
                                    <p>{t('analytics:sixMonths')}</p>
                                </div>
                                <div className="analytics-legend">
                                    {['newUsers', 'newStores', 'newOrders'].map((key, i) => (
                                        <span key={key}>
                                            <i
                                                className="analytics-dot"
                                                style={{ background: seriesColors[i] }}
                                                aria-hidden="true"
                                            />
                                            {t(`dashboard:${key}`)}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div className="analytics-chart analytics-chart-tall">
                                <ResponsiveContainer
                                    initialDimension={{ width: 320, height: 280 }}
                                    width="100%"
                                    height="100%"
                                >
                                    <BarChart
                                        data={monthlyGrowth}
                                        accessibilityLayer
                                        margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 5"
                                            vertical={false}
                                            stroke={gridColor}
                                        />
                                        <XAxis
                                            dataKey="month"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: textColor, fontSize: 11 }}
                                            dy={8}
                                            reversed={isRTL}
                                            tickFormatter={(val) =>
                                                formatCalendarMonth(val, locale)
                                            }
                                        />
                                        <YAxis
                                            width={40}
                                            allowDecimals={false}
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: textColor, fontSize: 11 }}
                                            orientation={isRTL ? 'right' : 'left'}
                                            tickFormatter={number}
                                        />
                                        <Tooltip
                                            contentStyle={tooltipStyle}
                                            cursor={{ fill: 'var(--work-soft)' }}
                                            labelFormatter={(val) =>
                                                formatCalendarMonth(String(val), locale)
                                            }
                                            formatter={(value: any) => number(value)}
                                        />
                                        {['newUsers', 'newStores', 'newOrders'].map((key, i) => (
                                            <Bar
                                                key={key}
                                                dataKey={key}
                                                name={t(`dashboard:${key}`)}
                                                fill={seriesColors[i]}
                                                maxBarSize={24}
                                                radius={[3, 3, 0, 0]}
                                                isAnimationActive={false}
                                            />
                                        ))}
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <details className="analytics-data">
                                <summary>{t('analytics:viewChartData')}</summary>
                                <p>{t('dashboard:fixedSixCairoMonthsScope')}</p>
                                <div className="analytics-data-scroll">
                                    <table>
                                        <caption className="sr-only">
                                            {t('dashboard:platformGrowthTrend')}
                                        </caption>
                                        <thead>
                                            <tr>
                                                <th scope="col">{t('analytics:month')}</th>
                                                {['newUsers', 'newStores', 'newOrders'].map(
                                                    (key) => (
                                                        <th scope="col" key={key}>
                                                            {t(`dashboard:${key}`)}
                                                        </th>
                                                    ),
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {monthlyGrowth.map((row: any) => (
                                                <tr key={row.month}>
                                                    <th scope="row">
                                                        {formatCalendarMonth(row.month, locale)}
                                                    </th>
                                                    <td>{number(row.newUsers)}</td>
                                                    <td>{number(row.newStores)}</td>
                                                    <td>{number(row.newOrders)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </details>
                        </section>
                        <div className="analytics-chart-grid analytics-equal-grid">
                            <section className="workspace-panel analytics-panel">
                                <div className="analytics-panel-heading">
                                    <h2>{t('dashboard:storeStatusDistribution')}</h2>
                                </div>
                                {distribution(
                                    (sysData.storeStatusDistribution || []).map((row: any) => ({
                                        key: row.status,
                                        label: t(`dashboard:storeStatuses.${row.status}`, {
                                            defaultValue: t('common:unknown'),
                                        }),
                                        count: row.count,
                                        color:
                                            row.status === 'active'
                                                ? 'var(--analytics-mint)'
                                                : row.status === 'pending'
                                                  ? 'var(--analytics-gold)'
                                                  : 'var(--analytics-slate)',
                                    })),
                                    Number(sysData.totals?.stores) || 0,
                                )}
                            </section>
                            <section className="workspace-panel analytics-panel">
                                <div className="analytics-panel-heading">
                                    <h2>{t('dashboard:userRoleDistribution')}</h2>
                                </div>
                                {distribution(
                                    (sysData.userRoleDistribution || []).map(
                                        (row: any, i: number) => ({
                                            key: row.role,
                                            label: t(`dashboard:roles.${row.role}`, {
                                                defaultValue: t('common:unknown'),
                                            }),
                                            count: row.count,
                                            color: seriesColors[i % seriesColors.length],
                                        }),
                                    ),
                                    Number(sysData.totals?.users) || 0,
                                )}
                            </section>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
export default AdminAnalytics;
