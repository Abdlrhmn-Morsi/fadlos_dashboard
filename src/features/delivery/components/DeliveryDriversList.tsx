import DriverRosterCards from './DriverRosterCards';
import DriverRelationshipHistory from './DriverRelationshipHistory';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import { Search, Truck, Package } from 'lucide-react';
import ConfirmationModal from '../../../components/ui/ConfirmationModal';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
    getStoreDrivers,
    removeDriver,
    respondToResignation,
} from '../api/delivery-drivers.api';
import { Pagination } from '../../../components/common/Pagination';
import { toast } from '../../../utils/toast';
import clsx from 'clsx';
import { useCache } from '../../../contexts/CacheContext';
import { invalidateOrderCycleCaches } from '../../../contexts/operational-cache';
import { useAuth } from '../../../contexts/AuthContext';
import { Permissions } from '../../../types/permissions';
import { useLanguage } from '../../../contexts/LanguageContext';

const DeliveryDriversList = ({
    pendingCounts,
    onChanged,
}: {
    onChanged?: () => void;
    pendingCounts?: { incoming: number; sent: number; resignations: number };
}) => {
    const { getCache, setCache, invalidateCache } = useCache();
    const { hasPermission } = useAuth();
    const CACHE_KEY = 'delivery_drivers';

    const { isRTL } = useLanguage();
    const { t } = useTranslation(['common', 'delivery']);
    const location = useLocation();
    const [drivers, setDrivers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const driversRequest = useRef(0);
    const [searchParams, setSearchParams] = useSearchParams();

    const tabParam = searchParams.get('tab');
    const view =
        tabParam === 'history' || tabParam === 'resignations'
            ? tabParam
            : 'active';

    const setView = (newView: 'active' | 'history' | 'resignations') => {
        setSearchParams(
            (prev) => {
                prev.set('tab', newView);
                return prev;
            },
            { replace: true },
        );
    };

    const pageParam = searchParams.get('page');
    const page = pageParam ? parseInt(pageParam, 10) : 1;

    const setPage = (newPage: number) => {
        setSearchParams(
            (prev) => {
                if (newPage === 1) prev.delete('page');
                else prev.set('page', newPage.toString());
                return prev;
            },
            { replace: true },
        );
    };

    const handleTabChange = (
        newView: 'active' | 'history' | 'resignations',
    ) => {
        if (newView === view) return; // Already on this tab, do nothing
        setDrivers([]);
        setLoading(true);
        setSearchParams(
            (prev) => {
                prev.set('tab', newView);
                prev.delete('page'); // Always reset to page 1 on tab change
                return prev;
            },
            { replace: true },
        );
    };

    const [meta, setMeta] = useState({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        maxOrdersPerDriver: 5,
    });

    useEffect(() => {
        if (searchTerm === debouncedSearch) return;
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm, debouncedSearch, location.search]);

    const fetchDrivers = async (fresh = false) => {
        const request = ++driversRequest.current;
        const params = {
            search: debouncedSearch,
            page,
            limit: meta.limit,
            status:
                view === 'history'
                    ? 'REMOVED'
                    : view === 'resignations'
                      ? 'RESIGNATION_PENDING'
                      : 'ACCEPTED',
        };

        // Check cache first
        const cachedResponse = fresh ? null : getCache(CACHE_KEY, params);
        if (cachedResponse) {
            setDrivers(cachedResponse.data);
            setMeta(cachedResponse.meta);
            setLoading(false);
            return;
        }

        if (!fresh) setLoading(true);
        setFetchError(false);
        try {
            const response = await getStoreDrivers(params);
            if (request !== driversRequest.current) return;
            if (response) {
                const driversList =
                    response.data && Array.isArray(response.data)
                        ? response.data
                        : Array.isArray(response)
                          ? response
                          : [];

                const formattedMeta = response.meta || {
                    total: driversList.length,
                    page: 1,
                    limit: 10,
                    totalPages: 1,
                };

                setDrivers(driversList);
                setMeta(formattedMeta);

                // Set cache
                setCache(
                    CACHE_KEY,
                    { data: driversList, meta: formattedMeta },
                    params,
                );
            } else {
                setDrivers([]);
            }
        } catch (error) {
            if (request === driversRequest.current) setFetchError(true);
        } finally {
            if (request === driversRequest.current) setLoading(false);
        }
    };

    useEffect(() => {
        fetchDrivers();
        return () => {
            driversRequest.current++;
        };
    }, [debouncedSearch, page, view]);

    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        driverId: null as string | null,
    });

    const confirmDelete = async () => {
        if (!deleteModal.driverId || exitInFlight.current) return;
        exitInFlight.current = true;
        setExitBusy(true);
        try {
            await removeDriver(deleteModal.driverId);

            // Invalidate the cache entirely for this key because removal affects multiple pages/counts
            // and CacheContext doesn't have a simple "removeItem" with pattern matching yet (only update).
            // Actually, I can use invalidateCache.
            invalidateOrderCycleCaches(invalidateCache);

            setDrivers((prevDrivers) =>
                prevDrivers.filter((d) => d.id !== deleteModal.driverId),
            );
            setMeta((prev) => ({
                ...prev,
                total: prev.total - 1,
                totalPages: Math.ceil((prev.total - 1) / prev.limit),
            }));
            toast.success(t('delivery:drivers.remove_success'));
            onChanged?.();
        } catch (error: any) {
            console.error('Failed to remove driver error object:', error);
            const errorData = error?.response?.data?.message;
            const errorKey =
                typeof errorData === 'string'
                    ? errorData
                    : Array.isArray(errorData)
                      ? errorData[0]
                      : null;
            const message = errorKey
                ? String(t(`common:${errorKey}`, errorKey))
                : t('common:error_occurred');
            toast.error(message);
        } finally {
            exitInFlight.current = false;
            setExitBusy(false);
            setDeleteModal({ isOpen: false, driverId: null });
        }
    };

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const refresh = () => {
            if (document.visibilityState === 'visible') void fetchDrivers(true);
        };
        const timer = window.setInterval(refresh, 60000);
        window.addEventListener('focus', refresh);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('focus', refresh);
        };
    }, [view, page, debouncedSearch]);

    const [exitBusy, setExitBusy] = useState(false);
    const exitInFlight = useRef(false);
    const [resignationModal, setResignationModal] = useState({
        isOpen: false,
        driverId: null as string | null,
        accept: false,
    });
    const [resignationRejectionReason, setResignationRejectionReason] =
        useState('');

    const handleResignationClick = (driverId: string, accept: boolean) => {
        setResignationModal({ isOpen: true, driverId, accept });
    };

    const confirmResignationResponse = async () => {
        if (!resignationModal.driverId || exitInFlight.current) return;
        exitInFlight.current = true;
        setExitBusy(true);
        try {
            await respondToResignation(
                resignationModal.driverId,
                resignationModal.accept,
                !resignationModal.accept
                    ? resignationRejectionReason
                    : undefined,
            );
            toast.success(
                resignationModal.accept
                    ? t('delivery:drivers.resignation_accepted')
                    : t('delivery:drivers.resignation_rejected'),
            );
            invalidateOrderCycleCaches(invalidateCache);
            fetchDrivers(true);
            onChanged?.();
        } catch (error: any) {
            toast.error(
                error.response?.data?.message || t('common.error_occurred'),
            );
        } finally {
            exitInFlight.current = false;
            setExitBusy(false);
            setResignationModal({
                isOpen: false,
                driverId: null,
                accept: false,
            });
            setResignationRejectionReason('');
        }
    };

    return (
        <div className="driver-roster space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/5 dark:bg-primary rounded-lg">
                        <Truck
                            size={24}
                            className="text-primary dark:text-primary"
                        />
                    </div>
                    <div>
                        <h2 className="workspace-section-title text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {t('delivery:drivers.list_title')}
                        </h2>
                        <p className="text-sm text-slate-500">
                            {t('delivery:drivers.manage_desc')}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3 w-full md:w-auto">
                    <div className="relative group flex-1 md:flex-initial">
                        <Search
                            size={18}
                            className="absolute top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors start-4"
                        />
                        <input
                            type="search"
                            placeholder={t(
                                'delivery:drivers.search_placeholder',
                            )}
                            className="workspace-input py-2.5 w-full md:w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all shadow-none ps-11 pe-4"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            aria-label={t(
                                'delivery:drivers.search_placeholder',
                            )}
                        />
                    </div>
                </div>
            </div>

            {/* Tabs & Add Button Container */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="driver-view-options flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl w-fit">
                    <button
                        onClick={() => handleTabChange('active')}
                        aria-pressed={view === 'active'}
                        className={
                            'workspace-button ' +
                            (clsx(
                                'px-6 py-2 rounded-lg text-sm font-semibold transition-all',
                                view === 'active'
                                    ? 'bg-white dark:bg-slate-700 text-primary shadow-none'
                                    : 'text-slate-500 hover:text-slate-700',
                            ) || '')
                        }
                        aria-label={String(
                            t('delivery:drivers.active_drivers'),
                        )}
                    >
                        {t('delivery:drivers.active_drivers')}
                    </button>
                    <button
                        onClick={() => handleTabChange('resignations')}
                        aria-pressed={view === 'resignations'}
                        className={
                            'workspace-button ' +
                            (clsx(
                                'flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-semibold transition-all relative',
                                view === 'resignations'
                                    ? 'bg-white dark:bg-slate-700 text-primary shadow-none'
                                    : 'text-slate-500 hover:text-slate-700',
                            ) || '')
                        }
                        aria-label={String(t('delivery:drivers.resignations'))}
                    >
                        {t('delivery:drivers.resignations')}
                        {view !== 'resignations' &&
                        pendingCounts?.resignations ? (
                            <span className="flex items-center justify-center min-w-5 h-5 px-1 bg-rose-500 text-white text-[11px] font-semibold rounded-full">
                                {pendingCounts.resignations}
                            </span>
                        ) : (
                            view !== 'resignations' &&
                            drivers.some(
                                (d) =>
                                    d.deliveryProfile?.hiringRequestStatus ===
                                    'RESIGNATION_PENDING',
                            ) && (
                                <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
                            )
                        )}
                    </button>
                    <button
                        onClick={() => handleTabChange('history')}
                        aria-pressed={view === 'history'}
                        className={
                            'workspace-button ' +
                            (clsx(
                                'px-6 py-2 rounded-lg text-sm font-semibold transition-all',
                                view === 'history'
                                    ? 'bg-white dark:bg-slate-700 text-primary shadow-none'
                                    : 'text-slate-500 hover:text-slate-700',
                            ) || '')
                        }
                        aria-label={String(t('delivery:drivers.history.title'))}
                    >
                        {t('delivery:drivers.history.title')}
                    </button>
                </div>
            </div>

            <p className="text-sm text-[var(--work-muted)]">
                {t(`delivery:workflow.${view}Help`)}
            </p>
            {fetchError && (
                <div role="alert" className="workspace-panel p-4">
                    <p>{t('delivery:workflow.loadError')}</p>
                    <button
                        type="button"
                        className="workspace-button min-h-11 text-primary"
                        onClick={() => fetchDrivers(true)}
                    >
                        {t('common:refresh')}
                    </button>
                </div>
            )}
            {/* Summary Cards */}
            {view === 'active' && (
                <div className="flex justify-start">
                    <div className="workspace-panel bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-none w-full md:w-1/3">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg text-emerald-600">
                                <Package size={20} />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 font-medium">
                                    {t('common:fields.active_orders')} ·{' '}
                                    {t('delivery:workflow.onThisPage')}
                                </p>
                                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {drivers.reduce(
                                        (acc, d) =>
                                            acc +
                                            (d.activeDeliveriesCount || 0),
                                        0,
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {view === 'history' && !loading ? (
                <DriverRelationshipHistory drivers={drivers} />
            ) : (
                <DriverRosterCards
                    drivers={drivers}
                    loading={loading}
                    pending={exitBusy}
                    canManage={hasPermission(
                        Permissions.DELIVERY_DRIVERS_UPDATE,
                    )}
                    canRemove={hasPermission(
                        Permissions.DELIVERY_DRIVERS_DELETE,
                    )}
                    from={`${location.pathname}${location.search}`}
                    onRemove={(driverId) =>
                        setDeleteModal({ isOpen: true, driverId })
                    }
                    onApprove={(driverId) =>
                        handleResignationClick(driverId, true)
                    }
                />
            )}

            {meta.totalPages > 1 && (
                <div className="mt-6 flex justify-center">
                    <Pagination
                        currentPage={page}
                        totalPages={meta.totalPages}
                        onPageChange={setPage}
                    />
                </div>
            )}

            <ConfirmationModal
                isLoading={exitBusy}
                isOpen={deleteModal.isOpen}
                onCancel={() => {
                    if (!exitInFlight.current)
                        setDeleteModal({ isOpen: false, driverId: null });
                }}
                onConfirm={confirmDelete}
                title={t('delivery:drivers.remove_title', 'Remove Driver')}
                message={t(
                    'delivery:drivers.remove_confirm_message',
                    'Are you sure you want to remove this driver from your store? This action cannot be undone.',
                )}
            />

            <WorkspaceDialog
                isOpen={resignationModal.isOpen}
                busy={exitBusy}
                title={t('delivery:handover.approveEarly')}
                onClose={() => {
                    if (!exitInFlight.current)
                        setResignationModal({
                            isOpen: false,
                            driverId: null,
                            accept: false,
                        });
                }}
                footer={
                    <>
                        <button
                            type="button"
                            className="workspace-button"
                            disabled={exitBusy}
                            onClick={() =>
                                setResignationModal({
                                    isOpen: false,
                                    driverId: null,
                                    accept: false,
                                })
                            }
                        >
                            {t('common:cancel')}
                        </button>
                        <button
                            type="button"
                            className="workspace-button driver-primary-action"
                            disabled={exitBusy}
                            onClick={confirmResignationResponse}
                        >
                            {t('common:confirm')}
                        </button>
                    </>
                }
            >
                <p>{t('delivery:handover.approveConfirm')}</p>
            </WorkspaceDialog>
        </div>
    );
};

export default DeliveryDriversList;
