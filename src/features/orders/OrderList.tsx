import { ORDERS_CHANGED_EVENT } from '../notification/live/dashboard-events';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Hash, Truck, AlertTriangle } from 'lucide-react';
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
import { Permissions } from '../../types/permissions';

import OrderFilter from './components/OrderFilter';
import OrderResults from './components/OrderResults';
import './order-screens.css';

const OrderList = () => {
    const { t } = useTranslation(['orders', 'common', 'dashboard']);
    const { isRTL } = useLanguage();
    const { getCache, setCache } = useCache();
    const { user, hasPermission } = useAuth();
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

    // Reuse the selected page/filters for both initial reads and live invalidations.
    useEffect(() => {
        const params: Record<string, string | number> = { page, limit };
        if (statusFilter) params.status = statusFilter;
        if (branchFilter) params.branchId = branchFilter;
        if (orderNumberFilter) params.orderNumber = orderNumberFilter;
        if (customerNameFilter) params.customerName = customerNameFilter;
        if (dateFilter) { params.startDate = `${dateFilter}T00:00:00`; params.endDate = `${dateFilter}T23:59:59`; }
        let alive = true;
        let generation = 0;
        let refreshTimer: ReturnType<typeof setTimeout> | undefined;
        let running = false;
        let again = false;
        const cacheParams = { ...params, accountId: user?.id };
        const cached = getCache<any>('orders', cacheParams);
        if (cached) {
            setOrders(Array.isArray(cached) ? cached : cached.data || cached.orders || []);
            setTotalPages(cached.meta?.totalPages || cached.pagination?.totalPages || 1);
            setLoading(false);
        } else setLoading(true);
        const load = async () => {
            if (!alive) return;
            if (running) { again = true; return; }
            running = true;
            const request = ++generation;
            try {
                const [response, counts] = await Promise.all([ordersApi.getOrders(params), ordersApi.getStatusCounts()]);
                if (!alive || request !== generation) return;
                const body: any = response;
                const rows = Array.isArray(body) ? body : body?.data || body?.orders || [];
                setOrders(Array.isArray(rows) ? rows : []);
                setTotalPages(body?.meta?.totalPages || body?.pagination?.totalPages || 1);
                setStatusCounts(counts as Record<string, number>);
                setCache('orders', response, cacheParams, true);
                setCache('order-status-counts', counts, { accountId: user?.id }, true);
            } catch { /* Retain populated rows when a live refresh fails. */ }
            finally {
                running = false;
                if (alive) { setLoading(false); if (again) { again = false; schedule(); } }
            }
        };
        const schedule = () => {
            if (refreshTimer || !alive || document.visibilityState !== 'visible') return;
            refreshTimer = setTimeout(() => { refreshTimer = undefined; void load(); }, 200);
        };
        const initial = setTimeout(() => void load(), 500);
        window.addEventListener(ORDERS_CHANGED_EVENT, schedule);
        return () => { alive = false; ++generation; clearTimeout(initial); if (refreshTimer) clearTimeout(refreshTimer); window.removeEventListener(ORDERS_CHANGED_EVENT, schedule); };
    }, [statusFilter, page, limit, orderNumberFilter, dateFilter, customerNameFilter, branchFilter, user?.id, getCache, setCache]);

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

    const getLocalizedStatus = (status: string) => {
        if (status === OrderStatus.DRIVER_ASSIGNED) {
            return t('dashboard:status.ready');
        }
        // Assume keys like "pending", "confirmed" exist in common or dashboard
        return t(`dashboard:status.${status.toLowerCase()}`, {
            defaultValue: status.replace(/_/g, ' '),
        });
    };

    const branchOptions = [
        { value: '', label: t('allBranches') },
        ...branches.map((branch) => ({
            value: branch.id,
            label:
                [branch.town, branch.place]
                    .map((place) =>
                        isRTL
                            ? place?.arName || place?.enName
                            : place?.enName || place?.arName,
                    )
                    .filter(Boolean)
                    .join(' · ') ||
                (isRTL ? branch.addressAr : branch.addressEn) ||
                branch.id,
        })),
    ];
    const hasFilters = Boolean(
        statusFilter ||
        branchFilter ||
        orderNumberFilter ||
        customerNameFilter ||
        dateFilter,
    );
    const clearFilters = () => {
        setStatusFilter('');
        setBranchFilter('');
        setOrderNumberFilter('');
        setCustomerNameFilter('');
        setDateFilter('');
    };
    return (
        <div className="workspace-page orders-page" dir={isRTL ? 'rtl' : 'ltr'}>
            <header className="orders-list-heading">
                <div>
                    <h1 className="workspace-page-title">{t('title')}</h1>
                    <p>{t('screens.listHint')}</p>
                </div>
                {hasPermission(Permissions.ORDERS_ASSIGN_DRIVER) && (
                    <div className="flex flex-wrap gap-3"><Link className="workspace-button workspace-button-primary" to="/orders/dispatch">{t('dispatch.title')}</Link><Link
                        className="workspace-button workspace-button-secondary"
                        to="/orders/batch-assign"
                    >
                        <Truck size={16} aria-hidden="true" />
                        {t('batchAssign')}
                    </Link></div>
                )}
            </header>
            {isOrderLimitReached && (
                <div className="orders-plan-warning">
                    <AlertTriangle size={20} aria-hidden="true" />
                    <div>
                        <strong>{t('common:notAvailableInPlan')}</strong>
                        <p>{t('orderLimitReached')}</p>
                    </div>
                    <Link
                        to="/subscription"
                        className="workspace-button workspace-button-secondary"
                    >
                        {t('common:upgradeNow')}
                    </Link>
                </div>
            )}
            <section
                className="workspace-panel orders-tools"
                aria-label={t('screens.filterOrders')}
            >
                <div
                    className="workspace-order-status-filters"
                    role="group"
                    aria-label={t('status')}
                >
                    <button
                        type="button"
                        aria-pressed={statusFilter === ''}
                        onClick={() => setStatusFilter('')}
                        className={clsx(
                            'workspace-order-filter',
                            statusFilter === '' && 'is-selected',
                        )}
                    >
                        <span>{t('total')}</span>
                        <span className="workspace-order-filter-value">
                            {Object.values(OrderStatus).reduce(
                                (sum, status) =>
                                    sum + (Number(statusCounts[status]) || 0),
                                0,
                            )}
                        </span>
                    </button>
                    {[
                        OrderStatus.PENDING,
                        OrderStatus.CONFIRMED,
                        OrderStatus.PREPARING,
                        OrderStatus.READY,
                        OrderStatus.OUT_FOR_DELIVERY,
                        OrderStatus.DELIVERED,
                        OrderStatus.CANCELLED,
                        OrderStatus.RETURNED,
                    ].map((status) => (
                        <button
                            type="button"
                            key={status}
                            aria-pressed={statusFilter === status}
                            onClick={() => setStatusFilter(status)}
                            className={clsx(
                                'workspace-order-filter',
                                statusFilter === status && 'is-selected',
                            )}
                        >
                            <span>{getLocalizedStatus(status)}</span>
                            <span className="workspace-order-filter-value">
                                {statusCounts[status] || 0}
                            </span>
                        </button>
                    ))}
                </div>
                <div className="orders-filter-grid">
                    <label>
                        <span>{t('orderNo')}</span>
                        <div className="orders-search">
                            <Hash size={16} aria-hidden="true" />
                            <input
                                className="workspace-input"
                                value={orderNumberFilter}
                                onChange={(event) =>
                                    setOrderNumberFilter(event.target.value)
                                }
                                placeholder={t('orderNumberPlaceholder')}
                            />
                        </div>
                    </label>
                    <label>
                        <span>{t('customer')}</span>
                        <div className="orders-search">
                            <Search size={16} aria-hidden="true" />
                            <input
                                className="workspace-input"
                                value={customerNameFilter}
                                onChange={(event) =>
                                    setCustomerNameFilter(event.target.value)
                                }
                                placeholder={t('customerNamePlaceholder')}
                            />
                        </div>
                    </label>
                    {!(
                        user?.role === UserRole.EMPLOYEE &&
                        (user?.profile?.employee?.branchId ||
                            (user?.employeeRole as any)?.branchId)
                    ) && (
                        <div className="orders-filter-field">
                            <span>{t('branch')}</span>
                            <OrderFilter
                                label={t('allBranches')}
                                value={branchFilter}
                                onChange={setBranchFilter}
                                options={branchOptions}
                            />
                        </div>
                    )}
                    <label>
                        <span>{t('date')}</span>
                        <input
                            className="workspace-input"
                            type="date"
                            value={dateFilter}
                            onChange={(event) =>
                                setDateFilter(event.target.value)
                            }
                        />
                    </label>
                </div>
                {hasFilters && (
                    <div className="orders-filter-footer">
                        <button type="button" onClick={clearFilters}>
                            {t('screens.clearFilters')}
                        </button>
                    </div>
                )}
            </section>
            <OrderResults orders={orders} loading={loading} />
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
