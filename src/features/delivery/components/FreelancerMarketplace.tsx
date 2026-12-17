import { Link } from 'react-router-dom';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
    searchFreelancers,
    sendHiringRequest,
    cancelHiringRequest,
} from '../api/delivery-drivers.api';
import { ConfirmModal } from '../../../components/ConfirmModal';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import HiringWorkTypeSelector, { type HiringWorkType } from './HiringWorkTypeSelector';
import { useAuth } from '../../../contexts/AuthContext';
import { Permissions } from '../../../types/permissions';
import { toast } from '../../../utils/toast';
import {
    MapPin,
    Search,
    Truck,
    User,
    CheckCircle,
    Shield,
    Filter,
    XCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { getCities } from '../../cities/api/cities.api';
import { getPlacesByTown } from '../../towns/api/towns.api';
import { useCache } from '../../../contexts/CacheContext';
import { invalidateOrderCycleCaches } from '../../../contexts/operational-cache';
import { useDebounce } from '../../../hooks';
import { storeHiringActions } from '../hiring-request-actions';
import { useLanguage } from '../../../contexts/LanguageContext';

const FreelancerMarketplace = ({ onChanged }: { onChanged?: () => void | Promise<void> } = {}) => {
    const { t } = useTranslation(['common', 'delivery']);
    const { isRTL } = useLanguage();
    const { invalidateCache } = useCache();
    const { hasPermission } = useAuth();
    const canHire = hasPermission(Permissions.DELIVERY_DRIVERS_CREATE);
    const [freelancers, setFreelancers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [fetchError, setFetchError] = useState(false);
    const requestVersion = useRef(0);
    const actionInFlight = useRef(false);
    const placesVersion = useRef(0);
    const [hiringId, setHiringId] = useState<string | null>(null);
    const [towns, setTowns] = useState<any[]>([]);
    const [places, setPlaces] = useState<any[]>([]);
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [cancelData, setCancelData] = useState<{
        requestId: string;
        userId: string;
        requestToken?: string;
    } | null>(null);
    const [isHireModalOpen, setIsHireModalOpen] = useState(false);
    const [hireId, setHireId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const debouncedSearch = useDebounce(searchQuery, 500);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [filters, setFilters] = useState({
        townId: '',
        placeId: '',
    });

    const [requestedDriverType, setRequestedDriverType] = useState<HiringWorkType>('FREELANCER');
    const [offerNotes, setOfferNotes] = useState('');

    useEffect(() => {
        fetchTowns();
    }, []);

    const fetchTowns = async () => {
        try {
            const response = await getCities({ limit: 100 });
            setTowns(
                Array.isArray(response)
                    ? response
                    : (response as any)?.data?.data ||
                          (response as any)?.data ||
                          [],
            );
        } catch (error) {
            console.error('Failed to fetch towns', error);
        }
    };

    const fetchPlaces = async (townId: string) => {
        const request = ++placesVersion.current;
        if (!townId) {
            setPlaces([]);
            return;
        }
        try {
            const data = await getPlacesByTown(townId);
            if (request === placesVersion.current) setPlaces(data || []);
        } catch (error) {
            console.error('Failed to fetch places', error);
        }
    };

    const fetchFreelancers = useCallback(async () => {
        const request = ++requestVersion.current;
        setLoading(true);
        setFetchError(false);
        try {
            const response = await searchFreelancers({
                ...filters,
                available: true,
                search: debouncedSearch,
                page,
                limit: 12,
            });
            if (request !== requestVersion.current) return;
            const filteredFreelancers = (response?.data || []).filter(
                (f: any) => f.isAvailableForHiring !== false,
            );
            setFreelancers(filteredFreelancers);
            setTotalPages(response?.meta?.totalPages || 1);
            return filteredFreelancers;
        } catch (error) {
            if (request !== requestVersion.current) return;
            setFetchError(true);
            setFreelancers([]);
            setTotalPages(1);
        } finally {
            if (request === requestVersion.current) setLoading(false);
        }
    }, [filters, debouncedSearch, page]);

    useEffect(() => {
        setPage(1);
    }, [filters, debouncedSearch]);

    useEffect(() => {
        fetchFreelancers();
    }, [fetchFreelancers]);

    const handleTownChange = (townId: string) => {
        setFilters((prev) => ({ ...prev, townId, placeId: '' }));
        fetchPlaces(townId);
    };

    const canCancelInvitation = (profile: any) => canHire && storeHiringActions({ id: profile.hiringRequestId, status: profile.hiringStatus, senderRole: profile.hiringRequestSenderRole, requestedDriverType: profile.hiringRequestRequestedDriverType, requestToken: profile.hiringRequestRequestToken }).cancel;

    const handleCancelRequest = (requestId: string, deliveryId: string) => {
        if (!canHire || actionInFlight.current || !freelancers.some(profile => profile.id === deliveryId && profile.hiringRequestId === requestId && profile.hiringStatus === 'PENDING' && profile.hiringRequestSenderRole === 'STORE' && canCancelInvitation(profile))) return;
        const profile = freelancers.find(item => item.id === deliveryId);
        setCancelData({ requestId, userId: deliveryId, requestToken: profile?.hiringRequestRequestToken ?? undefined });
        setIsCancelModalOpen(true);
    };

    const confirmCancelRequest = async () => {
        if (!cancelData || !canHire || actionInFlight.current) return;
        const { requestId, userId, requestToken } = cancelData;
        if (!freelancers.some(profile => profile.id === userId && profile.hiringRequestId === requestId && profile.hiringStatus === 'PENDING' && profile.hiringRequestSenderRole === 'STORE' && (profile.hiringRequestRequestToken ?? undefined) === requestToken && canCancelInvitation(profile))) {
            setIsCancelModalOpen(false);
            setCancelData(null);
            return;
        }
        setIsCancelModalOpen(false);
        setHiringId(userId);
        if (actionInFlight.current) return;
        actionInFlight.current = true;
        try {
            await cancelHiringRequest(requestId, requestToken);
            toast.success(t('delivery:drivers.drivers.cancel_hiring_success'));

            // Invalidate My Drivers cache
            invalidateOrderCycleCaches(invalidateCache);

            await fetchFreelancers();
            await onChanged?.();
        } catch (error: any) {
            console.error('Failed to cancel hiring request', error);
            const errorData = error.response?.data?.message;
            const errorKey =
                typeof errorData === 'string'
                    ? errorData
                    : Array.isArray(errorData)
                      ? errorData[0]
                      : null;
            const message = errorKey
                ? String(t(`common:${errorKey}`, errorKey))
                : t('delivery:drivers.drivers.cancel_hiring_failed');
            toast.error(message);
        } finally {
            actionInFlight.current = false;
            setHiringId(null);
            setCancelData(null);
        }
    };

    const handleHire = (deliveryId: string) => {
        if (!canHire || actionInFlight.current || !freelancers.some(profile => profile.id === deliveryId && profile.hiringStatus !== 'PENDING' && profile.hiringStatus !== 'ACCEPTED')) return;
        setRequestedDriverType('FREELANCER');
        setOfferNotes('');
        setHireId(deliveryId);
        setIsHireModalOpen(true);
    };

    const confirmHire = async () => {
        if (!hireId || !canHire || actionInFlight.current || !freelancers.some(profile => profile.id === hireId && profile.hiringStatus !== 'PENDING' && profile.hiringStatus !== 'ACCEPTED')) return;
        setHiringId(hireId);
        if (actionInFlight.current) return;
        actionInFlight.current = true;
        try {
            await sendHiringRequest({ targetId: hireId, requestedDriverType, notes: offerNotes.trim() || undefined });
            toast.success(t('delivery:drivers.invitation_sent'));
            invalidateOrderCycleCaches(invalidateCache);
            setIsHireModalOpen(false);
            await fetchFreelancers();
            await onChanged?.();
        } catch (error: any) {
            console.error('Failed to hire freelancer', error);
            const errorData = error.response?.data?.message;
            const errorKey =
                typeof errorData === 'string'
                    ? errorData
                    : Array.isArray(errorData)
                      ? errorData[0]
                      : null;
            const message = errorKey
                ? String(t(`common:${errorKey}`, errorKey))
                : t('common:error');
            toast.error(message);
            const current = await fetchFreelancers();
            if (current?.some((profile: any) => profile.id === hireId && profile.hiringStatus === 'PENDING')) setIsHireModalOpen(false);
        } finally {
            actionInFlight.current = false;
            setHiringId(null);
        }
    };

    return (
        <div className="workspace-panel bg-white dark:bg-slate-900 p-6 rounded shadow-none">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
                <div>
                    <h2 className="workspace-section-title text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <User size={24} className="text-primary" />
                        {t('delivery:drivers.find_freelancers')}
                    </h2>
                    <p className="text-sm text-slate-500">
                        {t('delivery:workflow.marketplaceHelp')}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {/* Search Input */}
                    <div className="relative w-full sm:w-auto sm:min-w-[240px]">
                        <Search
                            className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-500"
                            size={18}
                        />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={t('common:search_placeholder')}
                            className="workspace-input w-full ps-10 pe-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                            aria-label={t('common:search_placeholder')}
                        />
                    </div>

                    <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 hidden md:block mx-1" />

                    {/* Town Filter */}
                    <select
                        value={filters.townId}
                        onChange={(e) => handleTownChange(e.target.value)}
                        className="workspace-select px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                        aria-label={String(t('common:all_towns'))}
                    >
                        <option value="">{t('common:all_towns')}</option>
                        {towns.map((town: any) => (
                            <option key={town.id} value={town.id}>
                                {isRTL ? town.arName : town.enName}
                            </option>
                        ))}
                    </select>

                    {/* Place Filter */}
                    <select
                        value={filters.placeId}
                        onChange={(e) =>
                            setFilters((prev) => ({
                                ...prev,
                                placeId: e.target.value,
                            }))
                        }
                        disabled={!filters.townId}
                        className="workspace-select px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm disabled:opacity-50"
                        aria-label={String(t('common:all_places'))}
                    >
                        <option value="">{t('common:all_places')}</option>
                        {places.map((place: any) => (
                            <option key={place.id} value={place.id}>
                                {isRTL ? place.arName : place.enName}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {fetchError && <div role="alert" className="workspace-panel p-4 mb-4"><p>{t('delivery:workflow.loadError')}</p><button className="workspace-button min-h-11 text-primary" onClick={fetchFreelancers}>{t('delivery:workflow.refresh')}</button></div>}
            {loading ? <LoadingSkeleton variant="section" /> : (freelancers || []).length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {(freelancers || []).map((profile: any) => (
                        <div
                            key={profile.id}
                            className="workspace-panel group flex flex-col border border-slate-200 dark:border-slate-700 rounded-2xl p-6 hover:shadow-none hover:border-primary/30 transition-all bg-white dark:bg-slate-900"
                        >
                            <div className="flex items-start justify-between mb-5">
                                <div className="flex items-center gap-4">
                                    <div className="relative flex-shrink-0">
                                        <div className="w-14 h-14 rounded-2xl bg-primary/5 dark:bg-primary flex items-center justify-center text-primary font-semibold text-xl overflow-hidden  transition-transform">
                                            {profile.avatarUrl ? (
                                                <img
                                                    src={profile.avatarUrl}
                                                    alt={
                                                        profile.profile?.user
                                                            ?.name
                                                    }
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                profile.profile?.user?.name?.charAt(
                                                    0,
                                                ) || '?'
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="workspace-card-title font-semibold text-slate-900 dark:text-white text-lg leading-tight">
                                            {profile.profile?.user?.name ||
                                                t(
                                                    'delivery:drivers.unknown_driver',
                                                )}
                                        </h3>
                                        <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold   mt-1">
                                            <Shield size={12} />
                                            {t('common:verified')}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 mb-6">
                                <div className="flex items-start gap-3">
                                    <MapPin
                                        size={18}
                                        className="text-slate-500 mt-0.5"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                        {profile.towns?.length > 0 ? (
                                            profile.towns.map((tn: any) => (
                                                <span
                                                    key={tn.id}
                                                    className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-500 px-2 py-0.5 rounded"
                                                >
                                                    {isRTL
                                                        ? tn.arName
                                                        : tn.enName}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-sm text-slate-500 italic">
                                                {t('common:no_location')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-500">
                                    <Truck
                                        size={18}
                                        className="text-slate-500"
                                    />
                                    <span>
                                        <span className="font-medium text-slate-900 dark:text-slate-200">
                                            {profile.vehicleType
                                                ? t(
                                                      `common:vehicle_types.${profile.vehicleType.toLowerCase()}`,
                                                  )
                                                : '---'}
                                        </span>
                                        {profile.vehiclePlateNumber && (
                                            <span className="text-slate-500 dark:text-slate-600 mx-2">
                                                |
                                            </span>
                                        )}
                                        {profile.vehiclePlateNumber}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-auto">
                                {profile.hiringStatus === 'PENDING' && ['FREELANCER', 'STORE_DRIVER'].includes(profile.hiringRequestRequestedDriverType) && <p className="mb-3 text-sm font-semibold text-[var(--work-ink)]">{t(profile.hiringRequestRequestedDriverType === 'STORE_DRIVER' ? 'delivery:workflow.exclusiveType' : 'delivery:workflow.freelanceType')}</p>}
                                {profile.hiringStatus === 'ACCEPTED' ? (
                                    <button
                                        disabled
                                        className="workspace-button w-full py-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-not-allowed"
                                        aria-label={String(
                                            t('common:alreadyHired'),
                                        )}
                                    >
                                        <CheckCircle size={20} />
                                        {t('common:alreadyHired')}
                                    </button>
                                ) : profile.hiringStatus === 'PENDING' && profile.hiringRequestSenderRole === 'DRIVER' ? (
                                    <div className="space-y-2">
                                        <p className="text-sm text-[var(--work-muted)]">{t('delivery:workflow.applicationReceived')}</p>
                                        <Link to="/delivery-drivers?mainTab=incoming" className="workspace-button w-full min-h-11 px-4 py-3 border border-[var(--work-line)] text-[var(--work-action)] justify-center">
                                            {t('delivery:workflow.reviewApplication')}
                                        </Link>
                                    </div>
                                ) : profile.hiringStatus === 'PENDING' && profile.hiringRequestSenderRole === 'STORE' ? (
                                    <div className="flex gap-2">
                                        <button
                                            disabled
                                            className="workspace-button flex-1 py-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-not-allowed"
                                            aria-label={String(
                                                t('common:requestSent'),
                                            )}
                                        >
                                            <CheckCircle size={20} />
                                            {t('common:requestSent')}
                                        </button>
                                        <button
                                            onClick={() =>
                                                handleCancelRequest(
                                                    profile.hiringRequestId,
                                                    profile.id,
                                                )
                                            }
                                            disabled={!canCancelInvitation(profile) || !!hiringId}
                                            className="workspace-button px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 dark:text-rose-400 font-semibold rounded-xl transition-all flex items-center justify-center disabled:opacity-50 active:scale-[0.98]"
                                            title={t(
                                                'dashboard:cancelInvitation',
                                            )}
                                            aria-label={t('dashboard:cancelInvitation')}
                                        >
                                            {hiringId === profile.id ? (
                                                <div className="w-5 h-5 border-2 border-rose-600/30 border-t-rose-600 rounded-full animate-spin" />
                                            ) : (
                                                <XCircle size={20} />
                                            )}
                                        </button>
                                    </div>
                                ) : profile.hiringStatus === 'PENDING' ? (
                                    <p className="text-sm text-[var(--work-muted)]">{t('common:pending')}</p>
                                ) : (
                                    <button
                                        onClick={() => handleHire(profile.id)}
                                        disabled={!canHire || !!hiringId}
                                        className="workspace-button w-full py-3 bg-primary hover:bg-primary text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-none shadow-none active:scale-[0.98]"
                                        aria-label={String(
                                            t('delivery:workflow.invite'),
                                        )}
                                    >
                                        {hiringId === profile.id ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <CheckCircle size={20} />
                                        )}
                                        {t('delivery:workflow.invite')}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-24 text-slate-500 bg-slate-50/50 dark:bg-slate-800/30 rounded-2xl border-2 border-dashed border-slate-100 dark:border-slate-800">
                    <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                        <Search size={40} className="text-slate-500" />
                    </div>
                    <p className="text-lg font-medium text-slate-500 dark:text-slate-500 mb-2">
                        {t('common:no_results')}
                    </p>
                    <p className="text-sm max-w-xs text-center">
                        {t('common:adjustSearch')}
                    </p>
                </div>
            )}

            {!loading && totalPages > 1 && (
                <div className="flex justify-center mt-8 gap-2">
                    <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="workspace-button px-4 py-2 border rounded-lg disabled:opacity-50"
                        aria-label={String(t('common:previous'))}
                    >
                        {t('common:previous')}
                    </button>
                    <span className="px-4 py-2 flex items-center">
                        {page} / {totalPages}
                    </span>
                    <button
                        onClick={() =>
                            setPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={page === totalPages}
                        className="workspace-button px-4 py-2 border rounded-lg disabled:opacity-50"
                        aria-label={String(t('common:next'))}
                    >
                        {t('common:next')}
                    </button>
                </div>
            )}

            {isCancelModalOpen && (
                <ConfirmModal
                    isOpen={isCancelModalOpen}
                    title={t('delivery:drivers.drivers.cancel_hiring_title')}
                    message={t(
                        'delivery:drivers.drivers.confirm_cancel_hiring',
                    )}
                    onConfirm={confirmCancelRequest}
                    onCancel={() => {
                        setIsCancelModalOpen(false);
                        setCancelData(null);
                    }}
                />
            )}

            {isHireModalOpen && (
                <WorkspaceDialog
                    isOpen={isHireModalOpen}
                    title={t('delivery:workflow.invite')}
                    busy={!!hiringId}
                    onClose={() => { setIsHireModalOpen(false); setHireId(null); }}
                    footer={<>
                        <button className="workspace-button workspace-button-secondary" disabled={!!hiringId} onClick={() => { setIsHireModalOpen(false); setHireId(null); }}>{t('common:cancel')}</button>
                        <button className="workspace-button workspace-button-primary" disabled={!!hiringId || !canHire} onClick={confirmHire}>{t('delivery:workflow.invite')}</button>
                    </>}
                >
                    <p className="mb-4 text-sm text-[var(--dash-muted)]">{t('delivery:workflow.inviteTypeConfirm')}</p>
                    <HiringWorkTypeSelector value={requestedDriverType} onChange={setRequestedDriverType} disabled={!!hiringId} />
                    <label className="workspace-label mt-4 block" htmlFor="hiring-offer-notes">{t('delivery:workflow.requestNotes')}</label>
                    <textarea id="hiring-offer-notes" className="workspace-textarea mt-2 w-full" maxLength={1000} rows={3} value={offerNotes} disabled={!!hiringId} onChange={event => setOfferNotes(event.target.value)} />
                </WorkspaceDialog>
            )}
        </div>
    );
};

export default FreelancerMarketplace;
