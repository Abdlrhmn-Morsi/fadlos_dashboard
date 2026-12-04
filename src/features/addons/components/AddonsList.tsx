import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Package, PackageOpen } from 'lucide-react';
import clsx from 'clsx';
import { useNavigate, useSearchParams } from 'react-router-dom';
import addonsApi from '../api/addons.api';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { toast } from '../../../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useCache } from '../../../contexts/CacheContext';
import { Permissions } from '../../../types/permissions';
import { Pagination } from '../../../components/common/Pagination';
import { Addon } from '../models/addon.model';

const AddonsList = () => {
    const { user, hasPermission } = useAuth();
    const navigate = useNavigate();
    const { t } = useTranslation(['addons', 'common', 'dashboard']);
    const { isRTL } = useLanguage();
    const [searchParams] = useSearchParams();
    const storeId = searchParams.get('storeId');
    const { getCache, setCache, invalidateCache } = useCache();

    const [addons, setAddons] = useState<Addon[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    const [statusToggleItem, setStatusToggleItem] = useState<any>(null);
    const isSystemAdmin =
        user?.role === 'admin' || user?.role === 'super_admin';

    useEffect(() => {
        const timer = setTimeout(
            () => {
                fetchAddons();
            },
            searchTerm ? 300 : 0,
        );
        return () => clearTimeout(timer);
    }, [page, searchTerm]);

    const fetchAddons = async () => {
        try {
            setLoading(true);
            const params: any = {
                page,
                limit,
                search: searchTerm || undefined,
                storeId: storeId || undefined,
            };

            const cacheKey = 'addons';
            const cachedData = getCache<any>(cacheKey, params);
            if (cachedData) {
                setAddons(cachedData.data || []);
                setLoading(false);
                return;
            }

            const res: any = await addonsApi.getAddons(params);
            const data = res.data || [];
            const meta = res.meta;

            setAddons(data);
            if (meta) {
                setTotalPages(meta.totalPages || 1);
            }
            setCache(cacheKey, res, params);
        } catch (error) {
            console.error('Failed to fetch addons', error);
            toast.error(t('loadFailed'));
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id: string) => {
        setDeleteId(id);
        setConfirmOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        try {
            await addonsApi.deleteAddon(deleteId);
            toast.success(t('deleteSuccess'));
            setAddons((prev) => prev.filter((a) => a.id !== deleteId));
            invalidateCache('addons');
        } catch (error) {
            console.error('Failed to delete addon', error);
            toast.error(t('deleteFailed'));
        } finally {
            setConfirmOpen(false);
            setDeleteId(null);
        }
    };

    const confirmStatusToggle = async () => {
        if (!statusToggleItem) return;
        try {
            await addonsApi.toggleStatus(
                statusToggleItem.id,
                !statusToggleItem.isActive,
            );
            toast.success(
                t('common:success', {
                    defaultValue: 'Status updated via toggle',
                }),
            );
            setAddons((prev) =>
                prev.map((a) =>
                    a.id === statusToggleItem.id
                        ? { ...a, isActive: !statusToggleItem.isActive }
                        : a,
                ),
            );
            invalidateCache('addons');
        } catch (error: any) {
            console.error('Failed to update status', error);
            toast.error(
                t('common:error', { defaultValue: 'Failed to update status' }),
            );
        } finally {
            setStatusToggleItem(null);
        }
    };

    return (
        <div className="workspace-page p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={isRTL ? 'text-right' : 'text-left'}>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                        {t('title')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-500 mt-1">
                        {t('subtitle')}
                    </p>
                </div>
                {hasPermission(Permissions.ADDONS_CREATE) && !storeId && (
                    <button
                        onClick={() => navigate('/addons/new')}
                        className="workspace-button flex items-center gap-2 bg-primary hover:bg-primary text-white px-5 py-2.5 rounded-lg shadow-none hover:shadow-none transition-all duration-200 font-medium"
                        aria-label={String(t('addAddon'))}
                    >
                        <Plus size={20} />
                        <span>{t('addAddon')}</span>
                    </button>
                )}
            </div>

            {/* Search Bar */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl shadow-none border border-slate-200 dark:border-slate-800 p-4">
                <div className="relative flex-1">
                    <Search
                        className={clsx(
                            'absolute top-1/2 -translate-y-1/2 text-slate-500',
                            isRTL ? 'right-3' : 'left-3',
                        )}
                        size={20}
                    />
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        className={
                            'workspace-input ' +
                            (clsx(
                                'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 border focus:border-primary/20 rounded-xl transition-all duration-200 outline-none',
                                isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4',
                            ) || '')
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        aria-label={t('searchPlaceholder')}
                    />
                </div>
            </div>

            {/* Addons Table */}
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
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('addonName')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('dashboard:totalProducts')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('price')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('inventory')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('isActive')}
                                </th>
                                {(hasPermission(Permissions.ADDONS_UPDATE) ||
                                    hasPermission(Permissions.ADDONS_DELETE) ||
                                    hasPermission(Permissions.ADDONS_VIEW)) && (
                                    <th
                                        className={clsx(
                                            'px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ',
                                            isRTL ? 'text-left' : 'text-right',
                                        )}
                                    >
                                        {t('common:actions')}
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(3)].map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-12"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-12"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
                                        </td>
                                        <td className="px-6 py-4"></td>
                                    </tr>
                                ))
                            ) : addons.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center text-slate-500">
                                            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-full mb-4">
                                                <PackageOpen
                                                    size={48}
                                                    strokeWidth={1}
                                                    className="text-slate-500 dark:text-slate-600"
                                                />
                                            </div>
                                            <p className="text-lg font-medium text-slate-600 dark:text-slate-500">
                                                {t('noAddonsFound')}
                                            </p>
                                            <p className="text-sm mt-1">
                                                {t('getStarted')}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                addons.map((addon) => (
                                    <tr
                                        key={addon.id}
                                        className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-200"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {addon.image ? (
                                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 flex-shrink-0">
                                                        <img
                                                            src={addon.image}
                                                            alt="Image"
                                                            aria-hidden="true"
                                                            className="w-full h-full object-cover"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 flex-shrink-0">
                                                        <Package size={20} />
                                                    </div>
                                                )}
                                                <div className="flex flex-col">
                                                    <p className="font-semibold text-slate-800 dark:text-white">
                                                        {isRTL
                                                            ? addon.nameAr ||
                                                              addon.name
                                                            : addon.name}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm font-semibold text-slate-600 dark:text-slate-500">
                                                {(addon as any).productCount ||
                                                    0}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                                            {addon.price.toFixed(2)}{' '}
                                            {t('common:currencySymbol')}
                                        </td>
                                        <td className="px-6 py-4">
                                            {addon.trackInventory ? (
                                                <span
                                                    className={clsx(
                                                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                                                        addon.inventory > 0
                                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20'
                                                            : 'bg-rose-50 text-rose-700 dark:bg-rose-900/20',
                                                    )}
                                                >
                                                    {addon.inventory}{' '}
                                                    {t('inStock')}
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 text-xs italic">
                                                    {t('unlimited')}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
                                                    addon.isActive
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200',
                                                )}
                                            >
                                                {addon.isActive
                                                    ? t('common:active')
                                                    : t('common:inactive')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div
                                                className={clsx(
                                                    'flex items-center gap-2',
                                                    isRTL
                                                        ? 'justify-start'
                                                        : 'justify-end',
                                                )}
                                            >
                                                {hasPermission(
                                                    Permissions.ADDONS_UPDATE,
                                                ) ? (
                                                    <button
                                                        onClick={() => {
                                                            if (isSystemAdmin) {
                                                                setStatusToggleItem(
                                                                    addon,
                                                                );
                                                            } else {
                                                                navigate(
                                                                    `/addons/edit/${addon.id}`,
                                                                );
                                                            }
                                                        }}
                                                        className="workspace-icon-button p-2 text-slate-500 hover:text-primary hover:bg-primary/5 dark:hover:bg-primary rounded-lg transition-all"
                                                        title={
                                                            isSystemAdmin
                                                                ? t(
                                                                      'toggleStatus',
                                                                      {
                                                                          defaultValue:
                                                                              'Toggle Status',
                                                                      },
                                                                  )
                                                                : t(
                                                                      'common:edit',
                                                                  )
                                                        }
                                                    >
                                                        <Edit size={18} />
                                                    </button>
                                                ) : (
                                                    hasPermission(
                                                        Permissions.ADDONS_VIEW,
                                                    ) && (
                                                        <button
                                                            onClick={() =>
                                                                navigate(
                                                                    `/addons/edit/${addon.id}`,
                                                                )
                                                            }
                                                            className="workspace-icon-button p-2 text-slate-500 hover:text-primary hover:bg-primary/5 dark:hover:bg-primary rounded-lg transition-all"
                                                            title={t(
                                                                'common:view',
                                                            )}
                                                        >
                                                            <Search size={18} />
                                                        </button>
                                                    )
                                                )}
                                                {hasPermission(
                                                    Permissions.ADDONS_DELETE,
                                                ) &&
                                                    !isSystemAdmin && (
                                                        <button
                                                            onClick={() =>
                                                                handleDelete(
                                                                    addon.id,
                                                                )
                                                            }
                                                            className="workspace-icon-button p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all"
                                                            title={t(
                                                                'common:delete',
                                                            )}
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
            </div>

            {totalPages > 1 && (
                <div className="flex justify-center mt-8">
                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                    />
                </div>
            )}

            <ConfirmModal
                isOpen={confirmOpen}
                title={t('deleteAddon')}
                message={t('deleteConfirmation')}
                onConfirm={confirmDelete}
                onCancel={() => setConfirmOpen(false)}
            />

            <ConfirmModal
                isOpen={!!statusToggleItem}
                title={t('toggleStatus', { defaultValue: 'Toggle Status' })}
                message={t('statusToggleConfirmation', {
                    defaultValue:
                        'Are you sure you want to toggle the active status of this item?',
                })}
                onConfirm={confirmStatusToggle}
                onCancel={() => setStatusToggleItem(null)}
            />
        </div>
    );
};

export default AddonsList;
