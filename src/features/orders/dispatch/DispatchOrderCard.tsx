import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock3, MapPin, Store, CheckCircle2, AlertTriangle, PackageCheck } from 'lucide-react';
import type { DispatchOrderTimeline } from './dispatch.api';
import { durationClock, remainingSeconds, responseWindow, searchingStates } from './dispatch-timeline';
import { formatClock } from '../../../utils/time-format';
import DispatchDriverTimeline from './DispatchDriverTimeline';
import DispatchSearchActions from './DispatchSearchActions';
import RecoverOrderAction from './RecoverOrderAction';

export default function DispatchOrderCard({ order, now, isRTL, canAssign, canRecover, pending, onChanged, onReprepare, searchWindowMinutes, onTripControls }: {
    order: DispatchOrderTimeline; now: number; isRTL: boolean; canAssign: boolean; canRecover: boolean;
    searchWindowMinutes?: number; onTripControls?: () => void;
    pending: boolean; onChanged: () => void;
    onReprepare: (id: string, minutes: number, reason: string) => Promise<void>;
}) {
    const { t } = useTranslation('orders');
    const matching = order.matching;
    const searching = searchingStates.includes(matching.state) || (matching.reason === 'response_expired' && order.attempts.some(attempt => attempt.current));
    const remaining = remainingSeconds(matching.searchDeadline, now);
    const window = matching.searchStartedAt ? responseWindow(matching.searchStartedAt, matching.searchDeadline) : null;
    const accepted = ['assigned', 'picked_up'].includes(matching.state) || (order.orderStatus === 'delivered' && !!order.currentDriver);
    const checking = matching.reason === 'response_expired' && order.attempts.some(attempt => attempt.current);
    const queued = matching.state === 'searching' && !matching.searchStartedAt;
    const label = queued ? 'timeline.queued' : checking ? 'timeline.checkingResponse' : matching.canSearchAgain ? 'matching.noDriverAccepted' : matching.state === 'complete' ? `timeline.statuses.${order.orderStatus}` : `timeline.states.${matching.state}`;
    const Icon = matching.state === 'needs_attention' ? AlertTriangle : accepted ? CheckCircle2 : Clock3;
    const town = (isRTL ? order.destination.townAr : order.destination.town) || order.destination.town;
    const place = (isRTL ? order.destination.placeAr : order.destination.place) || order.destination.place;
    return <article className="workspace-panel dispatch-order-card" data-state={matching.state} aria-labelledby={`dispatch-order-${order.orderId}`}>
        <header className="dispatch-order-heading">
            <div><h2 id={`dispatch-order-${order.orderId}`}><Link to={`/orders/${encodeURIComponent(order.orderId)}`}><bdi>{order.orderNumber}</bdi></Link></h2>
                <div className="dispatch-order-context">{order.branch && <span><Store size={13} aria-hidden="true" />{isRTL ? order.branch.nameAr || order.branch.name : order.branch.name}</span>}{(town || place) && <span><MapPin size={13} aria-hidden="true" />{[town, place].filter(Boolean).join(' · ')}</span>}<span>{t(`timeline.statuses.${order.orderStatus}`, { defaultValue: order.orderStatus })}</span></div>
            </div>
            <span className="dispatch-order-state" role="status" aria-atomic="true"><Icon size={14} aria-hidden="true" />{t(label)}<span className="sr-only"> {order.attempts.find(attempt => attempt.current)?.driver?.name || order.currentDriver?.name || ''}</span></span>
        </header>
        <div className="dispatch-order-search-summary">
            <div><p>{queued ? t('timeline.queuedHelp') : checking ? t('timeline.checkingHint') : t(matching.state === 'needs_attention' ? `matching.reasons.${matching.reason}` : `timeline.help.${matching.state}`, { defaultValue: t('matching.reviewHelp') })}</p></div>
            {searching && matching.searchDeadline && <div className="dispatch-round-clock"><span>{t(remaining === 0 ? 'timeline.searchDeadlineReached' : 'timeline.searchEndsIn')}</span><bdi role="timer" aria-label={t('timeline.searchEndsIn')}>{durationClock(remaining)}</bdi><small>{t('timeline.searchWindow')} <bdi>{durationClock(window)}</bdi></small>{window && remaining !== null ? <progress max={window} value={Math.min(window, remaining)} aria-label={t('timeline.searchEndsIn')} /> : null}</div>}
            {accepted && !order.pickedUpAt && order.pickupCutoff && <span className="dispatch-round-ended">{t('timeline.pickupBy')} <bdi>{formatClock(order.pickupCutoff, isRTL ? 'ar-EG' : 'en-US')}</bdi></span>}
            {queued && searchWindowMinutes && <span className="dispatch-round-ended">{t('timeline.searchWindow')} <bdi>{durationClock(searchWindowMinutes * 60)}</bdi></span>}
            {!searching && order.searchEndedAt && ['search_ended', 'all_drivers_declined', 'retry_exhausted'].includes(matching.reason || '') && <span className="dispatch-round-ended">{t('timeline.searchEndedAt')} <bdi>{formatClock(order.searchEndedAt!, isRTL ? 'ar-EG' : 'en-US')}</bdi></span>}
        </div>
        {order.pickupOverdue && <p role="status" className="dispatch-pickup-alert"><AlertTriangle size={16} aria-hidden="true" /><strong>{t('timeline.pickupOverdue')}</strong>{t('timeline.pickupReview')}</p>}
        <DispatchDriverTimeline order={order} now={now} isRTL={isRTL} />
        {accepted && <div className="dispatch-fulfilment-strip"><span data-done="true"><CheckCircle2 size={15} aria-hidden="true" />{t('timeline.driverAssigned')}{order.currentDriver?.name && <strong>{order.currentDriver.name}</strong>}</span><span data-done={!!order.pickedUpAt}><PackageCheck size={15} aria-hidden="true" />{t(order.pickedUpAt ? 'timeline.pickedUp' : 'timeline.awaitingPickup')}</span><span data-done={order.orderStatus === 'delivered'}>{t(order.orderStatus === 'delivered' ? 'timeline.delivered' : 'timeline.deliveryPending')}</span></div>}
        <footer className="dispatch-order-actions">
            <DispatchSearchActions data={matching} canAssign={canAssign} pending={pending} onChanged={onChanged} />
            {canRecover && matching.reason === 'pickup_cutoff' && !matching.tripId && <RecoverOrderAction orderId={order.orderId} exceptionId={order.orderId} pending={pending} onRecover={onReprepare} />}
            {canAssign && matching.tripId && !order.pickedUpAt && onTripControls && <button type="button" className="workspace-button workspace-button-secondary" onClick={onTripControls}>{t('timeline.managePickup')}</button>}
            <Link className="dispatch-text-link" to={`/orders/${encodeURIComponent(order.orderId)}`}>{t('dispatch.viewOrder')}</Link>
        </footer>
    </article>;
}
