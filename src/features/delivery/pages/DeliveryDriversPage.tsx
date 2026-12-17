import '../driver-workspace.css';
import HiringRequestsList from '../components/HiringRequestsList';
import { storeHiringActions, hiringWorkType } from '../hiring-request-actions';
import StoreHiringSwitch from '../components/StoreHiringSwitch';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import React, { useState, useEffect, useRef } from 'react';
import ConfirmationModal from '../../../components/ui/ConfirmationModal';
import { useAuth } from '../../../contexts/AuthContext';
import { Permissions } from '../../../types/permissions';
import { DeliveryDriversList, FreelancerMarketplace } from '../components';
import { useTranslation } from 'react-i18next';
import { Truck, Globe, Clock } from 'lucide-react';
import clsx from 'clsx';
import { useLanguage } from '../../../contexts/LanguageContext';
import {
    getSentHiringRequests,
    getReceivedHiringRequests,
    respondToHiringRequest,
    cancelHiringRequest,
    respondToTransition,
    getPendingCounts,
} from '../api/delivery-drivers.api';
import { useCache } from '../../../contexts/CacheContext';
import { invalidateOrderCycleCaches } from '../../../contexts/operational-cache';
import { useSearchParams } from 'react-router-dom';
import { toast } from '../../../utils/toast';

