import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import DriverVerificationBadge from './DriverVerificationBadge';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { storeHiringActions, hiringWorkType } from '../hiring-request-actions';

export default function HiringRequestsList({ requests, type, loading, onAction, busy = false, canAct = () => true }: { requests: any[]; type: 'incoming' | 'sent'; loading: boolean; busy?: boolean; canAct?: (request: any, action: 'ACCEPT' | 'REJECT' | 'CANCEL') => boolean; onAction: (request: any, action: 'ACCEPT' | 'REJECT' | 'CANCEL') => void }) {
    const { t } = useTranslation(['delivery', 'common', 'dashboard']);
    const { isRTL } = useLanguage();
    if (loading) return <LoadingSkeleton variant="section" />;
    return <section className="space-y-3" aria-label={t(type === 'incoming' ? 'dashboard:incomingRequests' : 'dashboard:sentInvitations')}>
        <p className="text-sm text-[var(--dash-muted)]">{t(`workflow.${type}Help`)}</p>
        {!requests.length && <div className="workspace-panel p-8 text-center" role="status">{t('drivers.no_pending')}</div>}
        {requests.map((request) => {
            const name = request.delivery?.profile?.user?.name || request.driver?.name || t('drivers.unknown_driver');
            const username = request.delivery?.profile?.user?.username || request.driver?.username;
            const avatar = request.delivery?.avatarUrl || request.driver?.deliveryProfile?.avatarUrl;
            const towns = request.delivery?.towns ?? request.driver?.deliveryProfile?.towns ?? [];
            const cityNames = Array.from(new Set<string>(towns.map((town: { arName?: string; enName?: string }) =>
                (isRTL ? town.arName?.trim() || town.enName?.trim() : town.enName?.trim() || town.arName?.trim()),
            ).filter(Boolean)));
            const exclusive = request.status === 'TRANSITION_OFFER' && request.type === 'TO_STORE_DRIVER';
            const workType = hiringWorkType(request);
            const legacyExit = request.status === 'TRANSITION_OFFER' && request.type === 'TO_FREELANCER';
            const actions = storeHiringActions(request);
            const respond = type === 'incoming' && actions.respond && canAct(request, 'ACCEPT');
            const cancel = type === 'sent' && actions.cancel && canAct(request, 'CANCEL');
            return <article key={request.id} className="workspace-panel p-4 sm:p-5">
                <div className="flex flex-wrap justify-between items-start gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                        {avatar && <ImageWithFallback src={avatar} alt="" className="size-12 rounded-full object-cover" />}
                        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-lg break-words">{name}</h2><DriverVerificationBadge status={request.delivery?.verificationStatus ?? request.driver?.deliveryProfile?.verificationStatus} /></div><p className="text-sm text-[var(--dash-muted)]">{t(legacyExit ? 'workflow.completeExit' : workType === 'STORE_DRIVER' ? 'workflow.exclusiveType' : workType === 'FREELANCER' ? 'workflow.freelanceType' : 'workflow.workTypeUnavailable')}</p></div>
                    </div>
                    <span className="rounded-lg bg-[var(--dash-accent-bg)] text-[var(--dash-accent)] px-3 py-2 text-sm">{t(`drivers.hiring_status.${request.status?.toLowerCase()}`, { defaultValue: request.status })}</span>
                </div>
                {username ? <p className="mt-2 text-sm text-[var(--dash-muted)]" dir="ltr">@{username}</p> : request.status === 'PENDING' && <p className="mt-2 text-sm text-[var(--dash-muted)]">{t('delivery:drivers.pending_username_private')}</p>}
                <p className="mt-3 flex items-start gap-2 text-sm text-[var(--dash-muted)]">
                    <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 break-words">{t('workflow.deliveryCity')}: <bdi>{cityNames.join(isRTL ? '، ' : ', ') || t('workflow.cityUnspecified')}</bdi></span>
                </p>
                {exclusive && <p className="mt-4 text-sm text-[var(--dash-muted)]">{t('workflow.exclusiveConfirm')}</p>}
                {legacyExit && <p className="mt-4 text-sm text-[var(--dash-muted)]">{t('workflow.exitGuide')}</p>}
                {(request.notes || request.responseReason || request.rejectionReason) && <p className="mt-3 text-sm break-words">{request.responseReason || request.rejectionReason || request.notes}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-[var(--dash-line)]">
                    <time className="text-sm text-[var(--dash-muted)]" dateTime={request.updatedAt}>{Number.isNaN(new Date(request.updatedAt).getTime()) ? '—' : new Date(request.updatedAt).toLocaleDateString(isRTL ? 'ar-EG' : 'en-GB', { numberingSystem: 'latn', day: 'numeric', month: 'short', year: 'numeric' })}</time>
                    {(respond || cancel) && <div className="flex flex-wrap gap-2">{respond ? <>
                        <button className="workspace-button min-h-11 px-4 bg-primary text-white" disabled={busy} onClick={() => onAction(request, 'ACCEPT')}>{t(legacyExit ? 'workflow.completeExit' : 'common:accept')}</button>
                        {!legacyExit && <button className="workspace-button min-h-11 px-4 border border-[var(--dash-line)]" disabled={busy} onClick={() => onAction(request, 'REJECT')}>{t('common:reject')}</button>}
                    </> : <button className="workspace-button min-h-11 px-4 border border-[var(--dash-line)]" disabled={busy} onClick={() => onAction(request, 'CANCEL')}>{t('dashboard:cancelInvitation')}</button>}</div>}
                </div>
            </article>;
        })}
    </section>;
}
