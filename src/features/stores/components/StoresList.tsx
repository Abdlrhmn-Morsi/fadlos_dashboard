import WorkspaceIconButton from '../../../components/ui/WorkspaceIconButton';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useEffect, useState } from 'react';
import { useRecoilState } from 'recoil';
import StoreStatusModal from './StoreStatusModal';
import { useNavigate } from 'react-router-dom';
import {
    Store,
    Search,
    MapPin,
    MoreVertical,
    CheckCircle,
    XCircle,
    Clock,
    ShieldAlert,
    Eye,
    BadgeCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getStores, getStoreStatsSummary } from '../api/stores.api';
import { getCities } from '../../cities/api/cities.api';
import {
    storesState,
    storesLoadingState,
    storesFiltersState,
    storesPaginationState,
} from '../store/stores.store';
import { useLanguage } from '../../../contexts/LanguageContext';
import clsx from 'clsx';
import { Pagination } from '../../../components/common/Pagination';

const StoresList = () => {
    const { t } = useTranslation(['stores', 'common']);
    const navigate = useNavigate();
    const { isRTL } = useLanguage();
    const [stores, setStores] = useRecoilState(storesState);
    const [loading, setLoading] = useRecoilState(storesLoadingState);
    const [filters, setFilters] = useRecoilState(storesFiltersState);
    const [pagination, setPagination] = useRecoilState(storesPaginationState);
    const [selectedStore, setSelectedStore] = useState<any>(null);
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
    const [statsSummary, setStatsSummary] = useState<any>(null);
    const [cities, setCities] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState(filters.search);

    const fetchStatsSummary = async () => {
        try {
            const stats = await getStoreStatsSummary();
            setStatsSummary(stats);
        } catch (error) {
            console.error('Failed to fetch store stats summary:', error);
        }
    };

    const fetchCities = async () => {
        try {
            const data = await getCities();
            setCities(data);
        } catch (error) {
            console.error('Failed to fetch cities:', error);
        }
    };

    const fetchStores = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.page,
                limit: pagination.limit,
                search: filters.search,
                status: filters.status,
                cityId: filters.cityId,
            };

            const { stores, meta } = await getStores(params);
            setStores(stores);
            setPagination((prev: any) => ({
                ...prev,
                total: meta.total,
                totalPages: meta.totalPages,
            }));
        } catch (error) {
            console.error('Failed to fetch stores:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStores();
    }, [pagination.page, filters.status, filters.cityId, filters.search]);

    useEffect(() => {
        fetchStatsSummary();
        fetchCities();
    }, []);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchTerm !== filters.search) {
                setFilters((prev) => ({ ...prev, search: searchTerm }));
                setPagination((prev) => ({ ...prev, page: 1 }));
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPagination((prev: any) => ({ ...prev, page: 1 }));
        fetchStores();
    };

    const getStatusBadge = (status: string) => {
        const baseClass =
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold';
        const s = status?.toUpperCase();
        switch (s) {
            case 'ACTIVE':
                return (
                    <span
                        className={`${baseClass} bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-lg`}
                    >
                        <CheckCircle size={12} /> {t('common:active')}
                    </span>
                );
            case 'INACTIVE':
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500 rounded-lg`}
                    >
                        <XCircle size={12} /> {t('common:inactive')}
                    </span>
                );
            case 'PENDING':
                return (
                    <span
                        className={`${baseClass} bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-lg`}
                    >
                        <Clock size={12} /> {t('common:pending')}
                    </span>
                );
            case 'SUSPENDED':
                return (
                    <span
                        className={`${baseClass} bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 rounded-lg`}
                    >
                        <ShieldAlert size={12} /> {t('common:suspended')}
                    </span>
                );
            default:
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-500 rounded-lg`}
                    >
                        {status}
                    </span>
                );
        }
    };

    const handleOpenStatusModal = (store: any) => {
        setSelectedStore(store);
        setIsStatusModalOpen(true);
    };

    return (
        <div className="workspace-page list-page-container p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary-light rounded-lg animate-float">
                        <Store size={24} className="text-primary" />
                    </div>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                        {t('title')}
                    </h1>
                </div>

                <div className="workspace-directory-filters flex flex-wrap gap-3">
                    <select
                        className="workspace-select store-directory-filter px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-500 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all shadow-none"
                        value={filters.cityId}
                        onChange={(e) => {
                            setFilters((prev: any) => ({
                                ...prev,
                                cityId: e.target.value,
                            }));
                            setPagination((prev: any) => ({
                                ...prev,
                                page: 1,
                            }));
                        }}
                        aria-label={String(
                            t('common:allCities', {
                                defaultValue: 'All Cities',
                            }),
                        )}
                    >
                        <option value="">
                            {t('common:allCities', {
                                defaultValue: 'All Cities',
                            })}
                        </option>
                        {cities.map((city) => (
                            <option key={city.id} value={city.id}>
                                {isRTL ? city.arName : city.enName}
                            </option>
                        ))}
                    </select>

                    <select
                        className="workspace-select store-directory-filter px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-500 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all shadow-none"
                        value={filters.status}
                        onChange={(e) => {
                            setFilters((prev: any) => ({
                                ...prev,
                                status: e.target.value,
                            }));
                            setPagination((prev: any) => ({
                                ...prev,
                                page: 1,
                            }));
                        }}
                        aria-label={String(t('common:allStatuses'))}
                    >
                        <option value="">{t('common:allStatuses')}</option>
                        <option value="active">{t('common:active')}</option>
                        <option value="pending">{t('common:pending')}</option>
                        <option value="suspended">
                            {t('common:suspended')}
                        </option>
                        <option value="inactive">{t('common:inactive')}</option>
                    </select>

                    <div className="relative group">
                        <Search
                            size={18}
                            className="absolute top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors start-4"
                        />
                        <input
                            type="text"
                            placeholder={t('searchPlaceholder')}
                            className="workspace-input py-3 w-full md:w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all shadow-none group- text-slate-900 dark:text-slate-100 ps-11 pe-4"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            aria-label={t('searchPlaceholder')}
                        />
                    </div>
                </div>
            </div>

            {/* Stats Summary Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
                <div className="workspace-panel bg-white dark:bg-slate-900 p-5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-none">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg">
                            <CheckCircle size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500   leading-none mb-1">
                                {t('activeMerchants')}
                            </p>
                            <h2 className="text-xl font-semibold text-slate-900 dark:text-white leading-none">
                                {statsSummary?.active || 0}
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="workspace-panel bg-white dark:bg-slate-900 p-5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-none">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-lg">
                            <Clock size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500   leading-none mb-1">
                                {t('common:pending')}
                            </p>
                            <h2 className="text-xl font-semibold text-slate-900 dark:text-white leading-none">
                                {statsSummary?.pending || 0}
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="workspace-panel bg-white dark:bg-slate-900 p-5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-none">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-lg">
                            <ShieldAlert size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500   leading-none mb-1">
                                {t('common:suspended')}
                            </p>
                            <h2 className="text-xl font-semibold text-slate-900 dark:text-white leading-none">
                                {statsSummary?.suspended || 0}
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="workspace-panel bg-white dark:bg-slate-900 p-5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-none">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-500 rounded-lg">
                            <XCircle size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500   leading-none mb-1">
                                {t('common:inactive')}
                            </p>
                            <h2 className="text-xl font-semibold text-slate-900 dark:text-white leading-none">
                                {statsSummary?.inactive || 0}
                            </h2>
                        </div>
                    </div>
                </div>
            </div>

            <div className="table-container">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-32 gap-6">
                        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-lg animate-spin" />
                        <div className="text-slate-500 font-semibold   text-xs">
                            {t('syncing')}
                        </div>
                    </div>
                ) : (
                    <WorkspaceTableScroll className="overflow-x-auto custom-scrollbar">
                        <table className="workspace-table w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-50/80 dark:bg-slate-800/80">
                                    <th className="table-header-cell">
                                        {t('merchantEntity')}
                                    </th>
                                    <th className="table-header-cell">
                                        {t('legalOwner')}
                                    </th>
                                    <th className="table-header-cell">
                                        {t('deployment')}
                                    </th>
                                    <th className="table-header-cell">
                                        {t('operationalStatus')}
                                    </th>
                                    <th className="table-header-cell text-start">
                                        {t('commercialStats')}
                                    </th>
                                    <th className="table-header-cell text-end">
                                        {t('common:actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                {stores.length > 0 ? (
                                    stores.map((store: any) => (
                                        <tr
                                            key={store.id}
                                            className="table-row group"
                                        >
                                            <td className="table-cell">
                                                <div className="flex items-center gap-4">
                                                    {store.logo ? (
                                                        <img
                                                            src={store.logo}
                                                            alt="Image"
                                                            aria-hidden="true"
                                                            className="w-11 h-11 rounded-lg object-cover shadow-none shadow-none dark:shadow-slate-900/50 border border-white dark:border-slate-700"
                                                        />
                                                    ) : (
                                                        <div className="w-11 h-11 rounded-lg bg-slate-900 dark:bg-slate-800 flex items-center justify-center text-white font-semibold shadow-none shadow-none dark:shadow-slate-900/50 rotate-2  transition-transform">
                                                            {(isRTL
                                                                ? store.nameAr ||
                                                                  store.name
                                                                : store.name ||
                                                                  store.nameAr
                                                            )
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div
                                                        className="cursor-pointer"
                                                        onClick={() =>
                                                            navigate(
                                                                `/stores/${store.id}`,
                                                            )
                                                        }
                                                    >
                                                        <div className="flex items-center gap-1.5 group">
                                                            <div className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors hover:underline">
                                                                {isRTL
                                                                    ? store.nameAr ||
                                                                      store.name
                                                                    : store.name ||
                                                                      store.nameAr}
                                                            </div>
                                                            {store.isVerified && (
                                                                <BadgeCheck
                                                                    size={16}
                                                                    className="text-primary fill-primary/10"
                                                                />
                                                            )}
                                                        </div>
                                                        <div className="text-xs font-semibold text-slate-500  tracking-tight">
                                                            {isRTL
                                                                ? store
                                                                      .businessType
                                                                      ?.ar_name ||
                                                                  store
                                                                      .businessType
                                                                      ?.en_name
                                                                : store
                                                                      .businessType
                                                                      ?.en_name}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                <div className="text-sm font-semibold text-slate-700 dark:text-slate-500">
                                                    {store.owner?.name}
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-500">
                                                    <MapPin
                                                        size={14}
                                                        className="text-primary"
                                                    />
                                                    <span className="text-sm font-semibold">
                                                        {store.towns &&
                                                        store.towns.length > 0
                                                            ? isRTL
                                                                ? store.towns[0]
                                                                      .arName ||
                                                                  store.towns[0]
                                                                      .enName
                                                                : store.towns[0]
                                                                      .enName
                                                            : t('notSet')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                {getStatusBadge(store.status)}
                                            </td>
                                            <td className="table-cell">
                                                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                    {store.totalOrders || 0}{' '}
                                                    {t('orders')}
                                                </div>
                                                <div className="text-xs font-semibold text-slate-500 mt-0.5">
                                                    $
                                                    {(
                                                        store.totalRevenue || 0
                                                    ).toLocaleString()}{' '}
                                                    {t('revenue')}
                                                </div>
                                            </td>
                                            <td className="table-cell text-end">
                                                <div className="flex items-center gap-1 justify-end">
                                                    <button
                                                        onClick={() =>
                                                            navigate(
                                                                `/stores/${store.id}`,
                                                            )
                                                        }
                                                        className="workspace-icon-button p-3 text-slate-500 hover:text-primary hover:bg-primary/5 dark:hover:bg-primary rounded-lg transition-all active:scale-90"
                                                        title={t('common:view')}
                                                    >
                                                        <Eye size={20} />
                                                    </button>
                                                    <WorkspaceIconButton
                                                        onClick={() =>
                                                            handleOpenStatusModal(
                                                                store,
                                                            )
                                                        }
                                                        className="workspace-icon-button p-3 text-slate-500 hover:text-primary hover:bg-primary-light rounded-lg transition-all active:scale-90"
                                                        action="actions"
                                                    >
                                                        <MoreVertical
                                                            size={20}
                                                        />
                                                    </WorkspaceIconButton>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="text-center py-32"
                                        >
                                            <div className="flex flex-col items-center gap-3">
                                                <Store
                                                    size={48}
                                                    className="text-slate-200"
                                                />
                                                <div className="text-slate-500 font-semibold text-sm tracking-tight italic">
                                                    {t('noStoresFound')}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </WorkspaceTableScroll>
                )}
            </div>

            <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(p) =>
                    setPagination((prev: any) => ({ ...prev, page: p }))
                }
                isLoading={loading}
            />

            <StoreStatusModal
                isOpen={isStatusModalOpen}
                store={selectedStore}
                onClose={() => setIsStatusModalOpen(false)}
                onSuccess={fetchStores}
            />
        </div>
    );
};

export default StoresList;
