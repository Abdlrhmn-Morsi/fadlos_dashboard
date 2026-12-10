import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Tag } from 'lucide-react';
import PromoCampaignCard, { type PromoCampaign } from './PromoCampaignCard';
import './promocodes.css';
import { useTranslation } from 'react-i18next';
import promoCodesApi from './api/promocodes.api';
import { toast } from '../../utils/toast';
import { useAuth } from '../../contexts/AuthContext';
import { useCache } from '../../contexts/CacheContext';
import { Permissions } from '../../types/permissions';
import { Pagination } from '../../components/common/Pagination';
import StatusModal from '../../components/common/StatusModal';

const PromoCodeList = () => {
    const { t } = useTranslation(['promocodes', 'common']);
    const { hasPermission } = useAuth();
    const { getCache, setCache, invalidateCache } = useCache();
    const navigate = useNavigate();
    const [promoCodes, setPromoCodes] = useState<PromoCampaign[]>([]);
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
            toast.error(t('loadFailed'));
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

    return (
        <div className="workspace-page promo-page">
            <div className="promo-page-header">
                <div>
                    <h1 className="workspace-page-title">{t('title')}</h1>
                    <p>{t('subtitle')}</p>
                </div>
                {hasPermission(Permissions.PROMO_CODES_CREATE) && (
                    <Link to="/promocodes/new" className="workspace-button workspace-button-primary">
                        <Plus size={18} aria-hidden="true" />{t('createCampaign')}
                    </Link>
                )}
            </div>
            <div className="workspace-panel promo-toolbar">
                <div className="promo-search">
                    <Search size={18} aria-hidden="true" />
                    <input type="search" className="workspace-input" value={searchTerm}
                        placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')}
                        onChange={e => setSearchTerm(e.target.value)} />
                </div>
                {!loading && <p className="promo-results" role="status">{t('showingResults', { count: totalItems })}</p>}
            </div>
            {loading ? <LoadingSkeleton variant="section" rows={3} /> : promoCodes.length === 0 ? (
                <div className="workspace-panel promo-empty">
                    <Tag size={32} aria-hidden="true" />
                    <h2>{t('noPromoCodesFound')}</h2>
                    <p>{t('launchNewCampaign')}</p>
                </div>
            ) : <div className="promo-campaigns">
                {promoCodes.map(promo => <PromoCampaignCard key={promo.id} promo={promo}
                    canUpdate={hasPermission(Permissions.PROMO_CODES_UPDATE)}
                    canDelete={hasPermission(Permissions.PROMO_CODES_DELETE)}
                    onEdit={() => navigate(`/promocodes/edit/${promo.id}`)}
                    onToggle={() => toggleStatus(promo.id, promo.isActive)}
                    onDelete={() => confirmDelete(promo.id)} />)}
            </div>}
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} isLoading={loading} />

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
