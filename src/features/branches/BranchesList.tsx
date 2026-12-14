import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCache } from '../../contexts/CacheContext';
import { useAuth } from '../../contexts/AuthContext';
import { Permissions } from '../../types/permissions';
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
    Star,
    ExternalLink,
    ShieldAlert,
    Crown,
    X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getMySubscriptionUsage } from '../subscriptions/api/subscriptions.api';
import { useSubscription } from '../../hooks/useSubscription';

export const BranchesList: React.FC = () => {
    const { t } = useTranslation(['branches', 'common']);
    const { isRTL } = useLanguage();
    const navigate = useNavigate();
    const { setCache, invalidateCache } = useCache();
    const { usage } = useSubscription();
    const { hasPermission } = useAuth();
    const [failed, setFailed] = useState(false);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [branchToDelete, setBranchToDelete] = useState<string | null>(null);

    const filteredBranches = branches.filter(
        (branch) =>
            branch.addressAr?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            branch.addressEn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (branch.phone || '').toLowerCase().includes(searchTerm.toLowerCase()),
    );

    const fetchBranches = async () => {
        try {
            setFailed(false);
            const cacheKey = 'branches';

            const [data, usage] = await Promise.all([
                branchesApi.findAllByStore(),
                getMySubscriptionUsage().catch(() => null),
            ]);

            const enrichedData = data.map((branch, index) => ({
                ...branch,
                isOverLimit:
                    usage && usage.limits.branches !== -1 && index >= usage.limits.branches,
            }));

            setBranches(enrichedData);
            // Cache the response
            setCache(cacheKey, enrichedData);
        } catch (error) {
            setFailed(true);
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
            document.removeEventListener('visibilitychange', handleVisibilityChange);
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
                        .map((b) => (b.isMainBranch ? { ...b, isMainBranch: false } : b))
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
            let errorMessage = error.response?.data?.message || t('deleteError');
            if (
                errorMessage ===
                'Cannot delete the main branch. Please assign another branch as the main branch first.'
            ) {
                errorMessage = t('deleteMainBranchError');
            } else if (
                errorMessage === 'Cannot delete branch because there are orders associated with it.'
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
            if (usage.limits.branches !== -1 && branches.length >= usage.limits.branches) {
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

    const number = (value: number) =>
        value.toLocaleString(isRTL ? 'ar-EG' : 'en-US', { numberingSystem: 'latn' });
    const atLimit =
        usage && usage.limits.branches !== -1 && branches.length >= usage.limits.branches;
    const canCreate = hasPermission(Permissions.BRANCHES_CREATE);
    const canUpdate = hasPermission(Permissions.BRANCHES_UPDATE);
    const canDelete = hasPermission(Permissions.BRANCHES_DELETE);
    const locationName = (branch: Branch) =>
        [
            isRTL
                ? branch.town?.arName || branch.town?.enName
                : branch.town?.enName || branch.town?.arName,
            isRTL
                ? branch.place?.arName || branch.place?.enName
                : branch.place?.enName || branch.place?.arName,
        ]
            .filter(Boolean)
            .join(' · ') || t('branchLocation');
    if (loading) return <LoadingSkeleton />;
    return (
        <div className="workspace-page operations-page branches-page">
            <header className="operations-heading">
                <div>
                    <p className="operations-eyebrow">{t('locationsEyebrow')}</p>
                    <h1 className="workspace-page-title">{t('title')}</h1>
                    <p>{t('subtitle')}</p>
                </div>
                {canCreate && (
                    <button
                        type="button"
                        className="workspace-button workspace-button-primary"
                        onClick={atLimit ? () => navigate('/subscription') : openCreateModal}
                    >
                        {atLimit ? (
                            <Crown size={16} aria-hidden="true" />
                        ) : (
                            <Plus size={16} aria-hidden="true" />
                        )}
                        {t('addBranch')}
                    </button>
                )}
            </header>
            <dl className="workspace-panel branch-overview">
                <div>
                    <dt>{t('totalLocations')}</dt>
                    <dd>{number(branches.length)}</dd>
                </div>
                <div>
                    <dt>{t('active')}</dt>
                    <dd>{number(branches.filter((b) => b.isActive).length)}</dd>
                </div>
                <div>
                    <dt>{t('mainBranch')}</dt>
                    <dd>{number(branches.filter((b) => b.isMainBranch).length)}</dd>
                </div>
            </dl>
            <div className="branch-toolbar">
                <label className="branch-search">
                    <Search size={17} aria-hidden="true" />
                    <span className="sr-only">{t('searchPlaceholder')}</span>
                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t('searchPlaceholder')}
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            aria-label={t('clearSearch')}
                            onClick={() => setSearchTerm('')}
                        >
                            <X size={16} aria-hidden="true" />
                        </button>
                    )}
                </label>
                <p role="status">{t('resultsCount', { count: filteredBranches.length })}</p>
            </div>
            {failed ? (
                <div className="workspace-panel operations-empty" role="alert">
                    <p>{t('loadError')}</p>
                    <button
                        type="button"
                        className="workspace-button workspace-button-secondary"
                        onClick={fetchBranches}
                    >
                        {t('retry')}
                    </button>
                </div>
            ) : (
                <div className="branch-list">
                    {filteredBranches.map((branch) => {
                        const coordinates =
                            branch.latitude != null &&
                            branch.longitude != null &&
                            Number.isFinite(Number(branch.latitude)) &&
                            Number.isFinite(Number(branch.longitude));
                        return (
                            <article key={branch.id} className="workspace-panel branch-card">
                                <div className="branch-card-heading">
                                    <div className="branch-identity">
                                        <span className="branch-marker">
                                            <MapPin size={20} aria-hidden="true" />
                                        </span>
                                        <div>
                                            <h2>{locationName(branch)}</h2>
                                            <div className="branch-badges">
                                                <span
                                                    className={`operations-badge ${branch.isActive ? 'is-success' : ''}`}
                                                >
                                                    {branch.isActive ? t('active') : t('inactive')}
                                                </span>
                                                {branch.isMainBranch && (
                                                    <span className="operations-badge is-main">
                                                        <Star size={12} aria-hidden="true" />
                                                        {t('mainBranch')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="branch-actions">
                                        {canUpdate && (
                                            <button
                                                type="button"
                                                className="workspace-icon-button"
                                                aria-label={`${t('editBranch')}: ${locationName(branch)}`}
                                                onClick={() => openEditModal(branch)}
                                            >
                                                <Pencil size={17} aria-hidden="true" />
                                            </button>
                                        )}
                                        {canDelete && (
                                            <button
                                                type="button"
                                                className="workspace-icon-button"
                                                aria-label={`${t('deleteBranch')}: ${locationName(branch)}`}
                                                onClick={() => handleDelete(branch.id)}
                                            >
                                                <Trash2 size={17} aria-hidden="true" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {(branch as Branch & { isOverLimit?: boolean }).isOverLimit && (
                                    <p className="branch-limit-note">
                                        <ShieldAlert size={15} aria-hidden="true" />
                                        {t('common:notAvailableInPlan')}
                                    </p>
                                )}
                                <dl className="branch-facts">
                                    <div>
                                        <dt>{t('address')}</dt>
                                        <dd>
                                            {isRTL
                                                ? branch.addressAr || branch.addressEn
                                                : branch.addressEn || branch.addressAr}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>{t('contactDetails')}</dt>
                                        <dd>
                                            <Phone size={14} aria-hidden="true" />
                                            <bdi dir="ltr">{branch.phone || '—'}</bdi>
                                        </dd>
                                    </div>
                                </dl>
                                <footer className="branch-map-actions">
                                    {branch.link && (
                                        <a
                                            href={branch.link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <ExternalLink size={14} aria-hidden="true" />
                                            {t('visitMapLink')}
                                        </a>
                                    )}
                                    {coordinates && (
                                        <a
                                            href={`https://www.google.com/maps/search/?api=1&query=${branch.latitude},${branch.longitude}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <MapPin size={14} aria-hidden="true" />
                                            {t('verifyOnMap')}
                                        </a>
                                    )}
                                    {!branch.link && !coordinates && <span>{t('noMap')}</span>}
                                </footer>
                            </article>
                        );
                    })}
                    {!filteredBranches.length && (
                        <div className="workspace-panel operations-empty">
                            <MapPin size={24} aria-hidden="true" />
                            <h2>
                                {searchTerm
                                    ? t('noMatchingBranches', { term: searchTerm })
                                    : t('noBranches')}
                            </h2>
                            <p>{searchTerm ? t('searchHelp') : t('emptyHelp')}</p>
                            {searchTerm ? (
                                <button
                                    type="button"
                                    className="workspace-button workspace-button-secondary"
                                    onClick={() => setSearchTerm('')}
                                >
                                    {t('clearSearch')}
                                </button>
                            ) : (
                                canCreate && (
                                    <button
                                        type="button"
                                        className="workspace-button workspace-button-primary"
                                        onClick={openCreateModal}
                                    >
                                        {t('addBranch')}
                                    </button>
                                )
                            )}
                        </div>
                    )}
                </div>
            )}
            <Modal
                isOpen={isModalOpen}
                onClose={closeModal}
                title={editingBranch ? t('editBranch') : t('addBranch')}
                description={t('editorDescription')}
                width="720px"
                className="branch-dialog"
                busy={isSaving}
                footer={
                    <>
                        <button
                            type="button"
                            className="workspace-button workspace-button-secondary"
                            onClick={closeModal}
                            disabled={isSaving}
                        >
                            {t('common:cancel')}
                        </button>
                        <button
                            type="submit"
                            form="branch-editor-form"
                            className="workspace-button workspace-button-primary"
                            disabled={isSaving}
                        >
                            {isSaving ? t('saving') : t('saveBranch')}
                        </button>
                    </>
                }
            >
                <BranchForm
                    initialData={editingBranch || undefined}
                    onSubmit={(data) =>
                        editingBranch ? handleUpdate(editingBranch.id, data) : handleCreate(data)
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
