import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import {
    Plus,
    Search,
    Truck,
    Clock,
    CheckCircle,
    XCircle,
    User,
    Trash2,
    Edit,
    Bike,
    Footprints,
    Package,
    ShieldCheck,
    ShieldAlert,
    Mail,
    Phone,
    X,
    Eye,
} from 'lucide-react';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
    getStoreDrivers,
    updateDriverStatus,
    removeDriver,
    toggleStoreDriverStatus,
    respondToResignation,
} from '../api/delivery-drivers.api';
import { Pagination } from '../../../components/common/Pagination';
import { toast } from '../../../utils/toast';
import clsx from 'clsx';
import { useCache } from '../../../contexts/CacheContext';
import { useAuth } from '../../../contexts/AuthContext';
import { UserRole } from '../../../types/user-role';
import { Permissions } from '../../../types/permissions';
import { useLanguage } from '../../../contexts/LanguageContext';
import { getMySubscriptionUsage } from '../../subscriptions/api/subscriptions.api';

const DeliveryDriversList = ({
    pendingCounts,
}: {
    pendingCounts?: { incoming: number; sent: number; resignations: number };
}) => {
    const { getCache, setCache, updateCacheItem, invalidateCache } = useCache();
    const { user, hasPermission } = useAuth();
    const isSystemAdmin =
        user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.ADMIN;
    const CACHE_KEY = 'delivery_drivers';

    const { isRTL } = useLanguage();
    const { t } = useTranslation(['common', 'delivery']);
    const navigate = useNavigate();
    const location = useLocation();
    const [drivers, setDrivers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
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
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const fetchDrivers = async () => {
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
        const cachedResponse = getCache(CACHE_KEY, params);
        if (cachedResponse) {
            setDrivers(cachedResponse.data);
            setMeta(cachedResponse.meta);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const response = await getStoreDrivers(params);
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
            console.error('Error fetching drivers:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDrivers();
    }, [debouncedSearch, page, view]);

    const handleStatusToggle = async (
        driverId: string,
        currentStatus: string,
    ) => {
        if (currentStatus !== 'VERIFIED' && currentStatus !== 'UNDER_REVIEW')
            return;

        const newStatus =
            currentStatus === 'VERIFIED' ? 'UNDER_REVIEW' : 'VERIFIED';
        const updater = (d: any) => ({
            ...d,
            deliveryProfile: {
                ...d.deliveryProfile,
                verificationStatus: newStatus,
            },
        });

        try {
            // Optimistic update local state
            setDrivers((prevDrivers) =>
                prevDrivers.map((d) => (d.id === driverId ? updater(d) : d)),
            );

            // Update cache
            updateCacheItem(CACHE_KEY, driverId, updater);

            const response = await updateDriverStatus(driverId, newStatus);

            // If response contains the updated status, sync it just in case
            if (response && response.status) {
                const finalUpdater = (d: any) => ({
                    ...d,
                    deliveryProfile: {
                        ...d.deliveryProfile,
                        verificationStatus: response.status,
                    },
                });
                setDrivers((prevDrivers) =>
                    prevDrivers.map((d) =>
                        d.id === driverId ? finalUpdater(d) : d,
                    ),
                );
                updateCacheItem(CACHE_KEY, driverId, finalUpdater);
            }

            toast.success(t('delivery:drivers.status_updated'));
        } catch (error) {
            console.error('Failed to update status:', error);
            const revertUpdater = (d: any) => ({
                ...d,
                deliveryProfile: {
                    ...d.deliveryProfile,
                    verificationStatus: currentStatus,
                },
            });

            // Revert local state
            setDrivers((prevDrivers) =>
                prevDrivers.map((d) =>
                    d.id === driverId ? revertUpdater(d) : d,
                ),
            );

            // Revert cache
            updateCacheItem(CACHE_KEY, driverId, revertUpdater);

            toast.error(t('common.error', 'Failed to update status'));
        }
    };

    const handleActiveToggle = async (driverId: string) => {
        const updater = (d: any) => ({
            ...d,
            storeDriverIsActive: !d.storeDriverIsActive,
        });

        try {
            // Optimistic update local state
            setDrivers((prevDrivers) =>
                prevDrivers.map((d) => (d.id === driverId ? updater(d) : d)),
            );

            // Update cache
            updateCacheItem(CACHE_KEY, driverId, updater);

            const response: any = await toggleStoreDriverStatus(driverId);

            // If response contains updated driver data, use it.
            // The backend returns the updated `StoreDeliveryDriver` entity.
            // But our local state is a mix of User properties and storeDriverIsActive.
            // Let's assume the API returns the saved entity which has `isActive`.

            // If the API call fails, we should revert.
            // However, the prompt says "get the data from the response and update the ui".

            // Re-read backend:
            // storeDriver.isActive = !storeDriver.isActive;
            // return this.storeDeliveryDriverRepository.save(storeDriver);

            // So response is the StoreDeliveryDriver object: { id, isActive: boolean, ... }

            if (response && typeof response.isActive !== 'undefined') {
                const finalUpdater = (d: any) => ({
                    ...d,
                    storeDriverIsActive: response.isActive,
                });
                setDrivers((prevDrivers) =>
                    prevDrivers.map((d) =>
                        d.id === driverId ? finalUpdater(d) : d,
                    ),
                );
                updateCacheItem(CACHE_KEY, driverId, finalUpdater);
            }

            toast.success(t('delivery:drivers.status_updated'));
        } catch (error) {
            console.error('Failed to toggle driver status:', error);
            // Revert local state
            setDrivers((prevDrivers) =>
                prevDrivers.map(
                    (d) => (d.id === driverId ? updater(d) : d), // toggle back
                ),
            );
            // Revert cache
            updateCacheItem(CACHE_KEY, driverId, updater);

            toast.error(t('common.error', 'Failed to update driver status'));
        }
    };

    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        driverId: null as string | null,
    });

    const handleDeleteClick = (driverId: string) => {
        setDeleteModal({ isOpen: true, driverId });
    };

    const confirmDelete = async () => {
        if (!deleteModal.driverId) return;

        try {
            await removeDriver(deleteModal.driverId);

            // Invalidate the cache entirely for this key because removal affects multiple pages/counts
            // and CacheContext doesn't have a simple "removeItem" with pattern matching yet (only update).
            // Actually, I can use invalidateCache.
            invalidateCache(CACHE_KEY);

            setDrivers((prevDrivers) =>
                prevDrivers.filter((d) => d.id !== deleteModal.driverId),
            );
            setMeta((prev) => ({
                ...prev,
                total: prev.total - 1,
                totalPages: Math.ceil((prev.total - 1) / prev.limit),
            }));
            toast.success(t('delivery:drivers.remove_success'));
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
            setDeleteModal({ isOpen: false, driverId: null });
        }
    };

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
        if (!resignationModal.driverId) return;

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
            invalidateCache(CACHE_KEY);
            fetchDrivers();
        } catch (error: any) {
            toast.error(
                error.response?.data?.message || t('common.error_occurred'),
            );
        } finally {
            setResignationModal({
                isOpen: false,
                driverId: null,
                accept: false,
            });
            setResignationRejectionReason('');
        }
    };

    const getStatusBadge = (
        status: string = 'UNVERIFIED',
        driverId?: string,
    ) => {
        const baseClass =
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer select-none';

        const canToggle =
            isSystemAdmin &&
            (status === 'VERIFIED' || status === 'UNDER_REVIEW');
        const toggleProps =
            canToggle && driverId
                ? { onClick: () => handleStatusToggle(driverId, status) }
                : {};

        switch (status) {
            case 'VERIFIED':
                return (
                    <span
                        {...toggleProps}
                        className={`${baseClass} bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 transition-colors`}
                    >
                        <CheckCircle size={12} />{' '}
                        {t('common:verificationStatuses.VERIFIED')}
                    </span>
                );
            case 'ACCEPTED':
                return (
                    <span
                        className={`${baseClass} bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300`}
                    >
                        <CheckCircle size={12} />{' '}
                        {t('common:verificationStatuses.ACCEPTED')}
                    </span>
                );
            case 'UNDER_REVIEW':
                return (
                    <span
                        {...toggleProps}
                        className={`${baseClass} bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors`}
                    >
                        <Clock size={12} />{' '}
                        {t('common:verificationStatuses.UNDER_REVIEW')}
                    </span>
                );
            case 'PENDING':
                return (
                    <span
                        className={`${baseClass} bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300`}
                    >
                        <Clock size={12} />{' '}
                        {t('common:verificationStatuses.PENDING')}
                    </span>
                );
            case 'RESIGNATION_PENDING':
                return (
                    <span
                        className={`${baseClass} bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400 border border-rose-100 dark:border-rose-800`}
                    >
                        <Clock size={12} />{' '}
                        {t(
                            'delivery:drivers.hiring_status.resignation_pending',
                        )}
                    </span>
                );
            case 'REJECTED':
                return (
                    <span
                        className={`${baseClass} bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300`}
                    >
                        <XCircle size={12} />{' '}
                        {t('common:verificationStatuses.REJECTED')}
                    </span>
                );
            case 'REMOVED':
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        <XCircle size={12} />{' '}
                        {t('common:verificationStatuses.REMOVED')}
                    </span>
                );
            case 'UNVERIFIED':
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        <User size={12} />{' '}
                        {t('common:verificationStatuses.UNVERIFIED')}
                    </span>
                );
            default:
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        <User size={12} />{' '}
                        {t(`common:verificationStatuses.${status}`, status)}
                    </span>
                );
        }
    };

    const getVehicleBadge = (type: string) => {
        const baseClass =
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold select-none bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-500';

        switch (type) {
            case 'walking':
                return (
                    <span className={baseClass}>
                        <Footprints size={12} />{' '}
                        {t('common:vehicle_types.walking')}
                    </span>
                );
            case 'bicycle':
                return (
                    <span className={baseClass}>
                        <Bike size={12} /> {t('common:vehicle_types.bicycle')}
                    </span>
                );
            case 'tricycle':
                return (
                    <span className={baseClass}>
                        <Truck size={12} /> {t('common:vehicle_types.tricycle')}
                    </span>
                );
            case 'motorcycle':
                return (
                    <span className={baseClass}>
                        <Bike size={12} />{' '}
                        {t('common:vehicle_types.motorcycle')}
                    </span>
                );
            default:
                return <span className={baseClass}>{type}</span>;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/5 dark:bg-primary rounded-lg">
                        <Truck
                            size={24}
                            className="text-primary dark:text-primary"
                        />
                    </div>
                    <div>
                        <h2 className="workspace-section-title text-2xl font-semibold text-slate-900 dark:text-slate-100">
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
                            type="text"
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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
                <div className="driver-view-options flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl w-fit">
                    <button
                        onClick={() => handleTabChange('active')}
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

            {/* Summary Cards */}
            <div className="flex justify-start">
                <div className="workspace-panel bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-none w-full md:w-1/3">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg text-emerald-600">
                            <Package size={20} />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 font-medium">
                                {t('common:fields.active_orders')}
                            </p>
                            <p className="text-lg font-semibold text-slate-900 dark:text-white">
                                {drivers.reduce(
                                    (acc, d) =>
                                        acc + (d.activeDeliveriesCount || 0),
                                    0,
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-none">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table
                        className="workspace-table w-full text-start border-collapse"
                        dir={isRTL ? 'rtl' : 'ltr'}
                    >
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-500 text-xs font-semibold   text-start">
                                <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                    {t('common:fields.name')}
                                </th>
                                <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                    {t('common:fields.type')}
                                </th>
                                <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                    {t('common:fields.contact')}
                                </th>
                                <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                    {t('delivery:drivers.verification.title')}
                                </th>
                                {view === 'active' && (
                                    <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                        {t('common:fields.hiring_status')}
                                    </th>
                                )}
                                {(view === 'history' ||
                                    view === 'resignations') && (
                                    <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                        {t('common:fields.resignation_reason')}
                                    </th>
                                )}
                                <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                    {t('common:fields.active_orders')}
                                </th>
                                <th className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 text-start">
                                    {t('common:actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                                            <span className="text-slate-500 text-sm">
                                                {t('loading')}...
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : drivers.length > 0 ? (
                                drivers.map((driver) => (
                                    <tr
                                        key={driver.id}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                                        onClick={() =>
                                            navigate(
                                                `/delivery-drivers/${driver.id}`,
                                                {
                                                    state: {
                                                        from:
                                                            location.pathname +
                                                            location.search,
                                                    },
                                                },
                                            )
                                        }
                                    >
                                        <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                            <div className="flex items-center gap-3">
                                                <div className="relative flex-shrink-0">
                                                    <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                                                        {driver.deliveryProfile
                                                            ?.avatarUrl ? (
                                                            <img
                                                                src={
                                                                    driver
                                                                        .deliveryProfile
                                                                        .avatarUrl
                                                                }
                                                                alt={
                                                                    driver.name
                                                                }
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-slate-500">
                                                                <User
                                                                    size={20}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                    {/* Status Dot */}
                                                    <div
                                                        className={clsx(
                                                            'absolute -bottom-0.5 -inset-inline-end-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 shadow-none',
                                                            !driver
                                                                .deliveryProfile
                                                                ?.isAvailableForWork ||
                                                                driver.isAvailableForCurrentStore ===
                                                                    false
                                                                ? 'bg-slate-400'
                                                                : driver.isBusy
                                                                  ? 'bg-amber-500'
                                                                  : 'bg-emerald-500',
                                                        )}
                                                    />
                                                </div>
                                                <div className="flex flex-col">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold text-slate-900 dark:text-white  tracking-tight leading-tight">
                                                            {driver.name}
                                                        </span>
                                                    </div>
                                                    <span className="text-[11px] text-slate-500 lowercase font-medium">
                                                        @{driver.username}
                                                    </span>
                                                    {driver.isOverLimit &&
                                                        driver.storeDriverStatus ===
                                                            'ACCEPTED' && (
                                                            <div className="mt-1 flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-medium bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-lg w-fit">
                                                                <ShieldAlert
                                                                    size={14}
                                                                />
                                                                {t(
                                                                    'common:notAvailableInPlan',
                                                                    {
                                                                        defaultValue:
                                                                            'Not available in your current plan',
                                                                    },
                                                                )}
                                                            </div>
                                                        )}

                                                    {driver.storeDriverStatus ===
                                                        'RESIGNATION_PENDING' && (
                                                        <div className="mt-2 space-y-2">
                                                            {driver.resignationReason && (
                                                                <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 px-2 py-1 rounded border border-rose-100 dark:border-rose-800 italic">
                                                                    "
                                                                    {
                                                                        driver.resignationReason
                                                                    }
                                                                    "
                                                                </p>
                                                            )}
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.stopPropagation();
                                                                        handleResignationClick(
                                                                            driver.id,
                                                                            true,
                                                                        );
                                                                    }}
                                                                    className="workspace-button px-3 py-1 bg-emerald-600 text-white hover:bg-emerald-700 rounded text-[11px] font-semibold  transition-colors flex items-center gap-1 shadow-none"
                                                                    aria-label={String(
                                                                        t(
                                                                            'accept',
                                                                            'Accept',
                                                                        ),
                                                                    )}
                                                                >
                                                                    <CheckCircle
                                                                        size={
                                                                            12
                                                                        }
                                                                    />
                                                                    {t(
                                                                        'accept',
                                                                        'Accept',
                                                                    )}
                                                                </button>
                                                                <button
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.stopPropagation();
                                                                        handleResignationClick(
                                                                            driver.id,
                                                                            false,
                                                                        );
                                                                    }}
                                                                    className="workspace-button px-3 py-1 bg-rose-600 text-white hover:bg-rose-700 rounded text-[11px] font-semibold  transition-colors flex items-center gap-1 shadow-none"
                                                                    aria-label={String(
                                                                        t(
                                                                            'reject',
                                                                            'Reject',
                                                                        ),
                                                                    )}
                                                                >
                                                                    <XCircle
                                                                        size={
                                                                            12
                                                                        }
                                                                    />
                                                                    {t(
                                                                        'reject',
                                                                        'Reject',
                                                                    )}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                            <span
                                                className={clsx(
                                                    'px-2 py-1 rounded text-[11px] font-semibold   border',
                                                    driver.deliveryProfile
                                                        ?.driverType ===
                                                        'FREELANCER'
                                                        ? 'bg-primary/5 text-primary border-primary/20 dark:bg-primary dark:text-primary dark:border-primary/20'
                                                        : 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700',
                                                )}
                                            >
                                                {
                                                    t(
                                                        `driverTypes.${driver.deliveryProfile?.driverType || 'STORE_DRIVER'}`,
                                                        driver.deliveryProfile
                                                            ?.driverType ||
                                                            'Store Driver',
                                                    ) as string
                                                }
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                            <div className="flex flex-col text-sm">
                                                <span className="text-slate-900 dark:text-white">
                                                    {driver.email}
                                                </span>
                                                <span className="text-slate-500">
                                                    {driver.phone}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                            <div className="flex flex-col gap-1.5 items-start">
                                                {getStatusBadge(
                                                    driver.deliveryProfile
                                                        ?.verificationStatus ||
                                                        'UNVERIFIED',
                                                    driver.id,
                                                )}
                                            </div>
                                        </td>
                                        {view === 'active' && (
                                            <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                                <div className="flex flex-col gap-1.5 items-start">
                                                    {getStatusBadge(
                                                        driver.deliveryProfile
                                                            ?.driverType ===
                                                            'STORE_DRIVER'
                                                            ? 'ACCEPTED'
                                                            : driver.storeDriverStatus,
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                        {(view === 'history' ||
                                            view === 'resignations') && (
                                            <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-xs text-slate-600 dark:text-slate-500 italic">
                                                        {driver.resignationReason ||
                                                            '-'}
                                                    </span>
                                                    {driver.resignationDate && (
                                                        <span className="text-[11px] text-slate-500">
                                                            {new Date(
                                                                driver.resignationDate,
                                                            ).toLocaleDateString()}
                                                        </span>
                                                    )}
                                                    {view === 'history' &&
                                                        driver.removedAt && (
                                                            <span className="text-[11px] text-rose-500 font-medium">
                                                                {t(
                                                                    'delivery:drivers.history.access_expires',
                                                                    {
                                                                        defaultValue:
                                                                            'Access expires in {{days}} days',
                                                                        days: Math.max(
                                                                            0,
                                                                            60 -
                                                                                Math.floor(
                                                                                    (new Date().getTime() -
                                                                                        new Date(
                                                                                            driver.removedAt,
                                                                                        ).getTime()) /
                                                                                        (1000 *
                                                                                            60 *
                                                                                            60 *
                                                                                            24),
                                                                                ),
                                                                        ),
                                                                    },
                                                                )}
                                                            </span>
                                                        )}
                                                </div>
                                            </td>
                                        )}
                                        <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                            {driver.storeDriverStatus ===
                                                'ACCEPTED' ||
                                            driver.deliveryProfile
                                                ?.driverType ===
                                                'STORE_DRIVER' ? (
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <span
                                                        className={clsx(
                                                            'inline-flex items-center justify-center w-max px-2.5 py-1 rounded-full font-semibold text-[11px] border',
                                                            (driver.activeDeliveriesCount ||
                                                                0) >=
                                                                (meta?.maxOrdersPerDriver ||
                                                                    5)
                                                                ? 'bg-amber-50 text-amber-600 border-amber-200 animate-pulse'
                                                                : 'bg-emerald-50 text-emerald-600 border-emerald-200',
                                                        )}
                                                    >
                                                        {driver.activeDeliveriesCount ||
                                                            0}{' '}
                                                        /{' '}
                                                        {meta?.maxOrdersPerDriver ||
                                                            5}
                                                    </span>
                                                    <span className="text-[9px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-semibold  ">
                                                        {driver.todayOrdersCount ||
                                                            0}{' '}
                                                        {t(
                                                            'delivery:metrics.today',
                                                            'Today',
                                                        )}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-slate-500 dark:text-slate-600">
                                                    -
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/50 text-start">
                                            <div className="flex items-center justify-start gap-2">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(
                                                            `/delivery-drivers/${driver.id}`,
                                                            {
                                                                state: {
                                                                    from:
                                                                        location.pathname +
                                                                        location.search,
                                                                },
                                                            },
                                                        );
                                                    }}
                                                    className="workspace-icon-button p-2 text-slate-500 hover:text-primary rounded transition-colors"
                                                    title={t(
                                                        'actions.view',
                                                        'View',
                                                    )}
                                                >
                                                    <Eye size={18} />
                                                </button>

                                                {view === 'active' && (
                                                    <>
                                                        {hasPermission(
                                                            Permissions.DELIVERY_DRIVERS_UPDATE,
                                                        ) &&
                                                            driver.storeDriverStatus ===
                                                                'ACCEPTED' &&
                                                            driver
                                                                .deliveryProfile
                                                                ?.driverType !==
                                                                'FREELANCER' && (
                                                                <button
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.stopPropagation();
                                                                        navigate(
                                                                            `/delivery-drivers/edit/${driver.id}`,
                                                                            {
                                                                                state: {
                                                                                    from:
                                                                                        location.pathname +
                                                                                        location.search,
                                                                                },
                                                                            },
                                                                        );
                                                                    }}
                                                                    className="workspace-icon-button p-2 text-slate-500 hover:text-primary rounded transition-colors"
                                                                    title={t(
                                                                        'actions.edit',
                                                                        'Edit',
                                                                    )}
                                                                >
                                                                    <Edit
                                                                        size={
                                                                            18
                                                                        }
                                                                    />
                                                                </button>
                                                            )}
                                                        {hasPermission(
                                                            Permissions.DELIVERY_DRIVERS_DELETE,
                                                        ) && (
                                                            <button
                                                                onClick={(
                                                                    e,
                                                                ) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteClick(
                                                                        driver.id,
                                                                    );
                                                                }}
                                                                className="workspace-icon-button p-2 text-slate-500 hover:text-red-600 rounded transition-colors"
                                                                title={t(
                                                                    'actions.remove',
                                                                    'Remove',
                                                                )}
                                                            >
                                                                <Trash2
                                                                    size={18}
                                                                />
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-6 py-12 text-center text-slate-500 text-sm"
                                    >
                                        {t('common:no_results')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </WorkspaceTableScroll>
            </div>

            {meta.totalPages > 1 && (
                <div className="mt-6 flex justify-center">
                    <Pagination
                        currentPage={page}
                        totalPages={meta.totalPages}
                        onPageChange={setPage}
                    />
                </div>
            )}

            <ConfirmModal
                isOpen={deleteModal.isOpen}
                onCancel={() =>
                    setDeleteModal({ isOpen: false, driverId: null })
                }
                onConfirm={confirmDelete}
                title={t('delivery:drivers.remove_title', 'Remove Driver')}
                message={t(
                    'delivery:drivers.remove_confirm_message',
                    'Are you sure you want to remove this driver from your store? This action cannot be undone.',
                )}
            />

            {resignationModal.isOpen && (
                <WorkspaceDialog
                    isOpen={true}
                    onClose={() => {
                        setResignationModal({
                            isOpen: false,
                            driverId: null,
                            accept: false,
                        });
                        setResignationRejectionReason('');
                    }}
                    title={
                        <>
                            {resignationModal.accept
                                ? t(
                                      'delivery:drivers.drivers.accept_resignation_title',
                                      'Accept Resignation',
                                  )
                                : t(
                                      'delivery:drivers.drivers.reject_resignation_title',
                                      'Reject Resignation',
                                  )}
                        </>
                    }
                    width="448px"
                >
                    <div className="p-0">
                        <p className="text-sm text-slate-500 font-medium mb-4">
                            {resignationModal.accept
                                ? t(
                                      'delivery:drivers.drivers.accept_resignation_confirm',
                                  )
                                : t(
                                      'delivery:drivers.drivers.reject_resignation_confirm',
                                  )}
                        </p>

                        {!resignationModal.accept && (
                            <div className="mb-4">
                                <label
                                    className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500 mb-1"
                                    htmlFor="field-deliverydriverslist-1"
                                >
                                    {t(
                                        'rejection_reason',
                                        'Reason for rejection',
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <textarea
                                    value={resignationRejectionReason}
                                    onChange={(e) =>
                                        setResignationRejectionReason(
                                            e.target.value,
                                        )
                                    }
                                    placeholder={t(
                                        'rejection_reason_placeholder',
                                        'Please provide a reason...',
                                    )}
                                    className="workspace-textarea w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/50 resize-none h-24"
                                    id="field-deliverydriverslist-1"
                                    aria-label={String(
                                        t(
                                            'rejection_reason',
                                            'Reason for rejection',
                                        ),
                                    )}
                                />
                            </div>
                        )}

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setResignationModal({
                                        isOpen: false,
                                        driverId: null,
                                        accept: false,
                                    });
                                    setResignationRejectionReason('');
                                }}
                                className="workspace-button px-5 py-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-semibold text-sm transition-colors"
                                aria-label={String(
                                    t('common:cancel', 'Cancel'),
                                )}
                            >
                                {t('common:cancel', 'Cancel')}
                            </button>
                            <button
                                onClick={confirmResignationResponse}
                                disabled={
                                    !resignationModal.accept &&
                                    !resignationRejectionReason.trim()
                                }
                                className={
                                    'workspace-button ' +
                                    (clsx(
                                        'px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors shadow-none disabled:opacity-50 disabled:cursor-not-allowed',
                                        resignationModal.accept
                                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                            : 'bg-rose-600 hover:bg-rose-700 text-white',
                                    ) || '')
                                }
                            >
                                {resignationModal.accept
                                    ? t('accept', 'Accept')
                                    : t('reject', 'Reject')}
                            </button>
                        </div>
                    </div>
                </WorkspaceDialog>
            )}
        </div>
    );
};

export default DeliveryDriversList;
