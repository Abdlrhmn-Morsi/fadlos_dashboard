import { dispatchApi, proposeStoreOrders } from './dispatch/dispatch.api';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import './dispatch/dispatch.css';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
    AlertCircle,
    CheckCircle2,
    Package,
    RefreshCw,
    Search,
} from 'lucide-react';
import { toast } from '../../utils/toast';
import { ordersApi } from './api/orders.api';
import * as deliveryDriversApi from '../delivery/api/delivery-drivers.api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Permissions } from '../../types/permissions';
import BatchOrderCard from './components/BatchOrderCard';
import BatchDriverPanel from './components/BatchDriverPanel';
import BatchPagination from './components/BatchPagination';
import BatchFilter from './components/BatchFilter';
import { parseBatchAddress, toggleVisibleOrders } from './batch-assignment';
import type { BatchOrder, BatchDriver, BatchMeta } from './batch-assignment';
import { useCache } from '../../contexts/CacheContext';
import { invalidateOrderCycleCaches } from '../../contexts/operational-cache';
import './batch-assignment.css';

const BatchAssign: React.FC = () => {
    const { t } = useTranslation(['orders', 'common', 'dashboard']);
    const { isRTL } = useLanguage();
    const { hasPermission, user } = useAuth();
    const { invalidateCache } = useCache();
    const [searchParams] = useSearchParams();
    const initialOrderId = searchParams.get('orderId');

    const [orders, setOrders] = useState<BatchOrder[]>([]);
    const [suggestedDriver, setSuggestedDriver] = useState<BatchDriver | null>(
        null,
    );
    const [availableDrivers, setAvailableDrivers] = useState<BatchDriver[]>([]);
    const [loading, setLoading] = useState(true);
    const [dispatching, setDispatching] = useState(false);
    const dispatchBusy = useRef(false);
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        driverId: '',
        driverName: '',
        orderIds: [] as string[],
        declinedOrderIds: [] as string[],
    });
    const [statusConfirmModal, setStatusConfirmModal] = useState({
        isOpen: false,
        orderId: '',
        status: '',
    });
    const [updatingOrderIds, setUpdatingOrderIds] = useState<string[]>([]);

    const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
    const currentSelection = useRef(selectedOrderIds);
    currentSelection.current = selectedOrderIds;
    const [townFilter, setTownFilter] = useState('');
    const [placeFilter, setPlaceFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [orderPage, setOrderPage] = useState(1);
    const [orderMeta, setOrderMeta] = useState<BatchMeta | null>(null);

    // Driver Queue state
    const [driverSearch, setDriverSearch] = useState('');
    const [driverDebouncedSearch, setDriverDebouncedSearch] = useState('');
    const [driverPage, setDriverPage] = useState(1);
    const [driverMeta, setDriverMeta] = useState<BatchMeta | null>(null);
    const [driverTownFilter, setDriverTownFilter] = useState('');
    const [driverPlaceFilter, setDriverPlaceFilter] = useState('');

    // Debounce order search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
            setOrderPage(1); // Reset to page 1 on search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Debounce driver search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDriverDebouncedSearch(driverSearch);
            setDriverPage(1); // Reset to page 1 on search
        }, 500);
        return () => clearTimeout(timer);
    }, [driverSearch]);

    // Pre-select order if orderId is in URL
    useEffect(() => {
        if (initialOrderId) {
            setSelectedOrderIds([initialOrderId]);
        }
    }, [initialOrderId]);

    // Fetch data
    const fetchData = async (page = orderPage, dPage = driverPage) => {
        setLoading(true);
        try {
            // Fetch unassigned orders using dedicated batches endpoint
            const ordersRes: any = await ordersApi.getUnassignedBatches({
                page,
                limit: 10,
                orderNumber: debouncedSearch || undefined,
                customerName: debouncedSearch || undefined,
            });

            // Unwrap generic response or paginated response
            let data = [];
            let total = 0;
            let totalPages = 1;

            if (ordersRes && ordersRes.data && Array.isArray(ordersRes.data)) {
                data = ordersRes.data;
                total = ordersRes.meta?.total || data.length;
                totalPages = ordersRes.meta?.totalPages || 1;
            } else if (ordersRes && ordersRes.orders) {
                data = ordersRes.orders;
                total = ordersRes.total || data.length;
                totalPages = Math.ceil(total / 10);
            } else if (Array.isArray(ordersRes)) {
                data = ordersRes;
                total = data.length;
                totalPages = Math.ceil(total / 10);
            }

            setOrders(data);
            const limit = 10;
            totalPages = totalPages || Math.ceil(total / limit);
            setOrderMeta({
                total,
                page,
                limit,
                totalPages,
            });
            console.log(`[BatchAssign] Fetched ${data.length} orders`, {
                total,
                totalPages,
            });

            // Fetch suggested driver and available drivers together
            const suggestedRes: any =
                await deliveryDriversApi.getSuggestedNextDriver({
                    search: driverDebouncedSearch || undefined,
                    page: dPage,
                    limit: 10,
                    townId: driverTownFilter || undefined,
                    placeId: driverPlaceFilter || undefined,
                });

            const allDrivers = suggestedRes.queue || [];
            setAvailableDrivers(allDrivers);
            setDriverMeta(suggestedRes.meta);

            if (suggestedRes.suggestedDriverId) {
                setSuggestedDriver({
                    id: suggestedRes.suggestedDriverId,
                    name: suggestedRes.suggestedDriverName,
                    activeOrdersCount: 0,
                });
            } else {
                setSuggestedDriver(null);
            }
        } catch (error) {
            console.error('Error fetching batch assignment data:', error);
            toast.error(t('common:error_loading_data'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleStatusUpdate = (
        e: React.MouseEvent,
        orderId: string,
        status: string,
    ) => {
        e.stopPropagation();
        if (updatingOrderIds.includes(orderId)) return;
        setStatusConfirmModal({ isOpen: true, orderId, status });
    };

    const executeStatusUpdate = async () => {
        const { orderId, status } = statusConfirmModal;
        if (!orderId || !status) return;

        setStatusConfirmModal((prev) => ({ ...prev, isOpen: false }));
        setUpdatingOrderIds((prev) => [...prev, orderId]);
        try {
            await ordersApi.updateOrderStatus(orderId, status);
            invalidateOrderCycleCaches(invalidateCache, [orderId]);
            setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, status } : o)),
            );
            toast.success(t('orders:updateSuccess'));
        } catch (error) {
            console.error('Failed to update status', error);
            toast.error(t('common:error_updating_status'));
        } finally {
            setUpdatingOrderIds((prev) => prev.filter((id) => id !== orderId));
        }
    };

    const handleToggleOrder = (orderId: string) => {
        setSelectedOrderIds((prev) =>
            prev.includes(orderId)
                ? prev.filter((id) => id !== orderId)
                : [...prev, orderId],
        );
    };

    const handleSelectAll = () => {
        setSelectedOrderIds((selected) =>
            toggleVisibleOrders(
                selected,
                filteredOrders.map((order) => order.id),
            ),
        );
    };

    const handleBatchAssign = async (driverId: string, driverName: string) => {
        if (dispatchBusy.current || !hasPermission(Permissions.ORDERS_ASSIGN_DRIVER)) return;
        const ids = [...selectedOrderIds];
        if (!ids.length) { toast.error(t('orders:selectOrdersToDispatch')); return; }
        dispatchBusy.current = true; setDispatching(true);
        try {
            const policy = await dispatchApi.settings();
            const review = policy.enabled ? await dispatchApi.reviewProposal(ids, driverId) : { declinedOrderIds: [], retryAt: null };
            if (ids.length !== currentSelection.current.length || ids.some(id => !currentSelection.current.includes(id))) {
                toast.error(t('orders:matching.selectionChanged')); return;
            }
            if (review.retryAt && new Date(review.retryAt).getTime() > Date.now()) {
                toast.error(t('orders:matching.driverCooldown')); return;
            }
            setConfirmModal({ isOpen: true, driverId, driverName, orderIds: ids, declinedOrderIds: review.declinedOrderIds });
        } catch { toast.error(t('orders:matching.reviewError')); }
        finally { dispatchBusy.current = false; setDispatching(false); }
    };

    const executeBatchAssign = async () => {
        if (dispatchBusy.current || !hasPermission(Permissions.ORDERS_ASSIGN_DRIVER)) return;
        const { driverId, driverName, orderIds, declinedOrderIds } = confirmModal;
        if (!driverId || !driverName) return;

        setConfirmModal({ ...confirmModal, isOpen: false });
        dispatchBusy.current = true;
        setDispatching(true);
        try {
            const proposed = await proposeStoreOrders(orderIds, driverId, ordersApi.batchAssignDriver, declinedOrderIds);
            invalidateOrderCycleCaches(invalidateCache, orderIds);

            toast.success(
                t(proposed ? 'orders:dispatch.proposalSuccess' : 'orders:batchAssignSuccess', {
                    count: orderIds.length,
                    driverName: driverName,
                }),
            );

            // Clear selection and refresh
            setSelectedOrderIds([]);
            fetchData();
        } catch (error: any) {
            console.error('Batch assignment failed:', error);
            const errorMessage =
                error?.response?.data?.message || t('common:error_occurred');
            toast.error(errorMessage);
        } finally {
            dispatchBusy.current = false;
            setDispatching(false);
        }
    };

    const filteredOrders = orders.filter((order) => {
        const address = parseBatchAddress(order.deliveryAddress);

        // Safety check for parsed address
        if (!address && (townFilter || placeFilter)) return false;

        const townMatch =
            !townFilter ||
            address?.townEnName === townFilter ||
            address?.townArName === townFilter;

        const placeMatch =
            !placeFilter ||
            address?.placeEnName === placeFilter ||
            address?.placeArName === placeFilter;

        return !!(townMatch && placeMatch);
    });

    // Re-fetch when debounced search or page changes
    useEffect(() => {
        fetchData(orderPage, driverPage);
    }, [
        debouncedSearch,
        orderPage,
        driverDebouncedSearch,
        driverPage,
        driverTownFilter,
        driverPlaceFilter,
    ]);

    const handleNextPage = () => {
        if (orderMeta && orderPage < orderMeta.totalPages) {
            const next = orderPage + 1;
            setOrderPage(next);
            fetchData(next);
        }
    };

    const handlePrevPage = () => {
        if (orderPage > 1) {
            const prev = orderPage - 1;
            setOrderPage(prev);
            fetchData(prev);
        }
    };

    // Extract unique towns and places for filter suggestions
    const uniqueTowns = Array.from(
        new Set(
            orders
                .map((o) => {
                    const addr = parseBatchAddress(o.deliveryAddress);
                    return isRTL ? addr?.townArName : addr?.townEnName;
                })
                .filter((value): value is string => Boolean(value)),
        ),
    );

    const uniquePlaces = Array.from(
        new Set(
            orders
                .map((o) => {
                    const addr = parseBatchAddress(o.deliveryAddress);
                    return isRTL ? addr?.placeArName : addr?.placeEnName;
                })
                .filter((value): value is string => Boolean(value)),
        ),
    );

    if (loading && orders.length === 0) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="workspace-page batch-page">
            <header className="batch-page-heading">
                <div>
                    <h1 className="workspace-page-title">
                        {t('orders:batchAssign')}
                    </h1>
                    <p>{t('orders:selectOrdersToDispatch')}</p>
                </div>
                <div className="batch-page-tools">
                    <span className="batch-confirmed">
                        <CheckCircle2 size={16} aria-hidden="true" />
                        {t('orders:confirmedForDelivery')}
                    </span>
                    <button
                        type="button"
                        className="batch-refresh"
                        onClick={() => fetchData()}
                        disabled={loading}
                        aria-label={t('common:workspace.actions.refresh')}
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? 'animate-spin' : ''}
                            aria-hidden="true"
                        />
                    </button>
                </div>
            </header>
            <p className="workspace-panel p-4 text-sm">{t('orders:dispatch.proposalHelp')}</p>
            <div className="batch-columns">
                <section
                    className="workspace-panel batch-orders-panel"
                    aria-labelledby="batch-orders-heading"
                >
                    <header className="batch-panel-heading">
                        <div>
                            <h2 id="batch-orders-heading">
                                <Package size={18} aria-hidden="true" />
                                {t('orders:unassignedOrders')}
                                <span className="batch-count">
                                    {orderMeta?.total || 0}
                                </span>
                            </h2>
                            <p>{t('orders:batch.orderHint')}</p>
                        </div>
                        <button
                            type="button"
                            className="batch-text-button"
                            onClick={handleSelectAll}
                            disabled={!filteredOrders.length}
                        >
                            {filteredOrders.length > 0 &&
                            filteredOrders.every((order) =>
                                selectedOrderIds.includes(order.id),
                            )
                                ? t('common:deselect_all')
                                : t('common:select_all')}
                        </button>
                    </header>
                    <div className="batch-panel-filters">
                        <div className="batch-search">
                            <Search size={16} aria-hidden="true" />
                            <input
                                type="search"
                                className="workspace-input"
                                placeholder={t('orders:searchOrders')}
                                value={searchQuery}
                                onChange={(event) =>
                                    setSearchQuery(event.target.value)
                                }
                                aria-label={t('orders:searchOrders')}
                            />
                        </div>
                        <div className="batch-filter-row">
                            <BatchFilter
                                value={townFilter}
                                onChange={setTownFilter}
                                label={t('orders:filterByTown')}
                                options={uniqueTowns}
                            />
                            <BatchFilter
                                value={placeFilter}
                                onChange={setPlaceFilter}
                                label={t('orders:filterByPlace')}
                                options={uniquePlaces}
                            />
                        </div>
                    </div>
                    <div className="batch-order-list" aria-busy={loading}>
                        {!filteredOrders.length ? (
                            <div className="batch-empty">
                                <AlertCircle size={28} aria-hidden="true" />
                                <p>{t('orders:noOrdersToDispatch')}</p>
                            </div>
                        ) : (
                            filteredOrders.map((order) => (
                                <BatchOrderCard
                                    onPrepared={() => { invalidateOrderCycleCaches(invalidateCache, [order.id]); void fetchData(); }}
                                    key={order.id}
                                    order={order}
                                    selected={selectedOrderIds.includes(
                                        order.id,
                                    )}
                                    onToggle={() => handleToggleOrder(order.id)}
                                    canUpdate={hasPermission(
                                        Permissions.ORDERS_UPDATE,
                                    )}
                                    updating={updatingOrderIds.includes(
                                        order.id,
                                    )}
                                    onStatus={handleStatusUpdate}
                                />
                            ))
                        )}
                    </div>
                    {orderMeta && orderMeta.total > 0 && (
                        <BatchPagination
                            label={t('orders:unassignedOrders')}
                            page={orderPage}
                            totalPages={orderMeta.totalPages}
                            onPrevious={handlePrevPage}
                            onNext={handleNextPage}
                        />
                    )}
                </section>
                <BatchDriverPanel
                    drivers={availableDrivers}
                    suggestedId={suggestedDriver?.id}
                    meta={driverMeta}
                    page={driverPage}
                    onPage={setDriverPage}
                    search={driverSearch}
                    onSearch={setDriverSearch}
                    town={driverTownFilter}
                    onTown={setDriverTownFilter}
                    place={driverPlaceFilter}
                    onPlace={setDriverPlaceFilter}
                    towns={uniqueTowns}
                    places={uniquePlaces}
                    selectedCount={selectedOrderIds.length}
                    dispatching={dispatching}
                    onDispatch={handleBatchAssign}
                    onClear={() => setSelectedOrderIds([])}
                />
            </div>
            {/* Confirmation Modal */}
            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                title={t(confirmModal.declinedOrderIds.length ? 'orders:matching.resendTitle' : 'orders:batchAssignConfirmTitle')}
                confirmLabel={t(confirmModal.declinedOrderIds.length ? 'orders:matching.resendOffer' : 'orders:matching.sendOffer')}
                type={confirmModal.declinedOrderIds.length ? 'warning' : 'info'}
                message={t(confirmModal.declinedOrderIds.length ? 'orders:matching.declinedWarning' : 'orders:matching.proposalMessage', { driverName: confirmModal.driverName, count: confirmModal.declinedOrderIds.length })}
                onConfirm={executeBatchAssign}
                onCancel={() =>
                    setConfirmModal({ ...confirmModal, isOpen: false })
                }
            />

            <ConfirmModal
                isOpen={statusConfirmModal.isOpen}
                title={t('orders:updateStatusTitle')}
                message={t('orders:updateStatusConfirm', {
                    status: t(
                        `dashboard:status.${statusConfirmModal.status.toLowerCase()}`,
                    ),
                })}
                onConfirm={executeStatusUpdate}
                onCancel={() =>
                    setStatusConfirmModal({
                        ...statusConfirmModal,
                        isOpen: false,
                    })
                }
            />
        </div>
    );
};

export default BatchAssign;