const DeliveryDriversPage = () => {
    const { t } = useTranslation(['common', 'dashboard', 'delivery']);
    const { isRTL } = useLanguage();
    const { invalidateCache } = useCache();
    const { hasPermission } = useAuth();
    const actionInFlight = useRef(false);
    const [requestError, setRequestError] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();

    const mainTabParam = searchParams.get('mainTab');
    const validTabs = ['my-drivers', 'incoming', 'sent', 'marketplace'];
    const activeTab =
        mainTabParam && validTabs.includes(mainTabParam)
            ? (mainTabParam as
                  | 'my-drivers'
                  | 'incoming'
                  | 'sent'
                  | 'marketplace')
            : 'my-drivers';

    const setActiveTab = (
        tab: 'my-drivers' | 'incoming' | 'sent' | 'marketplace',
    ) => {
        setSearchParams(
            (prev) => {
                prev.set('mainTab', tab);
                return prev;
            },
            { replace: true },
        );
    };

    const [incomingRequestsData, setIncomingRequestsData] = useState<{
        requests: any[];
        totalPages: number;
        page: number;
    }>({
        requests: [],
        totalPages: 1,
        page: 1,
    });
    const [sentRequestsData, setSentRequestsData] = useState<{
        requests: any[];
        totalPages: number;
        page: number;
    }>({
        requests: [],
        totalPages: 1,
        page: 1,
    });
    const [loading, setLoading] = useState(false);
    const activeTabRef = useRef(activeTab);
    activeTabRef.current = activeTab;
    const fetchVersions = useRef({ incoming: 0, sent: 0 });
    const [cancellingRequestId, setCancellingRequestId] = useState<
        string | null
    >(null);
    const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(
        null,
    );
    const [acceptingRequestId, setAcceptingRequestId] = useState<string | null>(
        null,
    );
    const [activeActionRequest, setActiveActionRequest] = useState<any | null>(
        null,
    );

    const [pendingCounts, setPendingCounts] = useState<{
        incoming: number;
        sent: number;
        resignations: number;
    }>({
        incoming: 0,
        sent: 0,
        resignations: 0,
    });

    const [actionBusy, setActionBusy] = useState(false);

    const fetchCounts = async () => {
        try {
            const counts = await getPendingCounts();
            if (counts) setPendingCounts(counts);
        } catch (error) {
            console.error('Failed to fetch pending counts:', error);
        }
    };

    useEffect(() => {
        fetchCounts();
    }, []);

    const fetchIncomingRequests = async (
        page: number = incomingRequestsData.page,
    ) => {
        const version = ++fetchVersions.current.incoming;
        if (activeTabRef.current === 'incoming') { setLoading(true); setRequestError(false); }
        try {
            const response = await getReceivedHiringRequests({
                page,
                limit: 10,
            });
            if (version !== fetchVersions.current.incoming) return;
            if (response) {
                setIncomingRequestsData({
                    requests: response.data || [],
                    totalPages: response.meta?.totalPages || 1,
                    page,
                });
            }
        } catch (error) {
            if (version === fetchVersions.current.incoming && activeTabRef.current === 'incoming') setRequestError(true);
        } finally {
            if (version === fetchVersions.current.incoming && activeTabRef.current === 'incoming') setLoading(false);
        }
    };

    const fetchSentRequests = async (page: number = sentRequestsData.page) => {
        const version = ++fetchVersions.current.sent;
        if (activeTabRef.current === 'sent') { setLoading(true); setRequestError(false); }
        try {
            const response = await getSentHiringRequests({ page, limit: 10 });
            if (version !== fetchVersions.current.sent) return;
            if (response) {
                setSentRequestsData({
                    requests: response.data || [],
                    totalPages: response.meta?.totalPages || 1,
                    page,
                });
            }
        } catch (error) {
            if (version === fetchVersions.current.sent && activeTabRef.current === 'sent') setRequestError(true);
        } finally {
            if (version === fetchVersions.current.sent && activeTabRef.current === 'sent') setLoading(false);
        }
    };

    React.useEffect(() => {
        if (activeTab === 'incoming') fetchIncomingRequests(1);
        else if (activeTab === 'sent') fetchSentRequests(1);
    }, [activeTab]);

    const canAct = (request: any, action: 'ACCEPT' | 'REJECT' | 'CANCEL') => {
        const tab = action === 'CANCEL' ? 'sent' : 'incoming';
        if (activeTabRef.current !== tab || !hasPermission(request.status === 'TRANSITION_OFFER' && action !== 'CANCEL' ? Permissions.DELIVERY_DRIVERS_UPDATE : Permissions.DELIVERY_DRIVERS_CREATE)) return false;
        const list = tab === 'sent' ? sentRequestsData.requests : incomingRequestsData.requests;
        const current = list.find(item => item.id === request?.id);
        if (!current || current.status !== request.status || hiringWorkType(current) !== hiringWorkType(request) || current.notes !== request.notes || current.type !== request.type || current.requestToken !== request.requestToken || (current.initiatedBy ?? current.senderRole) !== (request.initiatedBy ?? request.senderRole)) return false;
        const actions = storeHiringActions(current);
        return action === 'CANCEL' ? actions.cancel : actions.respond;
    };

    const refreshChangedRequest = async () => {
        setCancellingRequestId(null);
        setRejectingRequestId(null);
        setAcceptingRequestId(null);
        setActiveActionRequest(null);
        toast.error(t('delivery:workflow.requestChanged'));
        await Promise.all([fetchIncomingRequests(), fetchSentRequests(), fetchCounts()]);
    };

    const handleHiringAction = async (
        request: any,
        action: 'ACCEPT' | 'REJECT' | 'CANCEL',
    ) => {
        if (actionInFlight.current || !canAct(request, action)) return;
        const requestId = request.id;
        setActiveActionRequest(request);
        if (action === 'CANCEL') {
            setCancellingRequestId(requestId);
            return;
        }

        if (action === 'REJECT') {
            setRejectingRequestId(requestId);
            return;
        }

        if (action === 'ACCEPT') {
            setAcceptingRequestId(requestId);
            return;
        }
    };

    const confirmCancel = async () => {
        if (!cancellingRequestId || !activeActionRequest) return;
        if (!canAct(activeActionRequest, 'CANCEL')) { await refreshChangedRequest(); return; }
        if (actionInFlight.current) return;
        actionInFlight.current = true;
        setActionBusy(true);
        try {
            await cancelHiringRequest(cancellingRequestId, activeActionRequest.requestToken ?? undefined);
            invalidateOrderCycleCaches(invalidateCache);
            toast.success(
                t(
                    'delivery:drivers.drivers.cancel_hiring_success',
                    'Hiring request cancelled successfully',
                ),
            );
            await Promise.all([fetchIncomingRequests(), fetchSentRequests(), fetchCounts()]);
        } catch (error: any) {
            console.error(`Failed to cancel hiring request:`, error);
            toast.error(error.response?.data?.message || t('common:error'));
            await Promise.all([fetchIncomingRequests(), fetchSentRequests(), fetchCounts()]);
        } finally {
            actionInFlight.current = false;
            setActionBusy(false);
            setCancellingRequestId(null);
            setActiveActionRequest(null);
        }
    };

    const [rejectionReason, setRejectionReason] = useState<string>('');

    const confirmReject = async () => {
        if (!rejectingRequestId || !activeActionRequest) return;
        if (!canAct(activeActionRequest, 'REJECT')) { await refreshChangedRequest(); return; }

        if (!rejectionReason.trim()) {
            toast.error(t('common:rejection_reason_required'));
            return;
        }

        if (actionInFlight.current) return;
        actionInFlight.current = true;
        setActionBusy(true);
        try {
            if (activeActionRequest.status === 'TRANSITION_OFFER') {
                await respondToTransition(
                    rejectingRequestId,
                    false,
                    rejectionReason,
                    activeActionRequest.requestToken ?? undefined,
                );
            } else {
                await respondToHiringRequest(
                    rejectingRequestId,
                    'REJECTED',
                    rejectionReason,
                    activeActionRequest.requestToken ?? undefined,
                );
            }
            invalidateOrderCycleCaches(invalidateCache);
            toast.success(
                t('common:rejectedSuccessfully', 'Rejected successfully'),
            );
            await Promise.all([fetchIncomingRequests(), fetchCounts()]);
        } catch (error: any) {
            console.error(`Failed to reject request:`, error);
            toast.error(error.response?.data?.message || t('common:error'));
            await Promise.all([fetchIncomingRequests(), fetchSentRequests(), fetchCounts()]);
        } finally {
            actionInFlight.current = false;
            setActionBusy(false);
            setRejectingRequestId(null);
            setActiveActionRequest(null);
            setRejectionReason('');
        }
    };

    const confirmAccept = async () => {
        if (!acceptingRequestId || !activeActionRequest) return;
        if (!canAct(activeActionRequest, 'ACCEPT')) { await refreshChangedRequest(); return; }
        if (actionInFlight.current) return;
        actionInFlight.current = true;
        setActionBusy(true);
        try {
            if (activeActionRequest.status === 'TRANSITION_OFFER') {
                await respondToTransition(acceptingRequestId, true, undefined, activeActionRequest.requestToken ?? undefined);
            } else {
                await respondToHiringRequest(acceptingRequestId, 'ACCEPTED', undefined, activeActionRequest.requestToken ?? undefined);
            }
            invalidateOrderCycleCaches(invalidateCache);
            toast.success(
                t('common:acceptedSuccessfully', 'Accepted successfully'),
            );
            await Promise.all([fetchIncomingRequests(), fetchSentRequests(), fetchCounts()]);
        } catch (error: any) {
            console.error(`Failed to accept request:`, error);
            toast.error(error.response?.data?.message || t('common:error'));
            await Promise.all([fetchIncomingRequests(), fetchSentRequests(), fetchCounts()]);
        } finally {
            actionInFlight.current = false;
            setActionBusy(false);
            setAcceptingRequestId(null);
            setActiveActionRequest(null);
        }
    };

    return (
        <div className="workspace-page driver-workspace p-6 space-y-4">
            <div className="flex items-center justify-between mb-4">
                <h1 className="workspace-page-title text-2xl font-semibold text-slate-900 dark:text-white">
                    {t('delivery:drivers.title')}
                </h1>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">
                {t('delivery:drivers.app_registration_notice')}
            </p>

            <StoreHiringSwitch />
            <div
                className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto"
                aria-label={t('delivery:workflow.navigation')}
            >
                <button
                    onClick={() => setActiveTab('my-drivers')}
                    aria-pressed={activeTab === 'my-drivers'}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap',
                            activeTab === 'my-drivers'
                                ? 'border-primary/20 text-primary dark:text-primary'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-500',
                        ) || '')
                    }
                    aria-label={String(t('delivery:drivers.my_drivers'))}
                >
                    <Truck size={18} />
                    {t('delivery:drivers.my_drivers')}
                </button>
                <button
                    onClick={() => setActiveTab('incoming')}
                    aria-pressed={activeTab === 'incoming'}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'flex items-center justify-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap',
                            activeTab === 'incoming'
                                ? 'border-primary/20 text-primary dark:text-primary'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-500',
                        ) || '')
                    }
                    aria-label={String(t('dashboard:incomingRequests'))}
                >
                    <Clock size={18} />
                    {t('dashboard:incomingRequests')}
                    {pendingCounts.incoming > 0 && (
                        <span className="flex items-center justify-center min-w-5 h-5 px-1 bg-rose-500 text-white text-[11px] font-semibold rounded-full ml-1">
                            {pendingCounts.incoming}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('sent')}
                    aria-pressed={activeTab === 'sent'}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'flex items-center justify-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap',
                            activeTab === 'sent'
                                ? 'border-primary/20 text-primary dark:text-primary'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-500',
                        ) || '')
                    }
                    aria-label={String(t('dashboard:sentInvitations'))}
                >
                    <Globe size={18} />
                    {t('dashboard:sentInvitations')}
                    {pendingCounts.sent > 0 && (
                        <span className="flex items-center justify-center min-w-5 h-5 px-1 bg-amber-500 text-white text-[11px] font-semibold rounded-full ml-1">
                            {pendingCounts.sent}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('marketplace')}
                    aria-pressed={activeTab === 'marketplace'}
                    className={
                        'workspace-button ' +
                        (clsx(
                            'flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap',
                            activeTab === 'marketplace'
                                ? 'border-primary/20 text-primary dark:text-primary'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-500',
                        ) || '')
                    }
                    aria-label={String(t('delivery:drivers.marketplace'))}
                >
                    <Globe size={18} />
                    {t('delivery:drivers.marketplace')}
                </button>
            </div>

            {requestError &&
                (activeTab === 'incoming' || activeTab === 'sent') && (
                    <div role="alert" className="workspace-panel p-4">
                        <p>{t('delivery:workflow.loadError')}</p>
                        <button
                            className="workspace-button min-h-11 text-primary"
                            onClick={() =>
                                activeTab === 'incoming'
                                    ? fetchIncomingRequests()
                                    : fetchSentRequests()
                            }
                        >
                            {t('delivery:workflow.refresh')}
                        </button>
                    </div>
                )}
            {activeTab === 'my-drivers' && (
                <>
                    <DeliveryDriversList
                        onChanged={fetchCounts}
                        pendingCounts={pendingCounts}
                    />
                </>
            )}
            {activeTab === 'incoming' && (
                <>
                    <HiringRequestsList
                        requests={incomingRequestsData.requests}
                        type="incoming"
                        loading={loading}
                        busy={actionBusy}
                        canAct={canAct}
                        onAction={handleHiringAction}
                    />
                    {!loading && incomingRequestsData.totalPages > 1 && (
                        <div className="flex justify-center mt-8 gap-2">
                            <button
                                onClick={() =>
                                    fetchIncomingRequests(
                                        Math.max(
                                            1,
                                            incomingRequestsData.page - 1,
                                        ),
                                    )
                                }
                                disabled={incomingRequestsData.page === 1}
                                className="workspace-button px-4 py-2 border rounded-lg disabled:opacity-50"
                                aria-label={String(t('common:previous'))}
                            >
                                {t('common:previous')}
                            </button>
                            <span className="px-4 py-2 flex items-center">
                                {incomingRequestsData.page} /{' '}
                                {incomingRequestsData.totalPages}
                            </span>
                            <button
                                onClick={() =>
                                    fetchIncomingRequests(
                                        Math.min(
                                            incomingRequestsData.totalPages,
                                            incomingRequestsData.page + 1,
                                        ),
                                    )
                                }
                                disabled={
                                    incomingRequestsData.page ===
                                    incomingRequestsData.totalPages
                                }
                                className="workspace-button px-4 py-2 border rounded-lg disabled:opacity-50"
                                aria-label={String(t('common:next'))}
                            >
                                {t('common:next')}
                            </button>
                        </div>
                    )}
                </>
            )}
            {activeTab === 'sent' && (
                <>
                    <HiringRequestsList
                        requests={sentRequestsData.requests}
                        type="sent"
                        loading={loading}
                        busy={actionBusy}
                        canAct={canAct}
                        onAction={handleHiringAction}
                    />
                    {!loading && sentRequestsData.totalPages > 1 && (
                        <div className="flex justify-center mt-8 gap-2">
                            <button
                                onClick={() =>
                                    fetchSentRequests(
                                        Math.max(1, sentRequestsData.page - 1),
                                    )
                                }
                                disabled={sentRequestsData.page === 1}
                                className="workspace-button px-4 py-2 border rounded-lg disabled:opacity-50"
                                aria-label={String(t('common:previous'))}
                            >
                                {t('common:previous')}
                            </button>
                            <span className="px-4 py-2 flex items-center">
                                {sentRequestsData.page} /{' '}
                                {sentRequestsData.totalPages}
                            </span>
                            <button
                                onClick={() =>
                                    fetchSentRequests(
                                        Math.min(
                                            sentRequestsData.totalPages,
                                            sentRequestsData.page + 1,
                                        ),
                                    )
                                }
                                disabled={
                                    sentRequestsData.page ===
                                    sentRequestsData.totalPages
                                }
                                className="workspace-button px-4 py-2 border rounded-lg disabled:opacity-50"
                                aria-label={String(t('common:next'))}
                            >
                                {t('common:next')}
                            </button>
                        </div>
                    )}
                </>
            )}
            {activeTab === 'marketplace' && <FreelancerMarketplace onChanged={fetchCounts} />}

            <ConfirmationModal
                isLoading={actionBusy}
                isOpen={!!cancellingRequestId}
                title={t('delivery:drivers.drivers.cancel_hiring_title')}
                message={t('delivery:drivers.drivers.confirm_cancel_hiring')}
                onConfirm={confirmCancel}
                onCancel={() => { setCancellingRequestId(null); setActiveActionRequest(null); }}
            />

            {rejectingRequestId && (
                <WorkspaceDialog
                    isOpen={true}
                    busy={actionBusy}
                    onClose={() => {
                        setRejectingRequestId(null);
                        setActiveActionRequest(null);
                        setRejectionReason('');
                    }}
                    title={<>{t('delivery:drivers.reject_confirm_title')}</>}
                    width="448px"
                >
                    <div className="p-0">
                        <p className="text-sm text-slate-500 font-medium mb-4">
                            {t('delivery:drivers.reject_confirm_message')}
                        </p>

                        <div className="mb-4">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500 mb-1"
                                htmlFor="field-deliverydriverspage-1"
                            >
                                {t('common:rejection_reason')}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                                value={rejectionReason}
                                onChange={(e) =>
                                    setRejectionReason(e.target.value)
                                }
                                placeholder={t(
                                    'common:rejection_reason_placeholder',
                                )}
                                className="workspace-textarea w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/50 resize-none h-24"
                                id="field-deliverydriverspage-1"
                                aria-label={String(
                                    t('common:rejection_reason'),
                                )}
                            />
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setRejectingRequestId(null);
                                    setActiveActionRequest(null);
                                    setRejectionReason('');
                                }}
                                className="workspace-button px-5 py-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-semibold text-sm transition-colors"
                                aria-label={String(t('common:cancel'))}
                            >
                                {t('common:cancel')}
                            </button>
                            <button
                                onClick={confirmReject}
                                disabled={actionBusy || !rejectionReason.trim()}
                                className="workspace-button px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label={String(t('common:reject'))}
                            >
                                {t('common:reject')}
                            </button>
                        </div>
                    </div>
                </WorkspaceDialog>
            )}

            <ConfirmationModal
                isLoading={actionBusy}
                isOpen={!!acceptingRequestId}
                title={t('delivery:drivers.drivers.accept_confirm_title')}
                message={t(activeActionRequest?.type === 'TO_FREELANCER' ? 'delivery:workflow.exitGuide' : hiringWorkType(activeActionRequest ?? {}) === 'STORE_DRIVER' ? 'delivery:workflow.acceptExclusive' : 'delivery:workflow.acceptFreelance')}
                onConfirm={confirmAccept}
                onCancel={() => { setAcceptingRequestId(null); setActiveActionRequest(null); }}
            >
                {activeActionRequest?.notes && <p className="mt-4 whitespace-pre-wrap break-words text-sm">{activeActionRequest.notes}</p>}
            </ConfirmationModal>
        </div>
    );
};

export default DeliveryDriversPage;
