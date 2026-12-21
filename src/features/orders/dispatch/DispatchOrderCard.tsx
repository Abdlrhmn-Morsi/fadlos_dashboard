import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock3, MapPin, Store, CheckCircle2, AlertTriangle, PackageCheck, ReceiptText, ArrowRight, CalendarDays } from 'lucide-react';
import type { DispatchOrderTimeline } from './dispatch.api';
import { durationClock, remainingSeconds, responseWindow, searchingStates } from './dispatch-timeline';
import { formatClock, formatTimestamp } from '../../../utils/time-format';
import DispatchDriverTimeline from './DispatchDriverTimeline';
import DispatchSearchActivity from './DispatchSearchActivity';
import DispatchCustomerSummary from './DispatchCustomerSummary';
import DispatchSearchActions from './DispatchSearchActions';
import RecoverOrderAction from './RecoverOrderAction';

export default function DispatchOrderCard({ order, now, isRTL, canAssign, canRecover, pending, onChanged, onReprepare, onUpdatePreparation, searchWindowMinutes, onTripControls, canViewCustomer = false, canViewCustomerDetails = false, canViewDriverDetails = false }: {
    order: DispatchOrderTimeline; now: number; isRTL: boolean; canAssign: boolean; canRecover: boolean;
    searchWindowMinutes?: number; onTripControls?: () => void; canViewCustomer?: boolean; canViewCustomerDetails?: boolean; canViewDriverDetails?: boolean;
    pending: boolean; onChanged: () => void;
    onReprepare: (id: string, minutes: number, reason: string) => Promise<void>;
    onUpdatePreparation?: (id: string, minutes: number) => Promise<void>;
}) {
    const { t } = useTranslation('orders');
    const matching = order.matching;
    const checking = matching.reason === 'response_expired' && order.attempts.some(attempt => attempt.current);
    const searching = searchingStates.includes(matching.state) || checking;
    const remaining = remainingSeconds(matching.searchDeadline, now);
    const window = matching.searchStartedAt ? responseWindow(matching.searchStartedAt, matching.searchDeadline) : null;
    const assigned = ['assigned', 'picked_up'].includes(matching.state) || (order.orderStatus === 'delivered' && !!order.currentDriver);
    const queued = matching.state === 'searching' && !matching.searchStartedAt;
    const terminal = ['cancelled', 'returned', 'delivered'].includes(order.orderStatus);
    const label = queued ? 'timeline.queued' : checking ? 'timeline.checkingResponse' : matching.canSearchAgain ? 'matching.noDriverAccepted' : matching.state === 'complete' ? `timeline.statuses.${order.orderStatus}` : `timeline.states.${matching.state}`;
    const Icon = matching.state === 'needs_attention' ? AlertTriangle : assigned ? CheckCircle2 : Clock3;
    const town = (isRTL ? order.destination.townAr : order.destination.town) || order.destination.town;
    const place = (isRTL ? order.destination.placeAr : order.destination.place) || order.destination.place;
    const explain = queued || ['needs_attention', 'off', 'unconfigured', 'waiting_preparation'].includes(matching.state);
    return <article className="workspace-panel dispatch-order-card" data-state={matching.state} aria-labelledby={`dispatch-order-${order.orderId}`}>
        <header className="dispatch-order-heading">
            <div className="dispatch-order-reference"><h2 id={`dispatch-order-${order.orderId}`}><ReceiptText size={16} aria-hidden="true" /><Link to={`/orders/${encodeURIComponent(order.orderId)}`}><bdi>{order.orderNumber}</bdi></Link></h2><div className="dispatch-order-context" dir={isRTL ? 'rtl' : 'ltr'}>{order.createdAt && <span title={t('timeline.orderDateFilter')}><CalendarDays size={12} aria-hidden="true" /><time dateTime={order.createdAt}>{formatTimestamp(order.createdAt, isRTL ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></span>}{order.branch && <span><Store size={12} aria-hidden="true" />{isRTL ? order.branch.nameAr || order.branch.name : order.branch.name}</span>}{(town || place) && <span><MapPin size={12} aria-hidden="true" />{[town, place].filter(Boolean).join(' · ')}</span>}<span className="dispatch-food-state"><PackageCheck size={12} aria-hidden="true" />{t(`timeline.statuses.${order.orderStatus}`, { defaultValue: order.orderStatus })}</span></div></div>
            <DispatchCustomerSummary customer={order.customer} canView={canViewCustomer} canOpenDetails={canViewCustomerDetails} isRTL={isRTL} />
            <div className="dispatch-order-live" dir={isRTL ? 'rtl' : 'ltr'}>
                <span className="dispatch-order-state" role="status" aria-atomic="true"><Icon size={13} aria-hidden="true" />{t(label)}<span className="sr-only"> {order.attempts.find(attempt => attempt.current)?.driver?.name || order.currentDriver?.name || ''}</span></span>
                {searching && matching.searchDeadline && <div className="dispatch-round-clock"><span>{t(remaining === 0 ? 'timeline.searchDeadlineReached' : 'timeline.searchEndsIn')}</span><bdi role="timer" aria-label={t('timeline.searchEndsIn')}>{durationClock(remaining)}</bdi><small title={t('timeline.searchWindow')}>/ <bdi>{durationClock(window)}</bdi><span className="sr-only"> {t('timeline.searchWindow')}</span></small>{window && remaining !== null ? <span className="dispatch-inline-progress" role="progressbar" aria-label={t('timeline.searchEndsIn')} aria-valuemin={0} aria-valuemax={window} aria-valuenow={Math.min(window, remaining)}><span style={{ transform: `scaleX(${Math.min(1, remaining / window)})` }} /></span> : null}</div>}
                {assigned && !order.pickedUpAt && order.pickupCutoff && <span className="dispatch-round-ended"><Clock3 size={12} aria-hidden="true" />{t('timeline.pickupBy')} <bdi>{formatClock(order.pickupCutoff, isRTL ? 'ar-EG' : 'en-US')}</bdi></span>}
                {queued && searchWindowMinutes && <span className="dispatch-round-ended">{t('timeline.searchWindow')} <bdi>{durationClock(searchWindowMinutes * 60)}</bdi></span>}
                {!searching && order.searchEndedAt && ['search_ended', 'all_drivers_declined', 'retry_exhausted'].includes(matching.reason || '') && <span className="dispatch-round-ended">{t('timeline.searchEndedAt')} <bdi>{formatClock(order.searchEndedAt!, isRTL ? 'ar-EG' : 'en-US')}</bdi></span>}
            </div>
        </header>
        {explain && <p className="dispatch-order-hint"><Icon size={13} aria-hidden="true" />{queued ? t('timeline.queuedHelp') : checking ? t('timeline.checkingHint') : t(matching.state === 'needs_attention' ? `matching.reasons.${matching.reason}` : `timeline.help.${matching.state}`, { defaultValue: t('matching.reviewHelp') })}</p>}
        <DispatchSearchActivity order={order} now={now} />
        {order.pickupOverdue && <p role="status" className="dispatch-pickup-alert"><AlertTriangle size={15} aria-hidden="true" /><strong>{t('timeline.pickupOverdue')}</strong>{t('timeline.pickupReview')}</p>}
        <DispatchDriverTimeline canViewDriverDetails={canViewDriverDetails} order={order} now={now} isRTL={isRTL} />
        <footer className="dispatch-order-actions">
            {assigned && <div className="dispatch-fulfilment-strip"><span data-done="true"><CheckCircle2 size={14} aria-hidden="true" />{t('timeline.driverAssigned')}</span><ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" /><span data-done={!!order.pickedUpAt}><PackageCheck size={14} aria-hidden="true" />{t(order.pickedUpAt ? 'timeline.pickedUp' : 'timeline.awaitingPickup')}</span><ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" /><span data-done={order.orderStatus === 'delivered'}>{t(order.orderStatus === 'delivered' ? 'timeline.delivered' : 'timeline.deliveryPending')}</span></div>}
            <DispatchSearchActions data={matching} canAssign={canAssign} pending={pending} onChanged={onChanged} />
            {canRecover && (matching.canUpdatePreparation || matching.canPrepareFreshFood) && <RecoverOrderAction orderId={order.orderId} exceptionId={order.orderId} pending={pending} canUpdatePreparation={matching.canUpdatePreparation === true} canPrepareFreshFood={matching.canPrepareFreshFood === true} onRecover={onReprepare} onUpdatePreparation={onUpdatePreparation} />}
            {canAssign && !terminal && matching.state !== 'complete' && matching.tripId && !order.pickedUpAt && onTripControls && <button type="button" className="workspace-button workspace-button-secondary" onClick={onTripControls}>{t('timeline.managePickup')}</button>}
            <Link className="workspace-button workspace-button-secondary dispatch-open-order" to={`/orders/${encodeURIComponent(order.orderId)}`}><ReceiptText size={15} aria-hidden="true" />{t('dispatch.viewOrder')}<ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" /></Link>
        </footer>
    </article>;
}
