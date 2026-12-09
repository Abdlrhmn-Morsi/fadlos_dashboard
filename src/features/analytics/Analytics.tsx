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
    LineChart,
    Line,
    Cell,
} from 'recharts';
import {
    TrendingUp,
    Users,
    ShoppingBag,
    DollarSign,
    ArrowUpRight,
    ArrowDownRight,
    Package,
    AlertCircle,
    Calendar,
    Users2,
    MapPin,
    Clock,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import {
    fetchOrderStats,
    fetchProductMerchantStats,
    fetchCustomerAnalytics,
} from './api/analytics.api';
import { branchesApi } from '../branches/api/branches.api';
import { Branch } from '../../types/branch';
import clsx from 'clsx';
import { useCache } from '../../contexts/CacheContext';

interface StatCardProps {
    title: string;
    value: string | number;
    subValue?: string;
    growth?: number;
    icon: any;
    color:
        'emerald' | 'blue' | 'orange' | 'amber' | 'rose' | 'indigo' | 'violet';
}

const StatCard: React.FC<StatCardProps> = ({
    title,
    value,
    subValue,
    growth,
    icon: Icon,
    color,
}) => {
    const { isRTL } = useLanguage();
    const { t } = useTranslation(['common', 'dashboard', 'analytics']);

    const colorClasses = {
        emerald:
            'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800',
        blue: 'bg-primary/5 text-primary dark:bg-primary dark:text-primary border-primary/20 dark:border-primary/20',
        orange: 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400 border-orange-100 dark:border-orange-800',
        amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 border-amber-100 dark:border-amber-800',
        rose: 'bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 border-rose-100 dark:border-rose-800',
        indigo: 'bg-primary/5 text-primary dark:bg-primary dark:text-primary border-primary/20 dark:border-primary/20',
        violet: 'bg-primary/5 text-primary dark:bg-primary dark:text-primary border-primary/20 dark:border-primary/20',
    };

    return (
        <div className="workspace-panel bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-none transition-all ">
            <div className="flex justify-between items-start mb-4">
                <div className={clsx('p-3 rounded-lg', colorClasses[color])}>
                    <Icon size={24} />
                </div>
                {growth !== undefined && (
                    <div
                        className={clsx(
                            'flex items-center gap-1 text-xs font-semibold px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700',
                            growth >= 0 ? 'text-emerald-500' : 'text-rose-500',
                            isRTL && 'flex-row-reverse',
                        )}
                    >
                        {growth >= 0 ? (
                            <ArrowUpRight size={14} />
                        ) : (
                            <ArrowDownRight size={14} />
                        )}
                        {Math.abs(growth).toFixed(1)}%
                    </div>
                )}
            </div>
            <div className={isRTL ? 'text-right' : 'text-left'}>
                <p className="text-slate-500 dark:text-slate-500 text-sm font-semibold   mb-1">
                    {title}
                </p>
                <h3 className="workspace-card-title text-3xl font-semibold text-slate-900 dark:text-slate-100">
                    {value}
                </h3>
                {subValue && (
                    <p className="text-xs text-slate-500 mt-2 font-medium">
                        {subValue}
                    </p>
                )}
            </div>
        </div>
    );
};

const Analytics: React.FC = () => {
    const { t } = useTranslation([
        'analytics',
        'common',
        'dashboard',
        'orders',
    ]);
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
            if (period === 'custom' && (!startDate || !endDate)) return;

            const rangeStart = period === 'custom' ? startDate : undefined;
            const rangeEnd = period === 'custom' ? endDate : undefined;
            const cacheParams = {
                period,
                startDate: rangeStart,
                endDate: rangeEnd,
                branchId: selectedBranchId,
            };
            const cacheKey = 'analytics-stats';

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
                setCache(
                    cacheKey,
                    { orders, merchant, customers },
                    cacheParams,
                );
            } catch (err) {
                console.error('Failed to load analytics:', err);
            } finally {
                if (active) setLoading(false);
            }
        };
        loadStats();
        return () => { active = false; };
    }, [period, startDate, endDate, selectedBranchId, getCache, setCache]);

    const gridColor = isDark ? '#1b263d' : '#eef2ef';
    const textColor = isDark ? '#53627b' : '#65738a';

    if (loading && !orderStats) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="workspace-page p-6 lg:p-10 space-y-10 animate-in fade-in duration-700">
            {/* Header & Period Selector */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div className={isRTL ? 'text-right' : 'text-left'}>
                    <h1 className="workspace-page-title text-4xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3">
                        <TrendingUp size={36} className="text-primary" />
                        {t('analytics')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-500 mt-2 font-medium">
                        {t('performanceSummary')}
                    </p>
                    {orderStats?.timezone && (
                        <p className="text-xs text-slate-500 mt-1">
                            {t('businessTimezone')}: <bdi dir="ltr">{orderStats.timezone}</bdi>
                        </p>
                    )}
                </div>

                <div className="analytics-controls flex flex-col items-end gap-3">
                    <div className="analytics-periods flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 w-fit">
                        {[
                            { id: 'today', label: t('today') },
                            { id: '7d', label: t('last_7_days') },
                            { id: '30d', label: t('last_30_days') },
                            { id: 'this_month', label: t('this_month') },
                            { id: 'all', label: t('all_time') },
                            { id: 'custom', label: t('custom') },
                        ].map((p) => (
                            <button
                                key={p.id}
                                onClick={() => {
                                    setPeriod(p.id);
                                    if (p.id !== 'custom') {
                                        setStartDate('');
                                        setEndDate('');
                                    }
                                }}
                                className={
                                    'workspace-button ' +
                                    (clsx(
                                        'px-4 py-2 text-[11px] font-semibold   transition-all',
                                        period === p.id
                                            ? 'bg-white dark:bg-slate-700 text-primary shadow-none'
                                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-500',
                                    ) || '')
                                }
                                aria-label={String(p.label)}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    {period === 'custom' && (
                        <div
                            className={clsx(
                                'analytics-custom-range flex items-center gap-3 animate-in slide-in-from-top-2 duration-300',
                                isRTL && 'flex-row-reverse',
                            )}
                        >
                            <div className="relative group">
                                <Calendar
                                    size={14}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors"
                                />
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) =>
                                        setStartDate(e.target.value)
                                    }
                                    className="workspace-input pl-9 pr-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                                    aria-label={String(
                                        t('common:workspace.startDate'),
                                    )}
                                />
                            </div>
                            <span className="text-slate-500 font-semibold">
                                →
                            </span>
                            <div className="relative group">
                                <Calendar
                                    size={14}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors"
                                />
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="workspace-input pl-9 pr-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                                    aria-label={String(
                                        t('common:workspace.endDate'),
                                    )}
                                />
                            </div>
                        </div>
                    )}

                    {/* Branch Filter */}
                    {branches.length > 0 && (
                        <div
                            className={clsx(
                                'analytics-branch-filter flex items-center gap-2',
                                isRTL && 'flex-row-reverse',
                            )}
                        >
                            <MapPin size={14} className="text-slate-500" />
                            <select
                                value={selectedBranchId}
                                onChange={(e) =>
                                    setSelectedBranchId(e.target.value)
                                }
                                className="workspace-select px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all min-w-[160px]"
                                aria-label={String(t('orders:allBranches'))}
                            >
                                <option value="">
                                    {t('orders:allBranches')}
                                </option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>
                                        {isRTL
                                            ? [
                                                  branch.town?.arName ||
                                                      branch.town?.enName,
                                                  branch.place?.arName ||
                                                      branch.place?.enName,
                                                  branch.addressAr ||
                                                      branch.addressEn,
                                              ]
                                                  .filter(Boolean)
                                                  .join(' - ')
                                            : [
                                                  branch.town?.enName ||
                                                      branch.town?.arName,
                                                  branch.place?.enName ||
                                                      branch.place?.arName,
                                                  branch.addressEn ||
                                                      branch.addressAr,
                                              ]
                                                  .filter(Boolean)
                                                  .join(' - ')}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            </div>

            {/* Top Level Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title={t('revenue')}
                    value={`${(orderStats?.totalRevenue || 0).toLocaleString()} ${t('common:storeCurrency')}`}
                    growth={orderStats?.comparison?.revenueGrowth}
                    subValue={t('previousPeriod')}
                    icon={DollarSign}
                    color="emerald"
                />
                <StatCard
                    title={t('orders:confirmedRevenue')}
                    value={`${(orderStats?.confirmedRevenue || 0).toLocaleString()} ${t('common:storeCurrency')}`}
                    icon={DollarSign}
                    color="emerald"
                />
                <StatCard
                    title={t('orders:pendingRevenue')}
                    value={`${(orderStats?.pendingRevenue || 0).toLocaleString()} ${t('common:storeCurrency')}`}
                    icon={Clock}
                    color="amber"
                />
                <StatCard
                    title={t('totalOrdersCount')}
                    value={orderStats?.totalOrders || 0}
                    growth={orderStats?.comparison?.ordersGrowth}
                    subValue={t('previousPeriod')}
                    icon={ShoppingBag}
                    color="orange"
                />
            </div>

            {/* Main Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Revenue Trend */}
                <div className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3
                                className={
                                    'workspace-card-title ' +
                                    (clsx(
                                        'text-lg font-semibold  tracking-tight text-slate-900 dark:text-slate-100',
                                        isRTL && 'text-right',
                                    ) || '')
                                }
                            >
                                {t('revenueTrend')}
                            </h3>
                            <p
                                className={clsx(
                                    'text-xs text-slate-500 font-medium',
                                    isRTL && 'text-right',
                                )}
                            >
                                {period === 'today'
                                    ? t('hourly_breakdown')
                                    : t('daily_performance')}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 bg-primary" />
                            <span className="text-[11px] font-semibold  text-slate-500">
                                {t('revenue')}
                            </span>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer
                            initialDimension={{ width: 320, height: 240 }}
                            width="100%"
                            height="100%"
                        >
                            <AreaChart data={orderStats?.chartData || []}>
                                <defs>
                                    <linearGradient
                                        id="colorRevenue"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor="#FF5C00"
                                            stopOpacity={0.3}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#FF5C00"
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke={gridColor}
                                />
                                <XAxis
                                    dataKey="label"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{
                                        fill: textColor,
                                        fontSize: 10,
                                        fontWeight: 'bold',
                                    }}
                                    dy={10}
                                    reversed={isRTL}
                                    tickFormatter={(str) => {
                                        const parts = str.split('-');
                                        if (parts.length === 3)
                                            return parseInt(
                                                parts[2],
                                                10,
                                            ).toString();
                                        return str;
                                    }}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{
                                        fill: textColor,
                                        fontSize: 10,
                                        fontWeight: 'bold',
                                    }}
                                    orientation={isRTL ? 'right' : 'left'}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: isDark
                                            ? '#1b263d'
                                            : '#fff',
                                        border: '1px solid #FF5C0020',
                                        borderRadius: '0px',
                                        boxShadow:
                                            '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                        fontSize: '12px',
                                        fontWeight: 'bold',
                                        textAlign: isRTL ? 'right' : 'left',
                                        color: isDark ? '#eef2ef' : '#111a2b',
                                    }}
                                    itemStyle={{ color: '#FF5C00' }}
                                    labelStyle={{
                                        color: isDark ? '#eef2ef' : '#111a2b',
                                    }}
                                    formatter={(value: any) => [
                                        `${Number(value || 0).toLocaleString()} ${t('common:storeCurrency')}`,
                                        t('revenue'),
                                    ]}
                                    labelFormatter={(label) => {
                                        const parts = label.split('-');
                                        if (parts.length === 3) {
                                            const date = new Date(
                                                parseInt(parts[0], 10),
                                                parseInt(parts[1], 10) - 1,
                                                parseInt(parts[2], 10),
                                            );
                                            return date.toLocaleDateString(
                                                isRTL ? 'ar-EG' : 'en-US',
                                                {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric',
                                                },
                                            );
                                        }
                                        return label;
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    name={t('revenue')}
                                    stroke="#FF5C00"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorRevenue)"
                                    animationDuration={2000}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Peak Ordering Times */}
                <div className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3
                                className={
                                    'workspace-card-title ' +
                                    (clsx(
                                        'text-lg font-semibold  tracking-tight text-slate-900 dark:text-slate-100',
                                        isRTL && 'text-right',
                                    ) || '')
                                }
                            >
                                {t('peakTimes')}
                            </h3>
                            <p
                                className={clsx(
                                    'text-xs text-slate-500 font-medium',
                                    isRTL && 'text-right',
                                )}
                            >
                                {t('orderDistribution')}
                                {orderStats?.timezone && <> · <bdi dir="ltr">{orderStats.timezone}</bdi></>}
                            </p>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer
                            initialDimension={{ width: 320, height: 240 }}
                            width="100%"
                            height="100%"
                        >
                            <BarChart
                                data={orderStats?.peakTimes?.hourly || []}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke={gridColor}
                                />
                                <XAxis
                                    dataKey="hour"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: textColor, fontSize: 9 }}
                                    dy={10}
                                    tickFormatter={(h) => {
                                        const hour = parseInt(h, 10);
                                        const isPm = hour >= 12;
                                        const displayHour = hour % 12 || 12;
                                        const suffix = isPm
                                            ? t('common:pm')
                                            : t('common:am');
                                        return `${displayHour} ${suffix}`;
                                    }}
                                    reversed={isRTL}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: textColor, fontSize: 10 }}
                                    orientation={isRTL ? 'right' : 'left'}
                                />
                                <Tooltip
                                    cursor={{ fill: gridColor }}
                                    contentStyle={{
                                        backgroundColor: isDark
                                            ? '#1b263d'
                                            : '#fff',
                                        border: 'none',
                                        borderRadius: '0px',
                                        boxShadow:
                                            '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                        textAlign: isRTL ? 'right' : 'left',
                                        color: isDark ? '#eef2ef' : '#111a2b',
                                    }}
                                    labelStyle={{
                                        color: isDark ? '#eef2ef' : '#111a2b',
                                    }}
                                    itemStyle={{
                                        color: isDark ? '#eef2ef' : '#111a2b',
                                    }}
                                    formatter={(value: any) => [
                                        value,
                                        t('ordersCount'),
                                    ]}
                                />
                                <Bar
                                    dataKey="count"
                                    name={t('ordersCount')}
                                    fill="#3155d9"
                                    radius={[2, 2, 0, 0]}
                                    animationDuration={1500}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Second Row: Products and Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Best Sellers */}
                <div className="workspace-panel lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8">
                    <h3
                        className={
                            'workspace-card-title ' +
                            (clsx(
                                'text-lg font-semibold  tracking-tight text-slate-900 dark:text-slate-100 mb-6',
                                isRTL && 'text-right',
                            ) || '')
                        }
                    >
                        {t('topProducts')}
                    </h3>
                    <div
                        className={clsx(
                            'space-y-4 max-h-[600px] overflow-y-auto custom-scrollbar',
                            isRTL ? 'pl-2' : 'pr-2',
                        )}
                    >
                        {merchantStats?.bestSellers
                            ?.slice(0, 10)
                            .map((product: any, idx: number) => (
                                <div
                                    key={product.id}
                                    className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 transition-all hover:border-primary/50"
                                >
                                    <div className="w-12 h-12 bg-white dark:bg-slate-700 flex items-center justify-center font-semibold text-primary border border-slate-200 dark:border-slate-600">
                                        <span dir="ltr">#{idx + 1}</span>
                                    </div>
                                    {product.coverImage && (
                                        <img
                                            src={product.coverImage}
                                            className="w-12 h-12 object-cover"
                                            alt="Image"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <div
                                        className={clsx(
                                            'flex-1 min-w-0',
                                            isRTL ? 'text-right' : 'text-left',
                                        )}
                                    >
                                        <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate">
                                            {isRTL
                                                ? product.nameAr || product.name
                                                : product.name}
                                        </h4>
                                        <p className="text-[11px] text-slate-500 font-semibold   mt-1">
                                            {product.totalSold}{' '}
                                            {t('common:unitsSold')}
                                        </p>
                                    </div>
                                    <div
                                        className={clsx(
                                            'text-right font-semibold text-slate-900 dark:text-slate-100',
                                            isRTL && 'text-left',
                                        )}
                                    >
                                        {Number(product.price).toLocaleString()}{' '}
                                        {t('common:storeCurrency')}
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>

                {/* Order Status Distribution */}
                <div className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8">
                    <h3
                        className={
                            'workspace-card-title ' +
                            (clsx(
                                'text-lg font-semibold  tracking-tight text-slate-900 dark:text-slate-100 mb-8',
                                isRTL && 'text-right',
                            ) || '')
                        }
                    >
                        {t('orders:status')}
                    </h3>
                    <div className="space-y-6">
                        {[
                            { id: 'pending', color: 'bg-amber-500' },
                            { id: 'confirmed', color: 'bg-primary' },
                            { id: 'preparing', color: 'bg-primary' },
                            { id: 'ready', color: 'bg-primary' },
                            { id: 'driver_assigned', color: 'bg-primary' },
                            { id: 'out_for_delivery', color: 'bg-orange-500' },
                            { id: 'delivered', color: 'bg-emerald-500' },
                            { id: 'cancelled', color: 'bg-rose-500' },
                            { id: 'returned', color: 'bg-slate-500' },
                        ].map((statusObj) => {
                            const status = statusObj.id;
                            const count =
                                orderStats?.statusCounts?.[status] || 0;
                            const percentage =
                                (count / (orderStats?.totalOrders || 1)) * 100;
                            return (
                                <div key={status} className="space-y-2">
                                    <div
                                        className={clsx(
                                            'flex justify-between text-[11px] font-semibold  ',
                                            isRTL && 'flex-row-reverse',
                                        )}
                                    >
                                        <span className="text-slate-500">
                                            {t(`dashboard:status.${status}`)}
                                        </span>
                                        <span className="text-slate-900 dark:text-slate-100">
                                            {count}
                                        </span>
                                    </div>
                                    <div className="h-2 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                        <div
                                            className={clsx(
                                                'h-full transition-all duration-1000',
                                                statusObj.color,
                                            )}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Inventory Alerts Shortcut */}
                    <div className="mt-12 pt-8 border-t border-slate-100 dark:border-slate-800">
                        <div
                            className={clsx(
                                'flex flex-col gap-4',
                                isRTL && 'text-right',
                            )}
                        >
                            <h4 className="text-xs font-semibold   text-rose-500 flex items-center gap-2">
                                <AlertCircle size={16} />
                                {t('inventoryAlerts')}
                            </h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800/50">
                                    <p className="text-[11px] font-semibold text-rose-400  mb-1">
                                        {t('outOfStock')}
                                    </p>
                                    <p className="text-2xl font-semibold text-rose-600 dark:text-rose-400">
                                        {merchantStats?.outOfStock?.length || 0}
                                    </p>
                                </div>
                                <div className="p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/50">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="text-[11px] font-semibold text-amber-500 ">
                                            {t('lowStock')}
                                        </p>
                                        <span className="text-[9px] font-semibold px-1.5 py-0.5 bg-amber-200 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 rounded-lg">
                                            {t('lessThanFive')}
                                        </span>
                                    </div>
                                    <p className="text-2xl font-semibold text-amber-600 dark:text-amber-400">
                                        {merchantStats?.lowStock?.length || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Third Row: Customer Insights */}
            <div className="pb-10">
                <div className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8">
                    <div className="flex items-center justify-between mb-8">
                        <h3
                            className={
                                'workspace-card-title ' +
                                (clsx(
                                    'text-lg font-semibold  tracking-tight text-slate-900 dark:text-slate-100',
                                    isRTL && 'text-right',
                                ) || '')
                            }
                        >
                            {t('customerInsights')}
                        </h3>
                        <Users2 size={24} className="text-primary opacity-20" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="flex flex-col items-center p-6 bg-slate-50 dark:bg-slate-800/50">
                            <span className="text-[11px] font-semibold  text-slate-500 mb-2">
                                {t('avgOrdersPerCustomer')}
                            </span>
                            <span className="text-4xl font-semibold text-primary">
                                {(
                                    customerStats?.averageOrdersPerCustomer || 0
                                ).toFixed(1)}
                            </span>
                        </div>
                        <div className="flex flex-col items-center p-6 bg-slate-50 dark:bg-slate-800/50">
                            <span className="text-[11px] font-semibold  text-slate-500 mb-2">
                                {t('newCustomers')}
                            </span>
                            <span className="text-4xl font-semibold text-emerald-500">
                                {customerStats?.newClients || 0}
                            </span>
                        </div>
                        <div className="flex flex-col items-center p-6 bg-slate-50 dark:bg-slate-800/50">
                            <span className="text-[11px] font-semibold  text-slate-500 mb-2">
                                {t('returningCustomers')}
                            </span>
                            <span className="text-4xl font-semibold text-primary">
                                {customerStats?.returningClients || 0}
                            </span>
                        </div>
                    </div>

                    {/* Customer Segments Chart (Simple Bar) */}
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                        <div className="space-y-4">
                            <h4
                                className={clsx(
                                    'text-xs font-semibold   text-slate-500',
                                    isRTL && 'text-right',
                                )}
                            >
                                {t('segments')}
                            </h4>
                            {[
                                {
                                    label: t('vipClients'),
                                    desc: t('vipDescription'),
                                    value: customerStats?.vipClients || 0,
                                    color: 'bg-primary',
                                },
                                {
                                    label: t('regularClients'),
                                    desc: t('regularDescription'),
                                    value: customerStats?.regularClients || 0,
                                    color: 'bg-primary',
                                },
                                {
                                    label: t('newClients'),
                                    desc: t('newDescription'),
                                    value: customerStats?.newClients || 0,
                                    color: 'bg-emerald-500',
                                },
                            ].map((seg) => (
                                <div
                                    key={seg.label}
                                    className="flex items-center gap-4"
                                >
                                    <div
                                        className={clsx(
                                            'w-3 h-3 shrink-0',
                                            seg.color,
                                        )}
                                    />
                                    <div className="flex flex-col min-w-[120px]">
                                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                            {seg.label}
                                        </span>
                                        <span className="text-[9px] text-slate-500 font-medium">
                                            {seg.desc}
                                        </span>
                                    </div>
                                    <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800">
                                        <div
                                            className={clsx(
                                                'h-full',
                                                seg.color,
                                            )}
                                            style={{
                                                width: `${(seg.value / (customerStats?.totalClients || 1)) * 100}%`,
                                            }}
                                        />
                                    </div>
                                    <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                                        {seg.value}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="relative flex items-center justify-center h-48">
                            <div className="absolute inset-0 flex items-center justify-center flex-col z-0">
                                <span className="text-4xl font-semibold text-slate-900 dark:text-slate-100">
                                    {customerStats?.totalClients}
                                </span>
                                <span className="text-[11px]  font-semibold  text-slate-500">
                                    {t('totalClients')}
                                </span>
                            </div>
                            {/* Decorative ring */}
                            <div className="w-40 h-40 rounded-full border-[12px] border-slate-100 dark:border-slate-800" />
                        </div>
                    </div>
                </div>

                {/* Geo-Performance (Towns & Places) */}
                <div className="workspace-panel bg-white dark:bg-slate-900 border-x border-b border-slate-200 dark:border-slate-800 p-8 shadow-none">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3
                                className={
                                    'workspace-card-title ' +
                                    (clsx(
                                        'text-lg font-semibold text-slate-900 dark:text-slate-100',
                                        isRTL && 'text-right',
                                    ) || '')
                                }
                            >
                                {t('geoPerformance')}
                            </h3>
                            <p
                                className={clsx(
                                    'text-xs text-slate-500 mt-1',
                                    isRTL && 'text-right',
                                )}
                            >
                                {t('geoOrderDistribution')}
                            </p>
                        </div>
                        <div className="w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center">
                            <MapPin
                                size={24}
                                className="text-primary opacity-20"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        {/* Top Towns */}
                        <div className="space-y-6">
                            <h4
                                className={clsx(
                                    'text-[11px] font-semibold   text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-2',
                                    isRTL && 'text-right',
                                )}
                            >
                                {t('topTowns')}
                            </h4>
                            <div className="space-y-4">
                                {(
                                    orderStats?.geoPerformance?.topTowns || []
                                ).map((town: any, idx: number) => (
                                    <div
                                        key={idx}
                                        className="flex flex-col gap-2"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-500">
                                                {isRTL ? town.ar : town.en}
                                            </span>
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                    <span className="text-[11px] font-semibold text-emerald-600">
                                                        {town.delivered}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                                                    <span className="text-[11px] font-semibold text-slate-600">
                                                        {town.returned || 0}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                                    <span className="text-[11px] font-semibold text-rose-600">
                                                        {town.cancelled}
                                                    </span>
                                                </div>
                                                <span className="text-xs font-semibold text-primary ml-2">
                                                    {town.total}{' '}
                                                    {t('ordersCount')}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="w-full h-1 bg-slate-50 dark:bg-slate-800/50 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-primary/40 rounded-full"
                                                style={{
                                                    width: `${(town.total / (orderStats?.geoPerformance?.topTowns[0]?.total || 1)) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {(!orderStats?.geoPerformance?.topTowns ||
                                    orderStats.geoPerformance.topTowns
                                        .length === 0) && (
                                    <div className="py-8 text-center text-slate-500 text-xs italic">
                                        {t('common:noData')}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Top Places */}
                        <div className="space-y-6">
                            <h4
                                className={clsx(
                                    'text-[11px] font-semibold   text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-2',
                                    isRTL && 'text-right',
                                )}
                            >
                                {t('topPlaces')}
                            </h4>
                            <div className="space-y-4">
                                {(
                                    orderStats?.geoPerformance?.topPlaces || []
                                ).map((place: any, idx: number) => (
                                    <div
                                        key={idx}
                                        className="flex flex-col gap-2"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-500">
                                                {isRTL ? place.ar : place.en}
                                            </span>
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                    <span className="text-[11px] font-semibold text-emerald-600">
                                                        {place.delivered}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                                                    <span className="text-[11px] font-semibold text-slate-600">
                                                        {place.returned || 0}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                                    <span className="text-[11px] font-semibold text-rose-600">
                                                        {place.cancelled}
                                                    </span>
                                                </div>
                                                <span className="text-xs font-semibold text-primary ml-2">
                                                    {place.total}{' '}
                                                    {t('ordersCount')}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="w-full h-1 bg-slate-50 dark:bg-slate-800/50 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-primary/40 rounded-full"
                                                style={{
                                                    width: `${(place.total / (orderStats?.geoPerformance?.topPlaces[0]?.total || 1)) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {(!orderStats?.geoPerformance?.topPlaces ||
                                    orderStats.geoPerformance.topPlaces
                                        .length === 0) && (
                                    <div className="py-8 text-center text-slate-500 text-xs italic">
                                        {t('common:noData')}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
