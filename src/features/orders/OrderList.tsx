import WorkspaceTableScroll from '../../components/ui/WorkspaceTableScroll';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Eye,
    Search,
    Filter,
    Clock,
    CheckCircle,
    Package,
    Truck,
    AlertTriangle,
    Calendar,
    Hash,
    User,
    MapPin,
} from 'lucide-react';
import ordersApi from './api/orders.api';
import { branchesApi } from '../branches/api/branches.api';
import { OrderStatus } from '../../types/order-status';
import { useSubscription } from '../../hooks/useSubscription';
import { PlanLimit } from '../../types/plan-limit';

import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCache } from '../../contexts/CacheContext';
import clsx from 'clsx';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types/user-role';

const OrderList = () => {
    const navigate = useNavigate();
    const { t } = useTranslation(['orders', 'common', 'dashboard']);
    const { isRTL } = useLanguage();
    const { getCache, setCache } = useCache();
    const { user } = useAuth();
    const { usage } = useSubscription();
    const [orders, setOrders] = useState<any[]>([]);

    const isOrderLimitReached =
        usage &&
        usage.limits?.[PlanLimit.ORDERS_PER_MONTH] !== -1 &&
        (usage.usage?.[PlanLimit.ORDERS_PER_MONTH] || 0) >=
            (usage.limits?.[PlanLimit.ORDERS_PER_MONTH] || 0);

    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [branchFilter, setBranchFilter] = useState('');
    const [branches, setBranches] = useState<any[]>([]);

    // Pagination State
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);

    // New Filters
    const [orderNumberFilter, setOrderNumberFilter] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [customerNameFilter, setCustomerNameFilter] = useState('');
    const [statusCounts, setStatusCounts] = useState<Record<string, number>>(
        {},
    );

    // Load status counts once or from cache
    useEffect(() => {
        fetchStatusCounts();
    }, []);

    const fetchStatusCounts = async () => {
        try {
            // Check cache first
            const cachedCounts = getCache<Record<string, number>>(
                'order-status-counts',
            );
            if (cachedCounts) {
                setStatusCounts(cachedCounts);
                // Still refresh in background
            }

            const counts: any = await ordersApi.getStatusCounts();
            setStatusCounts(counts);
            // Cache the status counts with persistence
            setCache('order-status-counts', counts, undefined, true);
        } catch (error) {
            console.error('Failed to fetch status counts', error);
        }
    };

    // Main effect for fetching orders and handling loading/caching
    useEffect(() => {
        const params: any = { page, limit };
        if (statusFilter) params.status = statusFilter;
        if (branchFilter) params.branchId = branchFilter;
        if (orderNumberFilter) params.orderNumber = orderNumberFilter;
        if (customerNameFilter) params.customerName = customerNameFilter;
        if (dateFilter) {
            params.startDate = `${dateFilter}T00:00:00`;
            params.endDate = `${dateFilter}T23:59:59`;
        }

        // Check cache FIRST to prevent flicker
        const cachedData = getCache<any>('orders', params);
        if (cachedData) {
            if (cachedData.data && Array.isArray(cachedData.data)) {
                setOrders(cachedData.data);
                if (cachedData.meta)
                    setTotalPages(cachedData.meta.totalPages || 1);
            } else if (Array.isArray(cachedData)) {
                setOrders(cachedData);
            }
            setLoading(false);
        } else {
            setLoading(true);
        }

        const timer = setTimeout(() => {
            fetchOrders();
        }, 500);
        return () => clearTimeout(timer);
    }, [
        statusFilter,
        page,
        orderNumberFilter,
        dateFilter,
        customerNameFilter,
        branchFilter,
    ]);

    useEffect(() => {
        const fetchBranches = async () => {
            try {
                const data = await branchesApi.findAllByStore();
                setBranches(data);
            } catch (error) {
                console.error('Failed to fetch branches', error);
            }
        };
        fetchBranches();
    }, []);

    // Reset to page 1 when filter changes
    useEffect(() => {
        setPage(1);
    }, [
        statusFilter,
        orderNumberFilter,
        customerNameFilter,
        dateFilter,
        branchFilter,
    ]);

    const fetchOrders = async () => {
        try {
            const params: any = {
                page,
                limit,
            };
            if (statusFilter) params.status = statusFilter;
            if (branchFilter) params.branchId = branchFilter;
            if (orderNumberFilter) params.orderNumber = orderNumberFilter;
            if (customerNameFilter) params.customerName = customerNameFilter;
            if (dateFilter) {
                params.startDate = `${dateFilter}T00:00:00`;
                params.endDate = `${dateFilter}T23:59:59`;
            }

            const response: any = await ordersApi.getOrders(params);

            // Handle paginated response { data: [...], meta: {...} } or plain array
            let normalizedOrders = [];
            let total = 1;

            if (
                response &&
                typeof response === 'object' &&
                'data' in response &&
                Array.isArray(response.data)
            ) {
                normalizedOrders = response.data;
                total = response.meta?.totalPages || 1;
            } else if (
                response &&
                typeof response === 'object' &&
                'orders' in response &&
                Array.isArray(response.orders)
            ) {
                normalizedOrders = response.orders;
                total = response.pagination?.totalPages || 1;
            } else if (Array.isArray(response)) {
                normalizedOrders = response;
            }

            setOrders(normalizedOrders);
            setTotalPages(total);

            // Cache with persistence
            setCache('orders', response, params, true);
        } catch (error) {
            console.error('Failed to fetch orders', error);
            // Only clear orders if we don't have cached data already showing
            if (
                !getCache('orders', {
                    page,
                    limit,
                    status: statusFilter,
                    branchId: branchFilter,
                    orderNumber: orderNumberFilter,
                    customerName: customerNameFilter,
                    startDate: dateFilter
                        ? `${dateFilter}T00:00:00`
                        : undefined,
                    endDate: dateFilter ? `${dateFilter}T23:59:59` : undefined,
                })
            ) {
                setOrders([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case OrderStatus.PENDING:
                return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400';
            case OrderStatus.CONFIRMED:
                return 'text-primary bg-primary/10 dark:bg-primary dark:text-primary';
            case OrderStatus.PREPARING:
                return 'text-primary bg-primary/10 dark:bg-primary dark:text-primary';
            case OrderStatus.READY:
                return 'text-primary bg-primary/10 dark:bg-primary dark:text-primary';
            case OrderStatus.OUT_FOR_DELIVERY:
                return 'text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400';
            case OrderStatus.DELIVERED:
                return 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400';
            case OrderStatus.CANCELLED:
                return 'text-rose-600 bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400';
            case OrderStatus.RETURNED:
                return 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-500';
            case OrderStatus.DRIVER_ASSIGNED:
                return 'text-primary bg-primary/10 dark:bg-primary dark:text-primary'; // Match Ready
            default:
                return 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-500';
        }
    };

    const getLocalizedStatus = (status: string) => {
        if (status === OrderStatus.DRIVER_ASSIGNED) {
            return t('dashboard:status.ready');
        }
        // Assume keys like "pending", "confirmed" exist in common or dashboard
        return t(`dashboard:status.${status.toLowerCase()}`, {
            defaultValue: status.replace(/_/g, ' '),
        });
    };

    return (
        <div className="workspace-page p-6">
            {/* Limit Reached Warning */}
            {isOrderLimitReached && (
                <div
                    dir={isRTL ? 'rtl' : 'ltr'}
                    className="mb-8 p-4 bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-200 dark:border-amber-800 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-none animate-in fade-in slide-in-from-top-4 duration-500"
                >
                    <div
                        className={clsx(
                            'flex items-center gap-4 text-center',
                            isRTL ? 'md:text-right' : 'md:text-left',
                        )}
                    >
                        <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
                            <AlertTriangle
                                className="text-amber-600 dark:text-amber-400"
                                size={24}
                            />
                        </div>
                        <div>
                            <h4 className="font-semibold text-amber-900 dark:text-amber-100  tracking-tight text-sm">
                                {t('common:notAvailableInPlan')}
                            </h4>
                            <p className="text-amber-700 dark:text-amber-300 text-xs font-medium">
                                {t('orders:orderLimitReached')}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/subscription')}
                        className="workspace-button px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold   rounded-xl transition-all hover:shadow-none hover:shadow-none active:scale-95"
                        aria-label={String(t('common:upgradeNow'))}
                    >
                        {t('common:upgradeNow')}
                    </button>
                </div>
            )}

            {/* Status Counts Grid */}
            <div className="space-y-4 mb-8">
                {/* First Row: 4 cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <button
                        type="button"
                        aria-pressed={statusFilter === ''}
                        onClick={() => setStatusFilter('')}
                        className={clsx(
                            'workspace-panel workspace-order-filter',
                            statusFilter === '' && 'is-selected',
                        )}
                    >
                        <span className="workspace-order-filter-label">
                            {t('total')}
                        </span>
                        <span className="workspace-order-filter-value">
                            {Object.values(OrderStatus).reduce(
                                (total, s) =>
                                    total + (Number(statusCounts[s]) || 0),
                                0,
                            )}
                        </span>
                    </button>

                    {[
                        OrderStatus.PENDING,
                        OrderStatus.CONFIRMED,
                        OrderStatus.PREPARING,
                    ].map((status) => (
                        <button
                            type="button"
                            aria-pressed={statusFilter === status}
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={clsx(
                                'workspace-panel workspace-order-filter',
                                statusFilter === status && 'is-selected',
                            )}
                        >
                            <span className="workspace-order-filter-label">
                                {getLocalizedStatus(status)}
                            </span>
                            <span className="workspace-order-filter-value">
                                {statusCounts[status] || 0}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Second Row: 5 cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[
                        OrderStatus.READY,
                        OrderStatus.OUT_FOR_DELIVERY,
                        OrderStatus.DELIVERED,
                        OrderStatus.CANCELLED,
                        OrderStatus.RETURNED,
                    ].map((status) => (
                        <button
                            type="button"
                            aria-pressed={statusFilter === status}
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={clsx(
                                'workspace-panel workspace-order-filter',
                                statusFilter === status && 'is-selected',
                            )}
                        >
                            <span className="workspace-order-filter-label">
                                {getLocalizedStatus(status)}
                            </span>
                            <span className="workspace-order-filter-value">
                                {statusCounts[status] || 0}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
                <h1 className="workspace-page-title text-2xl font-semibold text-slate-800 dark:text-white">
                    {t('title')}
                </h1>
                <div className="flex flex-wrap gap-2 w-full lg:w-auto">
                    <div className="relative">
                        <Hash
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                            size={16}
                        />
                        <input
                            type="text"
                            placeholder={t('orderNumberPlaceholder')}
                            className={
                                'workspace-input ' +
                                (clsx(
                                    'pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:ring-primary outline-none w-48',
                                    isRTL && 'text-right',
                                ) || '')
                            }
                            value={orderNumberFilter}
                            onChange={(e) =>
                                setOrderNumberFilter(e.target.value)
                            }
                            aria-label={t('orderNumberPlaceholder')}
                        />
                    </div>
                    <div className="relative">
                        <User
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                            size={16}
                        />
                        <input
                            type="text"
                            placeholder={t('customerNamePlaceholder')}
                            className={
                                'workspace-input ' +
                                (clsx(
                                    'pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:ring-primary outline-none w-40',
                                    isRTL && 'text-right',
                                ) || '')
                            }
                            value={customerNameFilter}
                            onChange={(e) =>
                                setCustomerNameFilter(e.target.value)
                            }
                            aria-label={t('customerNamePlaceholder')}
                        />
                    </div>
                    {!(
                        user?.role === UserRole.EMPLOYEE &&
                        (user?.profile?.employee?.branchId ||
                            (user?.employeeRole as any)?.branchId)
                    ) && (
                        <div className="relative">
                            <MapPin
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                                size={16}
                            />
                            <select
                                className={
                                    'workspace-select ' +
                                    (clsx(
                                        'pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:ring-primary outline-none w-48',
                                        isRTL && 'text-right',
                                    ) || '')
                                }
                                value={branchFilter}
                                onChange={(e) =>
                                    setBranchFilter(e.target.value)
                                }
                                aria-label={String(t('allBranches'))}
                            >
                                <option value="">{t('allBranches')}</option>
                                {Array.isArray(branches) &&
                                    branches.map((branch) => (
                                        <option
                                            key={branch.id}
                                            value={branch.id}
                                        >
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
                    <div className="relative">
                        <input
                            type="date"
                            className={
                                'workspace-input ' +
                                (clsx(
                                    'px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:ring-primary outline-none',
                                    isRTL && 'text-right',
                                ) || '')
                            }
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            aria-label={String(t('common:workspace.startDate'))}
                        />
                    </div>
                    <select
                        className={
                            'workspace-select ' +
                            (clsx(
                                'px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:ring-primary outline-none',
                                isRTL && 'text-right',
                            ) || '')
                        }
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label={String(
                            t('common:allStatuses', {
                                defaultValue: 'All Statuses',
                            }),
                        )}
                    >
                        <option value="">
                            {t('common:allStatuses', {
                                defaultValue: 'All Statuses',
                            })}
                        </option>
                        <option value={OrderStatus.PENDING}>
                            {getLocalizedStatus(OrderStatus.PENDING)}
                        </option>
                        <option value={OrderStatus.CONFIRMED}>
                            {getLocalizedStatus(OrderStatus.CONFIRMED)}
                        </option>
                        <option value={OrderStatus.PREPARING}>
                            {getLocalizedStatus(OrderStatus.PREPARING)}
                        </option>
                        <option value={OrderStatus.READY}>
                            {getLocalizedStatus(OrderStatus.READY)}
                        </option>
                        <option value={OrderStatus.OUT_FOR_DELIVERY}>
                            {getLocalizedStatus(OrderStatus.OUT_FOR_DELIVERY)}
                        </option>
                        <option value={OrderStatus.DELIVERED}>
                            {getLocalizedStatus(OrderStatus.DELIVERED)}
                        </option>
                        <option value={OrderStatus.CANCELLED}>
                            {getLocalizedStatus(OrderStatus.CANCELLED)}
                        </option>
                        <option value={OrderStatus.RETURNED}>
                            {getLocalizedStatus(OrderStatus.RETURNED)}
                        </option>
                    </select>
                </div>
            </div>

            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-xl shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table
                        className={
                            'workspace-table ' +
                            (clsx(
                                'w-full',
                                isRTL ? 'text-right' : 'text-left',
                            ) || '')
                        }
                    >
                        <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                            <tr>
                                <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-500">
                                    {t('orderNo')}
                                </th>
                                <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-500">
                                    {t('customer')}
                                </th>
                                <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-500">
                                    {t('branch')}
                                </th>
                                <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-500">
                                    {t('date')}
                                </th>
                                <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-500">
                                    {t('total')}
                                </th>
                                <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-500">
                                    {t('status')}
                                </th>
                                <th
                                    className={clsx(
                                        'px-6 py-4 font-semibold text-slate-600 dark:text-slate-500',
                                        isRTL ? 'text-left' : 'text-right',
                                    )}
                                >
                                    {t('actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-6 py-8 text-center text-slate-500"
                                    >
                                        {t('common:loading')}
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-6 py-8 text-center text-slate-500"
                                    >
                                        {t('noOrdersFound')}
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <td className="px-6 py-4 font-mono text-sm text-slate-500">
                                            {order.orderNumber ||
                                                order.id?.slice(0, 8)}
                                        </td>
                                        <td className="px-6 py-4 font-medium text-slate-800 dark:text-white">
                                            {order.client?.name ||
                                                order.clientInfo?.name ||
                                                t('common:guest', {
                                                    defaultValue: 'Guest',
                                                })}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 dark:text-slate-500 text-sm">
                                            {order.branch
                                                ? isRTL
                                                    ? [
                                                          order.branch.town
                                                              ?.arName ||
                                                              order.branch.town
                                                                  ?.enName,
                                                          order.branch.place
                                                              ?.arName ||
                                                              order.branch.place
                                                                  ?.enName,
                                                          order.branch
                                                              .addressAr ||
                                                              order.branch
                                                                  .addressEn,
                                                      ]
                                                          .filter(Boolean)
                                                          .join(' - ')
                                                    : [
                                                          order.branch.town
                                                              ?.enName ||
                                                              order.branch.town
                                                                  ?.arName,
                                                          order.branch.place
                                                              ?.enName ||
                                                              order.branch.place
                                                                  ?.arName,
                                                          order.branch
                                                              .addressEn ||
                                                              order.branch
                                                                  .addressAr,
                                                      ]
                                                          .filter(Boolean)
                                                          .join(' - ')
                                                : '-'}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 dark:text-slate-500">
                                            {new Date(
                                                order.createdAt,
                                            ).toLocaleDateString(
                                                isRTL ? 'ar-EG' : 'en-US',
                                            )}
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-800 dark:text-white">
                                            {Number(order.total || 0).toFixed(
                                                2,
                                            )}{' '}
                                            {t('common:currencySymbol')}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}
                                            >
                                                {getLocalizedStatus(
                                                    order.status,
                                                )}
                                            </span>
                                        </td>
                                        <td
                                            className={clsx(
                                                'px-6 py-4',
                                                isRTL
                                                    ? 'text-left'
                                                    : 'text-right',
                                            )}
                                        >
                                            <button
                                                onClick={() =>
                                                    navigate(
                                                        `/orders/${order.id}`,
                                                    )
                                                }
                                                className="workspace-icon-button p-2 text-primary hover:bg-primary/10 rounded transition-colors"
                                                title={t('viewDetails')}
                                            >
                                                <Eye size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </WorkspaceTableScroll>
            </div>

            <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                isLoading={loading}
            />
        </div>
    );
};

export default OrderList;
