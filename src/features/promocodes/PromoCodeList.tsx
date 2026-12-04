import WorkspaceTableScroll from '../../components/ui/WorkspaceTableScroll';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Plus,
    Edit,
    Trash2,
    Tag,
    Calendar,
    Search,
    Percent,
    DollarSign,
    Power,
    PowerOff,
    Loader2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import promoCodesApi from './api/promocodes.api';
import { toast } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';
import { useCache } from '../../contexts/CacheContext';
import { Permissions } from '../../types/permissions';
import clsx from 'clsx';
import { Pagination } from '../../components/common/Pagination';
import StatusModal from '../../components/common/StatusModal';

const PromoCodeList = () => {
    const { t } = useTranslation(['promocodes', 'common']);
    const { isRTL, language } = useLanguage();
    const { hasPermission } = useAuth();
    const { getCache, setCache, invalidateCache } = useCache();
    const navigate = useNavigate();
    const [promoCodes, setPromoCodes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [promoToDelete, setPromoToDelete] = useState<string | null>(null);

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1); // Reset to page 1 on new search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        fetchPromoCodes();
    }, [page, debouncedSearch]);

    const fetchPromoCodes = async () => {
        try {
            setLoading(true);

            const params = {
                page,
                limit,
                code: debouncedSearch,
            };

            // Check cache first
            const cachedData = getCache<any>('promocodes', params);
            if (cachedData) {
                setPromoCodes(cachedData.data || []);
                setTotalPages(cachedData.meta?.totalPages || 1);
                setTotalItems(cachedData.meta?.total || 0);
                setLoading(false);
                return;
            }

            const response: any = await promoCodesApi.getPromoCodes(params);

            // The backend returns { data: [...], meta: {...} }
            const promoData = response.data || [];
            const meta = response.meta || { totalPages: 1, total: 0 };

            setPromoCodes(promoData);
            setTotalPages(meta.totalPages);
            setTotalItems(meta.total);

            // Cache the data
            setCache('promocodes', { data: promoData, meta }, params);
        } catch (error) {
            console.error('Failed to fetch promo codes', error);
            toast.error('Failed to load promo codes');
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = async (id: string, currentStatus: boolean) => {
        try {
            await promoCodesApi.togglePromoCodeStatus(id);
            setPromoCodes((prev) =>
                prev.map((p) =>
                    p.id === id ? { ...p, isActive: !currentStatus } : p,
                ),
            );
            toast.success(
                t(currentStatus ? 'deactivated' : 'activated', {
                    defaultValue: `Promo code ${!currentStatus ? 'activated' : 'deactivated'}`,
                }),
            );

            // Invalidate cache
            invalidateCache('promocodes');
        } catch (error: any) {
            console.error('Failed to toggle status', error);
            const message =
                error.response?.data?.message ||
                t('common:errorUpdatingStatus');
            const errorMsgKey = Array.isArray(message) ? message[0] : message;
            toast.error(
                t(`common:${errorMsgKey}`, {
                    defaultValue: t('common:errorUpdatingStatus'),
                }),
            );
        }
    };

    const confirmDelete = (id: string) => {
        setPromoToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const handleDelete = async () => {
        if (!promoToDelete) return;

        try {
            await promoCodesApi.deletePromoCode(promoToDelete);
            setPromoCodes((prev) => prev.filter((p) => p.id !== promoToDelete));
            toast.success(t('common:success'));

            // Invalidate cache
            invalidateCache('promocodes');

            // If we're on a page and delete the last item, we should probably go back a page
            if (promoCodes.length === 1 && page > 1) {
                setPage(page - 1);
            } else {
                fetchPromoCodes(); // Refresh data to get next item from next page if available
            }
        } catch (error) {
            console.error('Failed to delete promo code', error);
            toast.error(t('common:errorUpdatingData'));
        } finally {
            setPromoToDelete(null);
        }
    };

    const getStatusColor = (isActive: boolean, expiresAt: string) => {
        const isExpired = expiresAt && new Date(expiresAt) < new Date();
        if (isExpired)
            return 'text-rose-600 bg-rose-50 border-rose-100 dark:bg-rose-900/20 dark:border-rose-900/30';
        if (isActive)
            return 'text-emerald-600 bg-emerald-50 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-900/30';
        return 'text-slate-500 bg-slate-50 border-slate-100 dark:bg-slate-800/50 dark:border-slate-800';
    };

    return (
        <div className="workspace-page p-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="workspace-page-title text-2xl font-semibold text-slate-900 dark:text-white">
                        {t('title')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-500">
                        {t('subtitle')}
                    </p>
                </div>
                {hasPermission(Permissions.PROMO_CODES_CREATE) && (
                    <Link
                        to="/promocodes/new"
                        className="workspace-button flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-lg hover:bg-primary transition-all shadow-none shadow-none dark:shadow-none font-semibold text-sm"
                        aria-label={String(t('createCampaign'))}
                    >
                        <Plus size={18} />
                        <span>{t('createCampaign')}</span>
                    </Link>
                )}
            </div>

            {/* Content Control */}
            <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search
                        className={clsx(
                            'absolute top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none',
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
                                'w-full py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4',
                            ) || '')
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        aria-label={t('searchPlaceholder')}
                    />
                </div>
            </div>

            {/* List Table */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-none overflow-hidden">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table className="workspace-table w-full text-start border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500   text-start">
                                    {t('campaign')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500   text-start">
                                    {t('discount')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500   text-start">
                                    {t('validityPeriod')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500   text-start">
                                    {t('performance')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500   text-start">
                                    {t('status')}
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500   text-end">
                                    {t('actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <Loader2
                                                className="animate-spin text-primary"
                                                size={32}
                                            />
                                            <span className="text-sm text-slate-500">
                                                {t('retrievingCampaigns')}
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : promoCodes.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="max-w-xs mx-auto space-y-2">
                                            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Tag
                                                    className="text-slate-500"
                                                    size={24}
                                                />
                                            </div>
                                            <p className="text-slate-900 dark:text-white font-semibold">
                                                {t('noPromoCodesFound')}
                                            </p>
                                            <p className="text-sm text-slate-500">
                                                {t('launchNewCampaign')}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                promoCodes.map((promo) => (
                                    <tr
                                        key={promo.id}
                                        className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all"
                                    >
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-primary/5 dark:bg-primary rounded-lg flex items-center justify-center text-primary">
                                                    <Tag size={20} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="block font-semibold font-mono text-slate-900 dark:text-white ">
                                                            {promo.code}
                                                        </span>
                                                        {promo.isAutoApply && (
                                                            <span className="bg-primary/10 text-primary text-[11px] px-1.5 py-0.5 rounded font-semibold ">
                                                                {t('autoApply')}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-[11px] text-slate-500 block  font-semibold truncate max-w-[150px]">
                                                            {language === 'ar'
                                                                ? promo.descriptionAr ||
                                                                  promo.description
                                                                : promo.descriptionEn ||
                                                                  promo.description}
                                                        </span>
                                                        {promo.ruleType &&
                                                            promo.ruleType !==
                                                                'none' && (
                                                                <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1 rounded border border-slate-200 dark:border-slate-700">
                                                                    {t(
                                                                        promo.ruleType.replace(
                                                                            /_([a-z])/g,
                                                                            (
                                                                                _: any,
                                                                                c: string,
                                                                            ) =>
                                                                                c.toUpperCase(),
                                                                        ),
                                                                    )}
                                                                </span>
                                                            )}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-1.5">
                                                {promo.type === 'percentage' ? (
                                                    <Percent
                                                        size={14}
                                                        className="text-emerald-500"
                                                    />
                                                ) : (
                                                    <DollarSign
                                                        size={14}
                                                        className="text-emerald-500"
                                                    />
                                                )}
                                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                    {promo.type === 'percentage'
                                                        ? `${promo.value}%`
                                                        : `${Number(promo.value).toFixed(2)} ${t('common:currencySymbol')}`}
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-slate-500 block">
                                                {t('minOrder')}:{' '}
                                                {Number(
                                                    promo.minOrderAmount || 0,
                                                )}{' '}
                                                {t('common:currencySymbol')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-500 font-medium">
                                                    <Calendar size={12} />
                                                    <span>
                                                        {promo.startsAt
                                                            ? new Date(
                                                                  promo.startsAt,
                                                              ).toLocaleDateString()
                                                            : t('immediate')}
                                                    </span>
                                                    <span className="text-slate-500 mx-1">
                                                        {isRTL ? '←' : '→'}
                                                    </span>
                                                    <span>
                                                        {promo.expiresAt
                                                            ? new Date(
                                                                  promo.expiresAt,
                                                              ).toLocaleDateString()
                                                            : t('never')}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="w-32">
                                                <div className="flex justify-between items-end mb-1">
                                                    <span className="text-[11px] font-semibold text-slate-500 ">
                                                        {t('usage')}
                                                    </span>
                                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-500">
                                                        {promo.currentUses} /{' '}
                                                        {promo.maxUses || '∞'}
                                                    </span>
                                                </div>
                                                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-primary transition-all"
                                                        style={{
                                                            width: `${Math.min((promo.currentUses / (promo.maxUses || 100)) * 100, 100)}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold   border ${getStatusColor(promo.isActive, promo.expiresAt)}`}
                                            >
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full ${promo.isActive ? 'bg-current' : 'bg-slate-400'}`}
                                                />
                                                {new Date(promo.expiresAt) <
                                                new Date()
                                                    ? t('expired')
                                                    : promo.isActive
                                                      ? t('active')
                                                      : t('inactive')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex items-center justify-end gap-1">
                                                {hasPermission(
                                                    Permissions.PROMO_CODES_UPDATE,
                                                ) && (
                                                    <>
                                                        <button
                                                            onClick={() =>
                                                                toggleStatus(
                                                                    promo.id,
                                                                    promo.isActive,
                                                                )
                                                            }
                                                            className={
                                                                'workspace-button ' +
                                                                (`p-2 rounded-lg transition-colors ${promo.isActive ? 'text-slate-500 hover:text-rose-500 hover:bg-rose-50' : 'text-slate-500 hover:text-emerald-500 hover:bg-emerald-50'}` ||
                                                                    '')
                                                            }
                                                            title={
                                                                promo.isActive
                                                                    ? t(
                                                                          'deactivate',
                                                                      )
                                                                    : t(
                                                                          'activate',
                                                                      )
                                                            }
                                                        >
                                                            {promo.isActive ? (
                                                                <PowerOff
                                                                    size={18}
                                                                />
                                                            ) : (
                                                                <Power
                                                                    size={18}
                                                                />
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                navigate(
                                                                    `/promocodes/edit/${promo.id}`,
                                                                )
                                                            }
                                                            className="workspace-icon-button p-2 text-slate-500 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                                                            title={t('edit')}
                                                        >
                                                            <Edit size={18} />
                                                        </button>
                                                    </>
                                                )}
                                                {hasPermission(
                                                    Permissions.PROMO_CODES_DELETE,
                                                ) && (
                                                    <button
                                                        onClick={() =>
                                                            confirmDelete(
                                                                promo.id,
                                                            )
                                                        }
                                                        className="workspace-icon-button p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                                        title={t('delete')}
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </WorkspaceTableScroll>

                {/* Pagination */}
                <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-sm text-slate-500">
                            {t('showingResults', { count: totalItems })}
                        </p>
                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={(p) => setPage(p)}
                            isLoading={loading}
                        />
                    </div>
                </div>
            </div>

            <StatusModal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setPromoToDelete(null);
                }}
                type="confirm"
                title={t('deleteConfirmationTitle')}
                message={t('deleteConfirmationMessage')}
                onConfirm={handleDelete}
                confirmText={t('delete')}
                cancelText={t('common:cancel')}
            />
        </div>
    );
};

export default PromoCodeList;
