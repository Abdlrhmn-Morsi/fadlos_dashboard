import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCache } from '../../contexts/CacheContext';
import { branchesApi } from './api/branches.api';
import { Branch, CreateBranchDto, UpdateBranchDto } from '../../types/branch';
import { BranchForm } from './components/BranchForm';
import { Modal } from '../../components/ui/Modal';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import {
    Pencil,
    Trash2,
    Plus,
    MapPin,
    Search,
    Phone,
    Home,
    Globe,
    Star,
    ExternalLink,
    ShieldAlert,
    Crown,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import toast from 'react-hot-toast';
import clsx from 'clsx';
import { getMySubscriptionUsage } from '../subscriptions/api/subscriptions.api';
import { useSubscription } from '../../hooks/useSubscription';

export const BranchesList: React.FC = () => {
    const { t } = useTranslation(['branches', 'common']);
    const { isRTL } = useLanguage();
    const navigate = useNavigate();
    const { getCache, setCache, invalidateCache } = useCache();
    const { usage } = useSubscription();
    const [branches, setBranches] = useState<Branch[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [branchToDelete, setBranchToDelete] = useState<string | null>(null);

    const filteredBranches = branches.filter(
        (branch) =>
            branch.addressAr
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            branch.addressEn
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            branch.phone.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    const fetchBranches = async () => {
        try {
            // Check cache first
            const cacheKey = 'branches';
            const cachedData = getCache<Branch[]>(cacheKey);

            const [data, usage] = await Promise.all([
                branchesApi.findAllByStore(),
                getMySubscriptionUsage().catch(() => null),
            ]);

            const enrichedData = data.map((branch, index) => ({
                ...branch,
                isOverLimit:
                    usage &&
                    usage.limits.branches !== -1 &&
                    index >= usage.limits.branches,
            }));

            setBranches(enrichedData);
            // Cache the response
            setCache(cacheKey, enrichedData);
        } catch (error) {
            toast.error(t('loadError'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBranches();
    }, []);

    // Refetch data when component becomes visible (e.g., navigating back or closing modal)
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (!document.hidden) {
                fetchBranches();
            }
        };

        const handleFocus = () => {
            fetchBranches();
        };

        // Listen for visibility changes and window focus
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);

        return () => {
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
            window.removeEventListener('focus', handleFocus);
        };
    }, []);

    const handleCreate = async (data: CreateBranchDto) => {
        setIsSaving(true);
        try {
            const newBranch: any = await branchesApi.create(data);
            const branchData = newBranch.data || newBranch; // Handle potential response wrapping

            toast.success(t('createSuccess'));
            setIsModalOpen(false);

            // Optimistic update
            setBranches((prev) => {
                const newBranches = [...prev];
                // If the new branch is main, unset any existing main branch in the same town
                if (branchData.isMainBranch) {
                    return newBranches
                        .map((b) =>
                            b.isMainBranch ? { ...b, isMainBranch: false } : b,
                        )
                        .concat(branchData);
                }
                return [...newBranches, branchData];
            });

            // Invalidate cache
            invalidateCache('branches');
        } catch (error) {
            toast.error(t('createError'));
        } finally {
            setIsSaving(false);
        }
    };

    const handleUpdate = async (id: string, data: UpdateBranchDto) => {
        setIsSaving(true);
        try {
            const updatedBranch: any = await branchesApi.update(id, data);
            const branchData = updatedBranch.data || updatedBranch; // Handle potential response wrapping

            toast.success(t('updateSuccess'));
            setIsModalOpen(false);
            setEditingBranch(null);

            // Optimistic update
            setBranches((prev) => {
                return prev.map((b) => {
                    if (b.id === id) return branchData;
                    // If the updated branch is now main, unset any other main branch globally
                    if (branchData.isMainBranch && b.isMainBranch) {
                        return { ...b, isMainBranch: false };
                    }
                    return b;
                });
            });

            // Invalidate cache
            invalidateCache('branches');
        } catch (error) {
            toast.error(t('updateError'));
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = (id: string) => {
        setBranchToDelete(id);
    };

    const handleConfirmDelete = async () => {
        if (!branchToDelete) return;
        setIsSaving(true);
        try {
            await branchesApi.remove(branchToDelete);
            toast.success(t('deleteSuccess'));
            setBranches(branches.filter((b) => b.id !== branchToDelete));
            setBranchToDelete(null);
            // Invalidate cache after delete
            invalidateCache('branches');
        } catch (error: any) {
            let errorMessage =
                error.response?.data?.message || t('deleteError');
            if (
                errorMessage ===
                'Cannot delete the main branch. Please assign another branch as the main branch first.'
            ) {
                errorMessage = t('deleteMainBranchError');
            } else if (
                errorMessage ===
                'Cannot delete branch because there are orders associated with it.'
            ) {
                errorMessage = t('deleteBranchWithOrdersError');
            }
            toast.error(errorMessage);
        } finally {
            setIsSaving(false);
        }
    };

    const openCreateModal = async () => {
        try {
            const usage = await getMySubscriptionUsage();
            if (
                usage.limits.branches !== -1 &&
                branches.length >= usage.limits.branches
            ) {
                toast.error(
                    t('common:upgradeRequired', {
                        feature: t('common:branchesLimit'),
                    }),
                );
                navigate('/subscription');
                return;
            }
            setEditingBranch(null);
            setIsModalOpen(true);
        } catch (error) {
            toast.error(t('common:errorCheckingLimits'));
        }
    };

    const openEditModal = (branch: Branch) => {
        setEditingBranch(branch);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingBranch(null);
    };

    const handleCopyLink = (link?: string) => {
        if (!link) return;
        navigator.clipboard.writeText(link);
        toast.success(t('common:copied'));
    };

    if (loading)
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary/20"></div>
            </div>
        );

    return (
        <div className="workspace-page p-6 bg-gray-50/50 dark:bg-gray-900/50 min-h-screen">
            {/* Header Section */}
            <div className="relative mb-6">
                <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="max-w-2xl">
                        <h1 className="workspace-page-title text-3xl font-semibold text-gray-900 dark:text-white tracking-tight leading-none mb-2">
                            {t('title')}
                            <span className="text-primary">.</span>
                        </h1>
                        <p className="text-base text-gray-600 dark:text-slate-500 font-medium">
                            {t('subtitle')}
                        </p>
                    </div>

                    {usage &&
                    usage.limits.branches !== -1 &&
                    branches.length >= usage.limits.branches ? (
                        <button
                            type="button"
                            onClick={() => navigate('/subscription')}
                            className="workspace-button group relative inline-flex items-center justify-center rounded bg-primary   px-8 py-4 text-base font-semibold text-white shadow-none shadow-none transition-all duration-300    active:scale-95 overflow-hidden"
                            title={t('common:upgradeRequired', {
                                feature: t('common:branchesLimit'),
                            })}
                        >
                            <div className="absolute inset-0 bg-primary/5    -translate-x-full  transition-transform duration-1000"></div>
                            <Crown
                                size={18}
                                className={clsx(isRTL ? 'ml-2' : 'mr-2')}
                            />
                            <span>{t('addBranch')}</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="workspace-button group relative inline-flex items-center justify-center rounded bg-primary px-8 py-4 text-base font-semibold text-white shadow-none shadow-none transition-all duration-300 hover:bg-primary  active:scale-95 overflow-hidden"
                            aria-label={String(t('addBranch'))}
                        >
                            <div className="absolute inset-0 bg-primary/5    -translate-x-full  transition-transform duration-1000"></div>
                            <Plus
                                size={18}
                                className={clsx(isRTL ? 'ml-2' : 'mr-2')}
                            />
                            {t('addBranch')}
                        </button>
                    )}
                </div>
            </div>

            {/* Actions Bar */}
            <div className="workspace-panel sticky top-4 z-10 backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 border border-white dark:border-gray-700 rounded p-4 shadow-none mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between transition-all duration-300">
                <div className="relative w-full sm:max-w-md group">
                    <div
                        className={clsx(
                            'absolute inset-y-0 flex items-center pointer-events-none transition-colors group-focus-within:text-primary',
                            isRTL ? 'right-0 pr-4' : 'left-0 pl-4',
                        )}
                    >
                        <Search className="h-5 w-5 text-slate-500" />
                    </div>
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={
                            'workspace-input ' +
                            (clsx(
                                'block w-full py-3.5 border-none rounded bg-gray-100/50 dark:bg-gray-700/50 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-primary/20 sm:text-sm transition-all shadow-inner',
                                isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4',
                            ) || '')
                        }
                        aria-label={t('searchPlaceholder')}
                    />
                </div>

                <div className="hidden sm:flex items-center gap-2 text-sm text-slate-500 dark:text-slate-500 font-medium px-4">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>
                    {filteredBranches.length} {t('common:results')}
                </div>
            </div>

            {/* Grid display */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredBranches.length > 0 ? (
                    filteredBranches.map((branch) => (
                        <div
                            key={branch.id}
                            className="workspace-panel group relative bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700 shadow-none hover:shadow-none transition-all duration-500 flex flex-col overflow-hidden"
                        >
                            {/* Card Content */}
                            <div className="p-4 flex-1">
                                <div className="flex justify-between items-center mb-4">
                                    <div
                                        className={clsx(
                                            'flex items-center gap-2 rounded px-3 py-1.5 text-[11px] font-semibold  ',
                                            branch.isActive
                                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                                                : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
                                        )}
                                    >
                                        <span
                                            className={clsx(
                                                'h-2 w-2 rounded-full',
                                                branch.isActive
                                                    ? 'bg-emerald-500 animate-pulse'
                                                    : 'bg-rose-500',
                                            )}
                                        />
                                        {branch.isActive
                                            ? t('active')
                                            : t('inactive')}
                                    </div>

                                    {branch.isMainBranch && (
                                        <div className="flex items-center gap-1.5 rounded bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 px-3 py-1.5 text-[11px] font-semibold  ">
                                            <Star
                                                size={10}
                                                className="fill-amber-500"
                                            />
                                            {t('mainBranch')}
                                        </div>
                                    )}

                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() =>
                                                openEditModal(branch)
                                            }
                                            className="workspace-icon-button p-2 bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-slate-500 rounded hover:bg-primary/5 dark:hover:bg-primary hover:text-primary dark:hover:text-primary transition-all duration-300"
                                            title={t('editBranch')}
                                        >
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            onClick={() =>
                                                handleDelete(branch.id)
                                            }
                                            className="workspace-icon-button p-2 bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-slate-500 rounded hover:bg-rose-50 dark:hover:bg-rose-900/30 hover:text-rose-600 dark:hover:text-rose-400 transition-all duration-300"
                                            title={t('deleteBranch')}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {/* Town & Area Row */}
                                    <div className="flex items-start gap-4">
                                        <div className="flex-shrink-0 p-3 bg-primary/5 dark:bg-primary/10 rounded  group-hover:bg-primary/10 dark:group-hover:bg-primary/20 transition-all duration-500">
                                            <MapPin className="h-5 w-5 text-primary dark:text-primary" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[9px] font-semibold text-slate-500 dark:text-slate-500   mb-1">
                                                {t('branchLocation')}
                                            </p>
                                            <h3 className="workspace-card-title text-lg font-semibold text-gray-900 dark:text-white leading-snug group-hover:text-primary transition-colors">
                                                {branch.town
                                                    ? isRTL
                                                        ? branch.town.arName
                                                        : branch.town.enName
                                                    : '...'}
                                                {branch.place &&
                                                    ` - ${isRTL ? branch.place.arName : branch.place.enName}`}
                                            </h3>
                                            {(branch as any).isOverLimit && (
                                                <div className="mt-1 flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-medium bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-lg w-fit">
                                                    <ShieldAlert size={14} />
                                                    {t(
                                                        'common:notAvailableInPlan',
                                                        {
                                                            defaultValue:
                                                                'Not available in your current plan',
                                                        },
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Localized Address Row */}
                                    <div className="flex items-start gap-4">
                                        <div className="flex-shrink-0 p-3 bg-primary/5 dark:bg-primary/10 rounded  group-hover:bg-primary/10 dark:group-hover:bg-primary/20 transition-all duration-500">
                                            <Home className="h-5 w-5 text-primary dark:text-primary" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[9px] font-semibold text-slate-500 dark:text-slate-500   mb-1">
                                                {t('address') ||
                                                    t('common:address')}
                                            </p>
                                            <p className="text-sm font-medium text-gray-900 dark:text-white leading-relaxed">
                                                {isRTL
                                                    ? branch.addressAr
                                                    : branch.addressEn ||
                                                      branch.addressAr}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Phone Row */}
                                    <div className="flex items-start gap-4">
                                        <div className="flex-shrink-0 p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded  group-hover:bg-emerald-100 dark:group-hover:bg-emerald-500/20 transition-all duration-500">
                                            <Phone className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[9px] font-semibold text-slate-500 dark:text-slate-500   mb-1">
                                                {t('contactDetails')}
                                            </p>
                                            <p className="text-base font-semibold text-gray-900 dark:text-white tabular-nums ">
                                                {branch.phone}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card Footer Actions */}
                            <div className="p-4 bg-gray-50/50 dark:bg-gray-700/30 border-t border-gray-100 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {branch.link && (
                                    <a
                                        href={branch.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="workspace-button flex items-center justify-center gap-2 py-3 px-4 bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:bg-primary dark:hover:bg-primary hover:text-white dark:hover:text-white hover:border-primary/20 dark:hover:border-primary/20 transition-all duration-300 group/btn shadow-none active:scale-95"
                                        title={t('visitMapLink')}
                                    >
                                        <ExternalLink
                                            size={14}
                                            className="text-primary group-hover/btn:text-white transition-colors"
                                        />
                                        <span className="truncate">
                                            {t('visitMapLink')}
                                        </span>
                                    </a>
                                )}

                                {branch.latitude && branch.longitude ? (
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${branch.latitude},${branch.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="workspace-button flex items-center justify-center gap-2 py-3 px-4 bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 rounded text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:bg-amber-600 dark:hover:bg-amber-600 hover:text-white dark:hover:text-white hover:border-amber-600 dark:hover:border-amber-600 transition-all duration-300 group/btn shadow-none active:scale-95"
                                        title={t('verifyOnMap')}
                                    >
                                        <MapPin
                                            size={14}
                                            className="text-amber-500 group-hover/btn:text-white transition-colors"
                                        />
                                        <span className="truncate">
                                            {t('verifyOnMap')}
                                        </span>
                                    </a>
                                ) : (
                                    <button
                                        disabled
                                        className="workspace-button flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 dark:bg-gray-800/50 border-2 border-gray-100 dark:border-gray-700 rounded text-[11px] font-semibold text-slate-500 cursor-not-allowed "
                                        aria-label={String(t('verifyOnMap'))}
                                    >
                                        <MapPin size={14} />
                                        <span>{t('verifyOnMap')}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="workspace-panel workspace-empty-state col-span-full">
                        {/* Dramatic decorative backgrounds */}

                        <div className="relative flex flex-col items-center text-center max-w-lg mx-auto">
                            {/* Signature Icon Display */}
                            <MapPin size={32} className="text-primary" />

                            <h3 className="workspace-card-title text-4xl font-semibold text-slate-900 dark:text-white mb-6 tracking-tight leading-tight">
                                {searchTerm
                                    ? t('common:no_results_for', {
                                          term: searchTerm,
                                      })
                                    : t('noBranches')}
                            </h3>

                            <p className="text-slate-500 dark:text-slate-500 text-xl font-medium leading-relaxed mb-12 px-6">
                                {searchTerm
                                    ? t('common:adjustSearch', {
                                          defaultValue:
                                              'Try refining your search terms to discover specific locations.',
                                      })
                                    : t('emptyEcosystem', {
                                          defaultValue:
                                              'Your store ecosystem is waiting to grow. Add your first branch to start reaching more customers.',
                                      })}
                            </p>

                            {!searchTerm &&
                                (usage &&
                                usage.limits.branches !== -1 &&
                                branches.length >= usage.limits.branches ? (
                                    <button
                                        onClick={() =>
                                            navigate('/subscription')
                                        }
                                        className="workspace-button group relative px-12 py-5 bg-primary   text-white text-lg font-semibold rounded-2xl   transition-all duration-300 shadow-none shadow-none hover:shadow-none active:scale-95 overflow-hidden"
                                        title={t('common:upgradeRequired', {
                                            feature: t('common:branchesLimit'),
                                        })}
                                    >
                                        <span className="relative z-10 flex items-center gap-3">
                                            <Crown className="w-6 h-6" />
                                            {t('addBranch')}
                                        </span>
                                    </button>
                                ) : (
                                    <button
                                        onClick={openCreateModal}
                                        className="workspace-button group relative px-12 py-5 bg-primary text-white text-lg font-semibold rounded-2xl hover:bg-primary transition-all duration-300 shadow-none shadow-none hover:shadow-none active:scale-95 overflow-hidden"
                                        aria-label={String(t('addBranch'))}
                                    >
                                        <span className="relative z-10 flex items-center gap-3">
                                            <Plus className="w-6 h-6" />
                                            {t('addBranch')}
                                        </span>
                                    </button>
                                ))}
                        </div>
                    </div>
                )}
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editingBranch ? t('editBranch') : t('addBranch')}
            >
                <BranchForm
                    initialData={editingBranch || undefined}
                    onSubmit={(data) =>
                        editingBranch
                            ? handleUpdate(editingBranch.id, data)
                            : handleCreate(data)
                    }
                    isLoading={isSaving}
                />
            </Modal>

            <ConfirmationModal
                isOpen={!!branchToDelete}
                title={t('deleteBranch')}
                message={t('deleteConfirmation')}
                confirmLabel={t('common:delete')}
                cancelLabel={t('common:cancel')}
                onConfirm={handleConfirmDelete}
                onCancel={() => setBranchToDelete(null)}
                isLoading={isSaving}
                type="danger"
            />
        </div>
    );
};
