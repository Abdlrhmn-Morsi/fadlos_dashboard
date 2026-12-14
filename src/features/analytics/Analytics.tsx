import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
    MapPin,
    Clock,
    SlidersHorizontal,
    AlertCircle,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
    fetchOrderStats,
    fetchProductMerchantStats,
    fetchCustomerAnalytics,
} from './api/analytics.api';
import { branchesApi } from '../branches/api/branches.api';
import { Branch } from '../../types/branch';
import { useCache } from '../../contexts/CacheContext';
import { formatHourBucket } from '../../utils/time-format';

const Analytics: React.FC = () => {
    const { t } = useTranslation(['analytics', 'common', 'dashboard', 'orders']);
    const { isDark } = useTheme();
    const { isRTL } = useLanguage();
    const [period, setPeriod] = useState('7d');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [orderStats, setOrderStats] = useState<any>(null);
    const [merchantStats, setMerchantStats] = useState<any>(null);
    const [customerStats, setCustomerStats] = useState<any>(null);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [selectedBranchId, setSelectedBranchId] = useState<string>('');
    const { getCache, setCache } = useCache();
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const loadBranches = async () => {
            const cacheKey = 'store-branches';
            const cachedBranches = getCache<Branch[]>(cacheKey);
            if (cachedBranches) {
                setBranches(cachedBranches);
                return;
            }
            try {
                const data = await branchesApi.findAllByStore();
                setBranches(data);
                setCache(cacheKey, data);
            } catch (err) {
                console.error(err);
            }
        };
        loadBranches();
    }, [getCache, setCache]);

    useEffect(() => {
        let active = true;
        const loadStats = async () => {
            // Only fetch if not custom OR if both dates are set for custom
            if (period === 'custom' && (!startDate || !endDate || startDate > endDate)) return;

            const rangeStart = period === 'custom' ? startDate : undefined;
            const rangeEnd = period === 'custom' ? endDate : undefined;
            const cacheParams = {
                period,
                startDate: rangeStart,
                endDate: rangeEnd,
                branchId: selectedBranchId,
            };
            const cacheKey = 'analytics-stats';

            setFailed(false);

            // Check cache
            const cachedData = getCache<any>(cacheKey, cacheParams);
            if (cachedData) {
                setOrderStats(cachedData.orders);
                setMerchantStats(cachedData.merchant);
                setCustomerStats(cachedData.customers);
                setLoading(false);
                return;
            }

            setLoading(true);
            try {
                const branchFilter = selectedBranchId || undefined;
                const [orders, merchant, customers] = await Promise.all([
                    fetchOrderStats(period, rangeStart, rangeEnd, branchFilter),
                    fetchProductMerchantStats(rangeStart, rangeEnd, branchFilter),
                    fetchCustomerAnalytics(
                        period === 'all' ? '30d' : period,
                        rangeStart,
                        rangeEnd,
                        branchFilter,
                    ),
                ]);
                if (!active) return;
                setOrderStats(orders);
                setMerchantStats(merchant);
                setCustomerStats(customers);

                // Update cache
                setCache(cacheKey, { orders, merchant, customers }, cacheParams);
            } catch (err) {
                console.error('Failed to load analytics:', err);
                if (active) setFailed(true);
            } finally {
                if (active) setLoading(false);
            }
        };
        loadStats();
        return () => {
            active = false;
        };
    }, [period, startDate, endDate, selectedBranchId, getCache, setCache, retry]);

    const locale = isRTL ? 'ar-EG' : 'en-US';
    const number = (value: number | string = 0) =>
        Number(value || 0).toLocaleString(locale, { numberingSystem: 'latn' });
    const gridColor = isDark ? '#34415a' : '#dfe5e7';
    const textColor = isDark ? '#b3c0d5' : '#53627b';
    const chartColor = isDark ? '#a6bbff' : '#3155d9';
    const tooltipStyle = {
        background: 'var(--work-surface)',
        border: '1px solid var(--work-line)',
        borderRadius: 8,
        color: 'var(--work-ink)',
        fontSize: 12,
    };
    const periods = [
        { id: 'today', label: t('today') },
        { id: '7d', label: t('last_7_days') },
        { id: '30d', label: t('last_30_days') },
        { id: 'this_month', label: t('this_month') },
        { id: 'all', label: t('all_time') },
        { id: 'custom', label: t('custom') },
    ];
    const customIncomplete = period === 'custom' && (!startDate || !endDate || startDate > endDate);
    const chartData = orderStats?.chartData || [];
    const hourly = orderStats?.peakTimes?.hourly || [];
    const productScope = period === 'custom' ? t('selectedDates') : t('all_time');
    const growth = (value: number | undefined) =>
        value === undefined ? null : (
            <span className={`analytics-change ${value < 0 ? 'is-negative' : ''}`}>
                {value < 0 ? (
                    <ArrowDownRight size={14} aria-hidden="true" />
                ) : (
                    <ArrowUpRight size={14} aria-hidden="true" />
                )}
                <bdi dir="ltr">
                    {value < 0 ? '−' : '+'}
                    {Math.abs(value).toFixed(1)}%
                </bdi>
                <span>{t('previousPeriod')}</span>
            </span>
        );
    const dayLabel = (label: string) => {
        const parts = String(label).split('-');
        return parts.length === 3 ? Number(parts[2]).toString() : String(label);
    };
    const fullDayLabel = (label: string) =>
        /^\d{4}-\d{2}-\d{2}$/.test(String(label))
            ? new Date(`${label}T12:00:00Z`).toLocaleDateString(locale, {
                  numberingSystem: 'latn',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
              })
            : String(label);
    const geoRows = (rows: any[]) =>
        rows.length ? (
            rows.map((area, index) => (
                <li key={area.id || index} className="analytics-geo-row">
                    <div>
                        <strong>{isRTL ? area.ar || area.en : area.en || area.ar}</strong>
                        <span>
                            {number(area.total)} {t('ordersCount')}
                        </span>
                    </div>
                    <div className="analytics-geo-states">
                        <span>
                            {t('dashboard:status.delivered')} <b>{number(area.delivered)}</b>
                        </span>
                        <span>
                            {t('dashboard:status.returned')} <b>{number(area.returned)}</b>
                        </span>
                        <span>
                            {t('dashboard:status.cancelled')} <b>{number(area.cancelled)}</b>
                        </span>
                    </div>
                </li>
            ))
        ) : (
            <li className="analytics-empty">{t('common:noData')}</li>
        );

    if (loading && !orderStats) return <LoadingSkeleton />;

    return (
        <div className="workspace-page analytics-page">
            <header className="analytics-heading">
                <div>
                    <p className="analytics-eyebrow">{t('businessOverview')}</p>
                    <h1 className="workspace-page-title">{t('analytics')}</h1>
                    <p>{t('performanceSummary')}</p>
                </div>
                {orderStats?.timezone && (
                    <span className="analytics-timezone">
                        <Clock size={14} aria-hidden="true" />
                        {t('businessTimezone')}: <bdi dir="ltr">{orderStats.timezone}</bdi>
                    </span>
                )}
            </header>

            <div className="workspace-panel analytics-toolbar">
                <div className="analytics-filter-main">
                    <div
                        className="analytics-periods"
                        role="group"
                        aria-label={t('reportingPeriod')}
                    >
                        {periods.map((p) => (
                            <button
                                type="button"
                                key={p.id}
                                aria-label={p.label}
                                aria-pressed={period === p.id}
                                onClick={() => {
                                    setPeriod(p.id);
                                    if (p.id !== 'custom') {
                                        setStartDate('');
                                        setEndDate('');
                                    }
                                }}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    {branches.length > 0 && (
                        <label className="analytics-branch-filter">
                            <MapPin size={16} aria-hidden="true" />
                            <span className="sr-only">{t('orders:allBranches')}</span>
                            <select
                                className="workspace-select"
                                value={selectedBranchId}
                                onChange={(e) => setSelectedBranchId(e.target.value)}
                                aria-label={t('orders:allBranches')}
                            >
                                <option value="">{t('orders:allBranches')}</option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>
                                        {[
                                            isRTL
                                                ? branch.town?.arName || branch.town?.enName
                                                : branch.town?.enName || branch.town?.arName,
                                            isRTL
                                                ? branch.place?.arName || branch.place?.enName
                                                : branch.place?.enName || branch.place?.arName,
                                            isRTL
                                                ? branch.addressAr || branch.addressEn
                                                : branch.addressEn || branch.addressAr,
                                        ]
                                            .filter(Boolean)
                                            .join(' - ')}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                </div>
                {period === 'custom' && (
                    <div className="analytics-dates">
                        <SlidersHorizontal size={16} aria-hidden="true" />
                        <label>
                            {t('common:from')}
                            <input
                                className="workspace-input"
                                type="date"
                                value={startDate}
                                max={endDate || undefined}
                                onChange={(e) => setStartDate(e.target.value)}
                                aria-label={t('common:workspace.startDate')}
                            />
                        </label>
                        <label>
                            {t('common:to')}
                            <input
                                className="workspace-input"
                                type="date"
                                value={endDate}
                                min={startDate || undefined}
                                onChange={(e) => setEndDate(e.target.value)}
                                aria-label={t('common:workspace.endDate')}
                            />
                        </label>
                        {customIncomplete && <p role="status">{t('chooseDates')}</p>}
                    </div>
                )}
            </div>
            {failed && (
                <div className="analytics-error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <p>{t('loadFailed')}</p>
                    <button type="button" onClick={() => setRetry((v) => v + 1)}>
                        {t('retry')}
                    </button>
                </div>
            )}
            <p className="sr-only" role="status">
                {loading ? t('common:loading') : ''}
            </p>

            {!failed && !customIncomplete && orderStats && (
                <div className="analytics-content" aria-busy={loading}>
                    <div className="workspace-panel analytics-metrics">
                        {[
                            {
                                title: t('revenue'),
                                value: orderStats?.totalRevenue,
                                currency: true,
                                change: orderStats?.comparison?.revenueGrowth,
                            },
                            {
                                title: t('orders:confirmedRevenue'),
                                value: orderStats?.confirmedRevenue,
                                currency: true,
                            },
                            {
                                title: t('orders:pendingRevenue'),
                                value: orderStats?.pendingRevenue,
                                currency: true,
                            },
                            {
                                title: t('totalOrdersCount'),
                                value: orderStats?.totalOrders,
                                change: orderStats?.comparison?.ordersGrowth,
                            },
                        ].map((metric) => (
                            <div className="analytics-metric" key={metric.title}>
                                <p>{metric.title}</p>
                                <div className="analytics-value">
                                    <bdi>{number(metric.value)}</bdi>
                                    {metric.currency && <span>{t('common:storeCurrency')}</span>}
                                </div>
                                {growth(metric.change)}
                            </div>
                        ))}
                    </div>

                    <div className="analytics-chart-grid">
                        <section className="workspace-panel analytics-panel">
                            <div className="analytics-panel-heading">
                                <div>
                                    <h2>{t('revenueTrend')}</h2>
                                    <p>
                                        {period === 'today'
                                            ? t('hourly_breakdown')
                                            : t('daily_performance')}
                                    </p>
                                </div>
                                <span className="analytics-unit">{t('common:storeCurrency')}</span>
                            </div>
                            <div className="analytics-chart">
                                <ResponsiveContainer
                                    initialDimension={{ width: 320, height: 260 }}
                                    width="100%"
                                    height="100%"
                                >
                                    <AreaChart
                                        data={chartData}
                                        accessibilityLayer
                                        margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                                    >
                                        <defs>
                                            <linearGradient
                                                id="businessAnalyticsRevenue"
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
                                            dataKey="label"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: textColor, fontSize: 11 }}
                                            minTickGap={24}
                                            dy={8}
                                            reversed={isRTL}
                                            tickFormatter={dayLabel}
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
                                            labelFormatter={fullDayLabel}
                                            formatter={(value: any) => [
                                                `${number(value)} ${t('common:storeCurrency')}`,
                                                t('revenue'),
                                            ]}
                                        />
                                        <Area
                                            type="linear"
                                            dataKey="revenue"
                                            name={t('revenue')}
                                            stroke={chartColor}
                                            strokeWidth={2.5}
                                            fill="url(#businessAnalyticsRevenue)"
                                            isAnimationActive={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                            <details className="analytics-data">
                                <summary>{t('viewChartData')}</summary>
                                <div className="analytics-data-scroll">
                                    <table>
                                        <caption className="sr-only">{t('revenueTrend')}</caption>
                                        <thead>
                                            <tr>
                                                <th scope="col">{t('common:date')}</th>
                                                <th scope="col">{t('revenue')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {chartData.map((row: any, i: number) => (
                                                <tr key={i}>
                                                    <th scope="row">{fullDayLabel(row.label)}</th>
                                                    <td>
                                                        {number(row.revenue)}{' '}
                                                        {t('common:storeCurrency')}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {!chartData.length && <p>{t('common:noData')}</p>}
                                </div>
                            </details>
                        </section>
                        <section className="workspace-panel analytics-panel">
                            <div className="analytics-panel-heading">
                                <div>
                                    <h2>{t('peakTimes')}</h2>
                                    <p>
                                        {t('orderDistribution')}
                                        {orderStats?.timezone && (
                                            <>
                                                {' '}
                                                · <bdi dir="ltr">{orderStats.timezone}</bdi>
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>
                            <div className="analytics-chart">
                                <ResponsiveContainer
                                    initialDimension={{ width: 320, height: 260 }}
                                    width="100%"
                                    height="100%"
                                >
                                    <BarChart
                                        data={hourly}
                                        accessibilityLayer
                                        margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 5"
                                            vertical={false}
                                            stroke={gridColor}
                                        />
                                        <XAxis
                                            dataKey="hour"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: textColor, fontSize: 10 }}
                                            minTickGap={18}
                                            dy={8}
                                            reversed={isRTL}
                                            tickFormatter={(hour) => formatHourBucket(hour, locale)}
                                        />
                                        <YAxis
                                            width={32}
                                            allowDecimals={false}
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: textColor, fontSize: 11 }}
                                            orientation={isRTL ? 'right' : 'left'}
                                            tickFormatter={number}
                                        />
                                        <Tooltip
                                            cursor={{ fill: 'var(--work-soft)' }}
                                            contentStyle={tooltipStyle}
                                            itemStyle={{ color: 'var(--work-ink)' }}
                                            labelFormatter={(hour) =>
                                                formatHourBucket(hour, locale)
                                            }
                                            formatter={(value: any) => [
                                                number(value),
                                                t('ordersCount'),
                                            ]}
                                        />
                                        <Bar
                                            dataKey="count"
                                            name={t('ordersCount')}
                                            fill={chartColor}
                                            maxBarSize={20}
                                            radius={[3, 3, 0, 0]}
                                            isAnimationActive={false}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <details className="analytics-data">
                                <summary>{t('viewChartData')}</summary>
                                <div className="analytics-data-scroll">
                                    <table>
                                        <caption className="sr-only">{t('peakTimes')}</caption>
                                        <thead>
                                            <tr>
                                                <th scope="col">{t('hour')}</th>
                                                <th scope="col">{t('ordersCount')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {hourly.map((row: any) => (
                                                <tr key={row.hour}>
                                                    <th scope="row">
                                                        {formatHourBucket(row.hour, locale)}
                                                    </th>
                                                    <td>{number(row.count)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {!hourly.length && <p>{t('common:noData')}</p>}
                                </div>
                            </details>
                        </section>
                    </div>

                    <div className="analytics-detail-grid">
                        <section className="workspace-panel analytics-panel">
                            <div className="analytics-panel-heading">
                                <div>
                                    <h2>{t('topProducts')}</h2>
                                    <p>
                                        {productScope} · {t('rankedByUnits')}
                                    </p>
                                </div>
                            </div>
                            <ol className="analytics-products">
                                {(merchantStats?.bestSellers || [])
                                    .slice(0, 10)
                                    .map((product: any, index: number) => (
                                        <li key={product.id}>
                                            <span className="analytics-rank">
                                                <bdi dir="ltr">
                                                    {String(index + 1).padStart(2, '0')}
                                                </bdi>
                                            </span>
                                            {product.coverImage && (
                                                <img
                                                    src={product.coverImage}
                                                    alt=""
                                                    loading="lazy"
                                                />
                                            )}
                                            <div>
                                                <h3>
                                                    {isRTL
                                                        ? product.nameAr || product.name
                                                        : product.name}
                                                </h3>
                                                <p>
                                                    {number(product.totalSold)}{' '}
                                                    {t('common:unitsSold')}
                                                </p>
                                            </div>
                                            <span className="analytics-price">
                                                {number(product.price)}{' '}
                                                <small>{t('common:storeCurrency')}</small>
                                            </span>
                                        </li>
                                    ))}
                            </ol>
                            {!merchantStats?.bestSellers?.length && (
                                <p className="analytics-empty">{t('noProducts')}</p>
                            )}
                            <div className="analytics-inventory">
                                <h3>
                                    <AlertCircle size={15} aria-hidden="true" />
                                    {t('inventoryAlerts')}
                                </h3>
                                <dl>
                                    <div>
                                        <dt>{t('outOfStock')}</dt>
                                        <dd>{number(merchantStats?.outOfStock?.length)}</dd>
                                    </div>
                                    <div>
                                        <dt>
                                            {t('lowStock')} <small>{t('lessThanFive')}</small>
                                        </dt>
                                        <dd>{number(merchantStats?.lowStock?.length)}</dd>
                                    </div>
                                </dl>
                            </div>
                        </section>
                        <section className="workspace-panel analytics-panel">
                            <div className="analytics-panel-heading">
                                <div>
                                    <h2>{t('orders:status')}</h2>
                                    <p>{t('selectedOrderPeriod')}</p>
                                </div>
                                <span className="analytics-unit">
                                    {number(orderStats?.totalOrders)}
                                </span>
                            </div>
                            <dl className="analytics-distribution">
                                {[
                                    ['pending', 'var(--analytics-gold)'],
                                    ['confirmed', chartColor],
                                    ['preparing', chartColor],
                                    ['ready', chartColor],
                                    ['driver_assigned', chartColor],
                                    ['out_for_delivery', 'var(--analytics-gold)'],
                                    ['delivered', 'var(--analytics-mint)'],
                                    ['cancelled', 'var(--work-danger)'],
                                    ['returned', textColor],
                                ].map(([status, color]) => {
                                    const count = orderStats?.statusCounts?.[status] || 0;
                                    const percentage = Math.min(
                                        100,
                                        (count / (orderStats?.totalOrders || 1)) * 100,
                                    );
                                    return (
                                        <div key={status}>
                                            <dt>{t(`dashboard:status.${status}`)}</dt>
                                            <dd>{number(count)}</dd>
                                            <div className="analytics-track" aria-hidden="true">
                                                <span
                                                    style={{
                                                        width: `${percentage}%`,
                                                        background: color,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </dl>
                        </section>
                    </div>

                    <section className="workspace-panel analytics-panel">
                        <div className="analytics-panel-heading">
                            <div>
                                <h2>{t('customerInsights')}</h2>
                                <p>
                                    {period === 'all'
                                        ? t('customerLast30Days')
                                        : t('selectedCustomerPeriod')}
                                </p>
                            </div>
                            <span className="analytics-unit">
                                {number(customerStats?.totalClients)} {t('totalClients')}
                            </span>
                        </div>
                        <dl className="analytics-customer-metrics">
                            {[
                                [
                                    t('avgOrdersPerCustomer'),
                                    Number(customerStats?.averageOrdersPerCustomer || 0).toFixed(1),
                                ],
                                [t('newCustomers'), number(customerStats?.newClients)],
                                [t('returningCustomers'), number(customerStats?.returningClients)],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd>{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <h3 className="analytics-subheading">{t('segments')}</h3>
                        <div className="analytics-segments">
                            {[
                                {
                                    label: t('vipClients'),
                                    desc: t('vipDescription'),
                                    value: customerStats?.vipClients || 0,
                                },
                                {
                                    label: t('regularClients'),
                                    desc: t('regularDescription'),
                                    value: customerStats?.regularClients || 0,
                                },
                                {
                                    label: t('newClients'),
                                    desc: t('newDescription'),
                                    value: customerStats?.newClients || 0,
                                },
                            ].map((segment) => (
                                <div key={segment.label}>
                                    <div>
                                        <strong>{segment.label}</strong>
                                        <span>{number(segment.value)}</span>
                                    </div>
                                    <p>{segment.desc}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="workspace-panel analytics-panel">
                        <div className="analytics-panel-heading">
                            <h2>{t('geoPerformance')}</h2>
                            <p>{t('geoOrderDistribution')}</p>
                        </div>
                        <div className="analytics-geo-grid">
                            <div>
                                <h3>{t('topTowns')}</h3>
                                <ul>{geoRows(orderStats?.geoPerformance?.topTowns || [])}</ul>
                            </div>
                            <div>
                                <h3>{t('topPlaces')}</h3>
                                <ul>{geoRows(orderStats?.geoPerformance?.topPlaces || [])}</ul>
                            </div>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
};
export default Analytics;
