import WorkspaceDialog from '../../components/ui/WorkspaceDialog';
import WorkspaceIconButton from '../../components/ui/WorkspaceIconButton';
import WorkspaceTableScroll from '../../components/ui/WorkspaceTableScroll';
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    User,
    ShoppingBag,
    DollarSign,
    Calendar,
    Search,
    ArrowUpDown,
    ChevronRight,
    X,
    Loader2,
    TrendingUp,
    TrendingDown,
    Clock,
    Package,
    ArrowLeft,
    Phone,
    MapPin,
    Eye,
    Mail,
    RefreshCw,
    Megaphone,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCache } from '../../contexts/CacheContext';
import { useAuth } from '../../contexts/AuthContext';
import { Permissions } from '../../types/permissions';
import { UserRole } from '../../types/user-role';
import clientsApi from './api/clients.api';
import ordersApi from '../orders/api/orders.api';
import { toast } from '../../utils/toast';
import clsx from 'clsx';
import { Pagination } from '../../components/common/Pagination';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { PromotionAdModal } from '../notification/components/PromotionAdModal';
import { PromotionTargetType } from '../notification/api/promotions.api';

const ClientList = () => {
    const { t, i18n } = useTranslation(['clients', 'common', 'orders']);
    const { isRTL } = useLanguage();
    const navigate = useNavigate();
    const { id } = useParams();
    const { getCache, setCache } = useCache();
    const { hasPermission, user } = useAuth();
    const [clients, setClients] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
    const [selectedClientForPromo, setSelectedClientForPromo] = useState<
        string[]
    >([]);
    const [promoTargetType, setPromoTargetType] = useState<PromotionTargetType>(
        PromotionTargetType.ALL_CLIENTS,
    );
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('createdAt');
    const [order, setOrder] = useState<'ASC' | 'DESC'>('DESC');

    // Pagination State
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    // Search Debounce State
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Side panel state
    const [selectedClient, setSelectedClient] = useState<any>(null);
    const [clientOrders, setClientOrders] = useState<any[]>([]);
    const [loadingOrders, setLoadingOrders] = useState(false);

    // In-page Order Detail state
    const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
    const [selectedOrder, setSelectedOrder] = useState<any>(null);
    const [loadingOrderDetail, setLoadingOrderDetail] = useState(false);
    const [syncing, setSyncing] = useState(false);

    // Search Debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        fetchClients();
    }, [sortBy, order, page, debouncedSearch]);

    // Handle Deep Link
    useEffect(() => {
        if (id) {
            handleDeepLink(id);
        } else {
            setSelectedClient(null);
        }
    }, [id]);

    const handleDeepLink = async (clientId: string) => {
        try {
            setLoadingOrders(true);
            const response: any = await clientsApi.getStoreClient(clientId);
            if (response) {
                setSelectedClient(response);
                setViewMode('list');
                setSelectedOrder(null);

                // Fetch orders
                const ordersResponse: any =
                    await clientsApi.getClientOrders(clientId);
                setClientOrders(
                    ordersResponse.data || ordersResponse.orders || [],
                );
            }
        } catch (error) {
            console.error(
                'Failed to fetch specific client for deep link',
                error,
            );
            toast.error(t('common:errorFetchingData'));
        } finally {
            setLoadingOrders(false);
        }
    };

    // Reset to page 1 when search or sort changes
    useEffect(() => {
        setPage(1);
    }, [debouncedSearch, sortBy, order]);

    const fetchClients = async () => {
        try {
            setLoading(true);
            const params: any = {
                sortBy,
                order,
                page,
                limit,
                search: debouncedSearch || undefined,
            };

            // Check cache first
            const cacheKey = 'clients';
            const cachedData = getCache<any>(cacheKey, params);
            if (cachedData) {
                if (cachedData.data) {
                    setClients(cachedData.data);
                    if (cachedData.pagination) {
                        setTotalPages(cachedData.pagination.totalPages || 1);
                        setTotalItems(
                            cachedData.pagination.total ||
                                cachedData.pagination.totalItems ||
                                0,
                        );
                    } else if (cachedData.meta) {
                        setTotalPages(cachedData.meta.totalPages || 1);
                        setTotalItems(
                            cachedData.meta.total ||
                                cachedData.meta.totalItems ||
                                cachedData.meta.totalCount ||
                                0,
                        );
                    }
                } else if (Array.isArray(cachedData)) {
                    setClients(cachedData);
                    setTotalPages(1);
                    setTotalItems(cachedData.length);
                }
                setLoading(false);
                return;
            }

            const response: any = await clientsApi.getStoreClients(params);

            if (response && response.data) {
                setClients(response.data);
                if (response.pagination) {
                    setTotalPages(response.pagination.totalPages || 1);
                    setTotalItems(
                        response.pagination.total ||
                            response.pagination.totalItems ||
                            0,
                    );
                } else if (response.meta) {
                    setTotalPages(response.meta.totalPages || 1);
                    setTotalItems(
                        response.meta.total ||
                            response.meta.totalItems ||
                            response.meta.totalCount ||
                            0,
                    );
                }
                // Cache the response
                setCache(cacheKey, response, params);
            } else if (Array.isArray(response)) {
                setClients(response);
                setTotalPages(1);
                setTotalItems(response.length);
                // Cache the response
                setCache(cacheKey, response, params);
            } else {
                setClients([]);
                setTotalPages(1);
                setTotalItems(0);
            }
        } catch (error) {
            console.error('Failed to fetch clients', error);
            toast.error(t('common:errorFetchingData'));
            setClients([]);
            setTotalPages(1);
            setTotalItems(0);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchClients();
    };

    const toggleSort = (field: string) => {
        if (sortBy === field) {
            // Cycle: DESC -> ASC -> NONE (Reset to default)
            if (order === 'DESC') {
                setOrder('ASC');
            } else {
                // If it was ASC, reset to default sorting
                setSortBy('createdAt');
                setOrder('DESC');
            }
        } else {
            setSortBy(field);
            setOrder('DESC');
        }
    };

    const viewClientOrders = async (clientData: any) => {
        setSelectedClient(clientData);
        setViewMode('list');
        setSelectedOrder(null);
        try {
            setLoadingOrders(true);
            const response: any = await clientsApi.getClientOrders(
                clientData.customerId,
            );
            setClientOrders(response.data || response.orders || []);
        } catch (error) {
            console.error('Failed to fetch client orders', error);
            toast.error(t('common:errorFetchingData'));
        } finally {
            setLoadingOrders(false);
        }
    };

    const viewOrderDetailInPage = async (orderId: string) => {
        if (
            !hasPermission(Permissions.ORDERS_VIEW) &&
            !hasPermission(Permissions.CLIENTS_VIEW)
        ) {
            toast.error(t('common:noPermission'));
            return;
        }
        try {
            setLoadingOrderDetail(true);
            setViewMode('detail');
            const data = await ordersApi.getOrder(orderId);
            setSelectedOrder(data);
        } catch (error) {
            console.error('Failed to fetch order detail', error);
            toast.error(t('common:errorFetchingData'));
            setViewMode('list');
        } finally {
            setLoadingOrderDetail(false);
        }
    };

    const getStatusColor = (status: string) => {
        if (!status)
            return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/30 dark:text-slate-500 dark:border-slate-800';
        const s = status.toUpperCase();
        switch (s) {
            case 'PENDING':
                return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800';
            case 'CONFIRMED':
                return 'bg-primary/10 text-primary border-primary/20 dark:bg-primary dark:text-primary dark:border-primary/20';
            case 'PREPARING':
                return 'bg-primary/10 text-primary border-primary/20 dark:bg-primary dark:text-primary dark:border-primary/20';
            case 'READY':
                return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800';
            case 'DRIVER_ASSIGNED':
                return 'bg-primary/10 text-primary border-primary/20 dark:bg-primary dark:text-primary dark:border-primary/20';
            case 'OUT_FOR_DELIVERY':
                return 'bg-primary/10 text-primary border-primary/20 dark:bg-primary dark:text-primary dark:border-primary/20';
            case 'DELIVERED':
                return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800';
            case 'CANCELLED':
                return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800';
            case 'RETURNED':
                return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/30 dark:text-slate-500 dark:border-slate-800';
            default:
                return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/30 dark:text-slate-500 dark:border-slate-800';
        }
    };

    const getStatusLabel = (status: string) => {
        if (!status) return '';
        return t('common:' + status.toLowerCase());
    };

    const extractReason = (history: any[]) => {
        if (!history || history.length === 0) return null;
        const relevantRecord = history
            .slice()
            .reverse()
            .find(
                (h) =>
                    h.status?.toUpperCase() === 'CANCELLED' ||
                    h.status?.toUpperCase() === 'RETURNED',
            );
        if (!relevantRecord || !relevantRecord.notes) return null;
        try {
            const notesObj = JSON.parse(relevantRecord.notes);
            return i18n.language.startsWith('ar') ? notesObj.ar : notesObj.en;
        } catch (e) {
            return relevantRecord.notes;
        }
    };

    return (
        <div className="workspace-page relative min-h-screen bg-slate-50 dark:bg-slate-950 p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="workspace-page-title text-2xl font-semibold text-slate-900 dark:text-white  tracking-tight">
                            {t('title')}
                        </h1>
                        <span className="px-2.5 py-0.5 bg-primary/10 text-primary text-[11px] font-semibold rounded  ">
                            {totalItems} {t('common:results')}
                        </span>
                    </div>
                    <p className="text-sm text-slate-500 font-medium">
                        {t('subtitle')}
                    </p>
                </div>

                <form
                    onSubmit={handleSearch}
                    className="workspace-form relative w-full md:w-80"
                >
                    <Search
                        className={clsx(
                            'absolute top-1/2 -translate-y-1/2 text-slate-500',
                            isRTL ? 'right-3' : 'left-3',
                        )}
                        size={18}
                    />
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        className={
                            'workspace-input ' +
                            (clsx(
                                'w-full pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-none',
                                isRTL ? 'pr-10' : 'pl-10',
                            ) || '')
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        aria-label={t('searchPlaceholder')}
                    />
                </form>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        onClick={async () => {
                            try {
                                setSyncing(true);
                                await clientsApi.syncClientStats();
                                toast.success(t('statsSynced'));
                                fetchClients();
                            } catch (error) {
                                toast.error(t('common:errorFetchingData'));
                            } finally {
                                setSyncing(false);
                            }
                        }}
                        disabled={syncing}
                        className="workspace-button flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-emerald-400 transition-all shadow-none hover:shadow-none text-emerald-600 font-semibold text-xs  disabled:opacity-50 whitespace-nowrap"
                        aria-label={String(t('syncStats'))}
                    >
                        <RefreshCw
                            size={16}
                            className={syncing ? 'animate-spin' : ''}
                        />
                        {t('syncStats')}
                    </button>
                    {hasPermission(Permissions.PROMOTION_ADS_VIEW) && (
                        <button
                            onClick={() => navigate('/promotions/history')}
                            className="workspace-button flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-primary/50 transition-all shadow-none hover:shadow-none text-primary font-semibold text-xs  whitespace-nowrap"
                            aria-label={String(
                                t('subscriptions:promotions.history'),
                            )}
                        >
                            <Clock size={16} />
                            {t('subscriptions:promotions.history')}
                        </button>
                    )}
                    {hasPermission(Permissions.PROMOTION_ADS_SEND) && (
                        <button
                            onClick={() =>
                                navigate('/send-promotion?source=clients')
                            }
                            className="workspace-button flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-semibold   hover:bg-primary/90 transition-all shadow-none shadow-none  active:translate-y-0 whitespace-nowrap"
                            aria-label={String(
                                t('subscriptions:promotions.send'),
                            )}
                        >
                            <Megaphone size={16} />
                            {t('subscriptions:promotions.send')}
                        </button>
                    )}
                </div>
            </div>

            {/* Sorting Actions */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <button
                    onClick={() => toggleSort('totalSpent')}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'p-4 rounded-xl border transition-all group',
                            isRTL ? 'text-right' : 'text-left',
                            sortBy === 'totalSpent'
                                ? 'bg-primary border-primary text-white shadow-none shadow-none'
                                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-primary/50',
                        ) || '')
                    }
                    aria-label={String(t('highestSpenders'))}
                >
                    <div className="flex justify-between items-start mb-2">
                        <DollarSign
                            size={20}
                            className={
                                sortBy === 'totalSpent'
                                    ? 'text-white/80'
                                    : 'text-primary'
                            }
                        />
                        {sortBy === 'totalSpent' &&
                            (order === 'DESC' ? (
                                <TrendingUp size={16} />
                            ) : (
                                <TrendingDown size={16} />
                            ))}
                    </div>
                    <p
                        className={clsx(
                            'text-xs font-semibold   mb-1',
                            sortBy === 'totalSpent'
                                ? 'text-white/70'
                                : 'text-slate-500',
                        )}
                    >
                        {t('highestSpenders')}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t('sortByTotalSpent')}
                    </p>
                </button>

                <button
                    onClick={() => toggleSort('totalOrders')}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'p-4 rounded-xl border transition-all group',
                            isRTL ? 'text-right' : 'text-left',
                            sortBy === 'totalOrders'
                                ? 'bg-primary border-primary/20 text-white shadow-none shadow-none'
                                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-primary/20',
                        ) || '')
                    }
                    aria-label={String(t('mostActive'))}
                >
                    <div className="flex justify-between items-start mb-2">
                        <ShoppingBag
                            size={20}
                            className={
                                sortBy === 'totalOrders'
                                    ? 'text-white/80'
                                    : 'text-primary'
                            }
                        />
                        {sortBy === 'totalOrders' &&
                            (order === 'DESC' ? (
                                <TrendingUp size={16} />
                            ) : (
                                <TrendingDown size={16} />
                            ))}
                    </div>
                    <p
                        className={clsx(
                            'text-xs font-semibold   mb-1',
                            sortBy === 'totalOrders'
                                ? 'text-white/70'
                                : 'text-slate-500',
                        )}
                    >
                        {t('mostActive')}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t('sortByTotalOrders')}
                    </p>
                </button>

                <button
                    onClick={() => toggleSort('deliveredOrders')}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'p-4 rounded-xl border transition-all group',
                            isRTL ? 'text-right' : 'text-left',
                            sortBy === 'deliveredOrders'
                                ? 'bg-emerald-600 border-emerald-600 text-white shadow-none shadow-none'
                                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-emerald-400',
                        ) || '')
                    }
                    aria-label={String(t('mostDelivered'))}
                >
                    <div className="flex justify-between items-start mb-2">
                        <Package
                            size={20}
                            className={
                                sortBy === 'deliveredOrders'
                                    ? 'text-white/80'
                                    : 'text-emerald-500'
                            }
                        />
                        {sortBy === 'deliveredOrders' &&
                            (order === 'DESC' ? (
                                <TrendingUp size={16} />
                            ) : (
                                <TrendingDown size={16} />
                            ))}
                    </div>
                    <p
                        className={clsx(
                            'text-xs font-semibold   mb-1',
                            sortBy === 'deliveredOrders'
                                ? 'text-white/70'
                                : 'text-slate-500',
                        )}
                    >
                        {t('mostDelivered')}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t('sortByDeliveredOrders')}
                    </p>
                </button>
            </div>

            {/* Table */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table
                        className={
                            'workspace-table ' +
                            (clsx(
                                'w-full border-collapse',
                                isRTL ? 'text-right' : 'text-left',
                            ) || '')
                        }
                    >
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                                <th className="px-6 py-4">
                                    <button
                                        onClick={() => toggleSort('firstName')}
                                        className="workspace-button flex items-center gap-2 group text-xs font-semibold text-slate-500  "
                                        aria-label={String(
                                            t('clientInformation'),
                                        )}
                                    >
                                        {t('clientInformation')}
                                        <ArrowUpDown
                                            size={14}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        />
                                    </button>
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500  ">
                                    {t('clientSince')}
                                </th>
                                <th className="px-6 py-4">
                                    <button
                                        onClick={() =>
                                            toggleSort('totalOrders')
                                        }
                                        className="workspace-button flex items-center gap-2 group text-xs font-semibold text-slate-500  "
                                        aria-label={String(t('totalOrders'))}
                                    >
                                        {t('totalOrders')}
                                        <ArrowUpDown
                                            size={14}
                                            className={clsx(
                                                'transition-opacity',
                                                sortBy === 'totalOrders'
                                                    ? 'opacity-100 text-primary'
                                                    : 'opacity-0 group-hover:opacity-100',
                                            )}
                                        />
                                    </button>
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500  ">
                                    {t('deliveredOrders')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500  ">
                                    {t('cancelledOrders')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500  ">
                                    {t('returnedOrders')}
                                </th>
                                <th className="px-6 py-4">
                                    <button
                                        onClick={() => toggleSort('totalSpent')}
                                        className="workspace-button flex items-center gap-2 group text-xs font-semibold text-slate-500  "
                                        aria-label={String(t('totalSpent'))}
                                    >
                                        {t('totalSpent')}
                                        <ArrowUpDown
                                            size={14}
                                            className={clsx(
                                                'transition-opacity',
                                                sortBy === 'totalSpent'
                                                    ? 'opacity-100 text-primary'
                                                    : 'opacity-0 group-hover:opacity-100',
                                            )}
                                        />
                                    </button>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="flex flex-col items-center gap-2">
                                            <Loader2
                                                size={32}
                                                className="text-primary animate-spin"
                                            />
                                            <span className="text-sm text-slate-500 font-semibold  ">
                                                {t('syncingClients')}
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : clients.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-6 py-12 text-center text-slate-500 font-semibold  tracking-tight"
                                    >
                                        {t('noClientsMatch')}
                                    </td>
                                </tr>
                            ) : (
                                clients.map((item) => {
                                    const client = item.client;
                                    const stats = item.stats;
                                    return (
                                        <tr
                                            key={item.id}
                                            onClick={() =>
                                                viewClientOrders(item)
                                            }
                                            className="group hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-all cursor-pointer"
                                        >
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                                                        {client?.profileImage ? (
                                                            <ImageWithFallback
                                                                src={
                                                                    client.profileImage
                                                                }
                                                                alt={
                                                                    client.name ||
                                                                    'Client'
                                                                }
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <User size={24} />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h3 className="workspace-card-title font-semibold text-slate-900 dark:text-white  tracking-tight">
                                                            {client?.name ||
                                                                t(
                                                                    'anonymousUser',
                                                                )}
                                                        </h3>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-500 text-sm font-semibold">
                                                    <Calendar
                                                        size={14}
                                                        className="text-slate-500"
                                                    />
                                                    <span>
                                                        {new Date(
                                                            item.createdAt,
                                                        ).toLocaleDateString()}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg group-hover:bg-primary/5 dark:group-hover:bg-primary transition-colors">
                                                    <ShoppingBag
                                                        size={14}
                                                        className="text-slate-500 group-hover:text-primary"
                                                    />
                                                    <span className="font-semibold text-slate-900 dark:text-white">
                                                        {stats?.totalOrders ||
                                                            0}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/10 rounded-lg">
                                                    <Package
                                                        size={14}
                                                        className="text-emerald-500"
                                                    />
                                                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                                        {stats?.deliveredOrders ||
                                                            0}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-rose-50 dark:bg-rose-900/10 rounded-lg">
                                                    <X
                                                        size={14}
                                                        className="text-rose-500"
                                                    />
                                                    <span className="font-semibold text-rose-700 dark:text-rose-400">
                                                        {stats?.cancelledOrders ||
                                                            0}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/10 rounded-lg">
                                                    <ArrowLeft
                                                        size={14}
                                                        className="text-amber-500"
                                                    />
                                                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                                                        {stats?.returnedOrders ||
                                                            0}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex flex-col">
                                                    <span className="text-primary font-semibold text-lg tracking-tight">
                                                        {Number(
                                                            stats?.totalSpent ||
                                                                0,
                                                        ).toFixed(2)}{' '}
                                                        {t(
                                                            'common:currencySymbol',
                                                        )}
                                                    </span>
                                                    <span className="text-[11px] font-semibold text-slate-500 ">
                                                        {t('avg')}{' '}
                                                        {Number(
                                                            stats?.averageOrderValue ||
                                                                0,
                                                        ).toFixed(2)}{' '}
                                                        {t(
                                                            'common:currencySymbol',
                                                        )}
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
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

            {/* Side Panel (Contextual View) */}
            <WorkspaceDialog
                isOpen={!!selectedClient}
                onClose={() => setSelectedClient(null)}
                title={
                    viewMode === 'list' ? t('orderHistory') : t('orderDetails')
                }
                description={selectedClient?.client?.name}
                placement="end"
                width="640px"
                className="workspace-client-drawer"
                leading={
                    viewMode === 'detail' ? (
                        <WorkspaceIconButton
                            type="button"
                            action="back"
                            onClick={() => setViewMode('list')}
                        >
                            <ArrowLeft
                                size={18}
                                className={isRTL ? 'rotate-180' : ''}
                            />
                        </WorkspaceIconButton>
                    ) : undefined
                }
            >
                {/* Panel Header */}
                {/* Panel Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                    {viewMode === 'list' ? (
                        // --- LIST VIEW ---
                        loadingOrders ? (
                            <div className="flex flex-col items-center justify-center h-full gap-3">
                                <Loader2
                                    size={32}
                                    className="text-primary animate-spin"
                                />
                                <p className="text-xs font-semibold text-slate-500  ">
                                    {t('retrievingPurchases')}
                                </p>
                            </div>
                        ) : clientOrders.length === 0 ? (
                            <div className="text-center py-20">
                                <ShoppingBag
                                    size={48}
                                    className="mx-auto text-slate-100 mb-4"
                                />
                                <p className="font-semibold text-slate-500 text-sm">
                                    {t('noRecentOrders')}
                                </p>
                            </div>
                        ) : (
                            clientOrders.map((order) => (
                                <div
                                    key={order.id}
                                    onClick={() =>
                                        viewOrderDetailInPage(order.id)
                                    }
                                    className="workspace-panel p-5 bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-primary/30 hover:shadow-none hover:shadow-none transition-all group cursor-pointer"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-mono text-[11px] font-semibold text-slate-500  tracking-tight">
                                                    #{order.id.slice(0, 8)}
                                                </span>
                                                <span
                                                    className={clsx(
                                                        'px-2 py-0.5 rounded text-[11px] font-semibold  ',
                                                        getStatusColor(
                                                            order.status,
                                                        ),
                                                    )}
                                                >
                                                    {getStatusLabel(
                                                        order.status,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500  tracking-tight">
                                                <Clock size={12} />
                                                <span>
                                                    {new Date(
                                                        order.createdAt,
                                                    ).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                        <div
                                            className={clsx(
                                                isRTL
                                                    ? 'text-left'
                                                    : 'text-right',
                                            )}
                                        >
                                            <p className="text-lg font-semibold text-slate-900 dark:text-white leading-tight">
                                                {Number(order.total).toFixed(2)}{' '}
                                                {t('common:currencySymbol')}
                                            </p>
                                            <p className="text-[11px] font-semibold text-slate-500  tracking-tight">
                                                {t('orders:itemsCount', {
                                                    count:
                                                        order.items?.length ||
                                                        0,
                                                })}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 pt-4 border-t border-slate-50 dark:border-slate-800/50">
                                        <div className="flex -space-x-2">
                                            {order.items
                                                ?.slice(0, 3)
                                                .map((item: any, i: number) => (
                                                    <div
                                                        key={i}
                                                        title={item.productName}
                                                        className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center overflow-hidden"
                                                    >
                                                        {item.product
                                                            ?.coverImage ? (
                                                            <ImageWithFallback
                                                                src={
                                                                    item.product
                                                                        .coverImage
                                                                }
                                                                alt={
                                                                    item.productName ||
                                                                    'Product'
                                                                }
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <Package
                                                                size={14}
                                                                className="text-slate-500"
                                                            />
                                                        )}
                                                    </div>
                                                ))}
                                            {order.items?.length > 3 && (
                                                <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[11px] font-semibold text-slate-500">
                                                    +{order.items.length - 3}
                                                </div>
                                            )}
                                        </div>
                                        <span className="flex-1" />
                                        <button
                                            className="workspace-button flex items-center gap-1 text-[11px] font-semibold text-primary   group-hover:gap-2 transition-all"
                                            aria-label={String(
                                                t('orders:viewDetails'),
                                            )}
                                        >
                                            {t('orders:viewDetails')}
                                            <ChevronRight
                                                size={14}
                                                className={
                                                    isRTL ? 'rotate-180' : ''
                                                }
                                            />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )
                    ) : // --- DETAIL VIEW ---
                    loadingOrderDetail ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3">
                            <Loader2
                                size={32}
                                className="text-primary animate-spin"
                            />
                            <p className="text-xs font-semibold text-slate-500  ">
                                {t('common:loading')}
                            </p>
                        </div>
                    ) : (
                        selectedOrder && (
                            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                                {/* Simplified Detail UI */}
                                <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex justify-between items-center">
                                    <div>
                                        <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                            {t('orderStatus')}
                                        </p>
                                        <span
                                            className={clsx(
                                                'px-3 py-1 rounded-full text-xs font-semibold   border',
                                                getStatusColor(
                                                    selectedOrder.status,
                                                ),
                                            )}
                                        >
                                            {getStatusLabel(
                                                selectedOrder.status,
                                            )}
                                        </span>
                                    </div>
                                    <div
                                        className={clsx(
                                            isRTL ? 'text-left' : 'text-right',
                                        )}
                                    >
                                        <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                            {t('placedOn')}
                                        </p>
                                        <p className="text-sm font-semibold text-slate-900 dark:text-white  tracking-tight">
                                            {new Date(
                                                selectedOrder.createdAt,
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                {(selectedOrder.status?.toUpperCase() ===
                                    'CANCELLED' ||
                                    selectedOrder.status?.toUpperCase() ===
                                        'RETURNED') && (
                                    <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-xl border border-rose-100 dark:border-rose-900/50">
                                        <p className="text-[11px] font-semibold text-rose-500   mb-1">
                                            {selectedOrder.status?.toUpperCase() ===
                                            'CANCELLED'
                                                ? t('orders:cancellationReason')
                                                : t('orders:returnOrder')}
                                        </p>
                                        <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                                            {extractReason(
                                                selectedOrder.statusHistory,
                                            ) || t('common:noResults')}
                                        </p>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <h3 className="workspace-card-title text-xs font-semibold text-slate-500  ">
                                        {t('purchasedItems')}
                                    </h3>
                                    <div className="space-y-2">
                                        {selectedOrder.items?.map(
                                            (item: any) => (
                                                <div
                                                    key={item.id}
                                                    className="workspace-panel flex gap-4 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-800"
                                                >
                                                    <div className="w-12 h-12 bg-slate-50 dark:bg-slate-700 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                                                        {item.product
                                                            ?.coverImage ? (
                                                            <ImageWithFallback
                                                                src={
                                                                    item.product
                                                                        .coverImage
                                                                }
                                                                alt={
                                                                    item.productName ||
                                                                    'Product'
                                                                }
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <Package
                                                                size={20}
                                                                className="text-slate-500"
                                                            />
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex justify-between items-start">
                                                            <p className="font-semibold text-slate-900 dark:text-white text-sm truncate  tracking-tight">
                                                                {
                                                                    item.productName
                                                                }
                                                            </p>
                                                            <p className="font-semibold text-slate-900 dark:text-white text-sm tracking-tight">
                                                                {Number(
                                                                    item.price *
                                                                        item.quantity,
                                                                ).toFixed(
                                                                    2,
                                                                )}{' '}
                                                                {t(
                                                                    'common:currencySymbol',
                                                                )}
                                                            </p>
                                                        </div>
                                                        <p className="text-xs text-slate-500 font-semibold  tracking-tight">
                                                            {t('qty')}:{' '}
                                                            {item.quantity} ×{' '}
                                                            {Number(
                                                                item.price,
                                                            ).toFixed(2)}{' '}
                                                            {t(
                                                                'common:currencySymbol',
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>

                                {/* Financial Summary */}
                                <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3">
                                    <div className="flex justify-between text-xs font-semibold text-slate-500  tracking-tight">
                                        <span>{t('subtotal')}</span>
                                        <span className="text-slate-900 dark:text-white">
                                            {Number(
                                                selectedOrder.subtotal,
                                            ).toFixed(2)}{' '}
                                            {t('common:currencySymbol')}
                                        </span>
                                    </div>
                                    {Number(selectedOrder.promoDiscount) >
                                        0 && (
                                        <div className="flex justify-between text-xs font-semibold text-emerald-500  tracking-tight">
                                            <span>{t('discount')}</span>
                                            <span>
                                                -
                                                {Number(
                                                    selectedOrder.promoDiscount,
                                                ).toFixed(2)}{' '}
                                                {t('common:currencySymbol')}
                                            </span>
                                        </div>
                                    )}
                                    {Number(selectedOrder.deliveryFee) > 0 && (
                                        <div className="flex justify-between text-xs font-semibold text-slate-500  tracking-tight">
                                            <span>{t('delivery')}</span>
                                            <span className="text-slate-900 dark:text-white">
                                                +
                                                {Number(
                                                    selectedOrder.deliveryFee,
                                                ).toFixed(2)}{' '}
                                                {t('common:currencySymbol')}
                                            </span>
                                        </div>
                                    )}
                                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
                                        <span className="text-sm font-semibold text-slate-900 dark:text-white  ">
                                            {t('totalPaid')}
                                        </span>
                                        <span className="text-2xl font-semibold text-primary tracking-tight">
                                            {Number(
                                                selectedOrder.total,
                                            ).toFixed(2)}{' '}
                                            {t('common:currencySymbol')}
                                        </span>
                                    </div>
                                </div>

                                {/* Delivery Info */}
                                <div className="space-y-4">
                                    <h3 className="workspace-card-title text-xs font-semibold text-slate-500  ">
                                        {t('logistics')}
                                    </h3>
                                    <div className="workspace-panel p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-none">
                                        <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-500">
                                            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary overflow-hidden">
                                                {selectedOrder.client
                                                    ?.profileImage ||
                                                selectedOrder.clientInfo
                                                    ?.profileImage ? (
                                                    <ImageWithFallback
                                                        src={
                                                            selectedOrder.client
                                                                ?.profileImage ||
                                                            selectedOrder
                                                                .clientInfo
                                                                ?.profileImage
                                                        }
                                                        alt={
                                                            selectedOrder.client
                                                                ?.name ||
                                                            selectedOrder
                                                                .clientInfo
                                                                ?.name
                                                        }
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <User size={14} />
                                                )}
                                            </div>
                                            <span className=" tracking-tight">
                                                {selectedOrder.clientInfo
                                                    ?.name ||
                                                    selectedOrder.client?.name}
                                            </span>
                                        </div>

                                        <div className="flex items-start gap-3 text-sm font-semibold text-slate-700 dark:text-slate-500">
                                            <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
                                                <MapPin size={16} />
                                            </div>
                                            <div className="flex flex-col gap-0.5 min-w-0">
                                                <span className=" tracking-tight truncate">
                                                    {selectedOrder.deliveryAddress
                                                        ? isRTL
                                                            ? `${selectedOrder.deliveryAddress.townArName}, ${selectedOrder.deliveryAddress.placeArName}`
                                                            : `${selectedOrder.deliveryAddress.townEnName}, ${selectedOrder.deliveryAddress.placeEnName}`
                                                        : t('pickup')}
                                                </span>
                                                {selectedOrder.deliveryAddress
                                                    ?.addressDetails && (
                                                    <span className="text-xs font-medium text-slate-500 normal-case leading-relaxed">
                                                        {
                                                            selectedOrder
                                                                .deliveryAddress
                                                                .addressDetails
                                                        }
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {selectedOrder.deliveryAddress &&
                                            (selectedOrder.deliveryAddress
                                                .phone ||
                                                selectedOrder.deliveryAddress
                                                    .email) && (
                                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                                    <p className="text-[11px] font-semibold text-slate-500   leading-none mb-1">
                                                        {t(
                                                            'orders:contactForDelivery',
                                                        )}
                                                    </p>
                                                    {selectedOrder
                                                        .deliveryAddress
                                                        .phone && (
                                                        <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-500">
                                                            <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
                                                                <Phone
                                                                    size={14}
                                                                />
                                                            </div>
                                                            <span className="tracking-tight">
                                                                {
                                                                    selectedOrder
                                                                        .deliveryAddress
                                                                        .phone
                                                                }
                                                            </span>
                                                        </div>
                                                    )}
                                                    {selectedOrder
                                                        .deliveryAddress
                                                        .email && (
                                                        <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-500">
                                                            <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
                                                                <Mail
                                                                    size={14}
                                                                />
                                                            </div>
                                                            <span className="truncate">
                                                                {
                                                                    selectedOrder
                                                                        .deliveryAddress
                                                                        .email
                                                                }
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                    </div>
                                </div>

                                {/* Order Notes */}
                                {selectedOrder.notes && (
                                    <div className="space-y-3">
                                        <h3 className="workspace-card-title text-xs font-semibold text-slate-500  ">
                                            {t('orders:orderNotes')}
                                        </h3>
                                        <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/10 rounded-2xl relative overflow-hidden group">
                                            <div className="absolute top-0 bottom-0 left-0 w-1 bg-amber-400/50" />
                                            <p className="text-sm font-medium text-amber-950 dark:text-amber-200 leading-relaxed italic">
                                                "{selectedOrder.notes}"
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    )}
                </div>
                {/* Panel Footer */}{' '}
                {viewMode === 'list' && (
                    <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            <div className="workspace-panel col-span-2 sm:col-span-1 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                    {t('lifetimeValue')}
                                </p>
                                <p className="text-lg font-semibold text-primary">
                                    {Number(
                                        selectedClient?.stats?.totalSpent || 0,
                                    ).toFixed(2)}{' '}
                                    {t('common:currencySymbol')}
                                </p>
                            </div>
                            <div className="workspace-panel p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                    {t('totalOrders')}
                                </p>
                                <p className="text-lg font-semibold text-slate-900 dark:text-white ">
                                    {selectedClient?.stats?.totalOrders || 0}
                                </p>
                            </div>
                            <div className="workspace-panel p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                    {t('deliveredOrders')}
                                </p>
                                <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400 ">
                                    {selectedClient?.stats?.deliveredOrders ||
                                        0}
                                </p>
                            </div>
                            <div className="workspace-panel p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                    {t('cancelledOrders')}
                                </p>
                                <p className="text-lg font-semibold text-rose-600 dark:text-rose-400 ">
                                    {selectedClient?.stats?.cancelledOrders ||
                                        0}
                                </p>
                            </div>
                            <div className="workspace-panel p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                <p className="text-[11px] font-semibold text-slate-500   mb-1">
                                    {t('returnedOrders')}
                                </p>
                                <p className="text-lg font-semibold text-amber-600 dark:text-amber-400 ">
                                    {selectedClient?.stats?.returnedOrders || 0}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
                {viewMode === 'detail' &&
                    selectedOrder &&
                    (hasPermission(Permissions.ORDERS_VIEW) ||
                        hasPermission(Permissions.CLIENTS_VIEW)) &&
                    user?.role !== UserRole.EMPLOYEE && (
                        <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                            <button
                                onClick={() =>
                                    navigate(`/orders/${selectedOrder.id}`)
                                }
                                className="workspace-button w-full py-3 bg-slate-900 dark:bg-primary text-white font-semibold   text-xs rounded-xl hover:opacity-90 transition-all flex items-center justify-center gap-2"
                                aria-label={String(t('goToOrderFulfillment'))}
                            >
                                <Eye size={16} />
                                {t('goToOrderFulfillment')}
                            </button>
                        </div>
                    )}
            </WorkspaceDialog>
        </div>
    );
};

export default ClientList;
