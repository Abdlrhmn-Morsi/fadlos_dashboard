import { formatTimestamp } from '../../../utils/time-format';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Package, Store, UserRound, Check, Clock3 } from 'lucide-react';
import type { DispatchTrip } from './dispatch.api';
import { closedTripOutcome, retryAllowed } from './dispatch-policy';

export default function DispatchTripCard({ trip, pending, onRetry, isRTL }: { trip: DispatchTrip; pending: boolean; onRetry: (trip: DispatchTrip, reason: string) => void; isRTL: boolean }) {
    const { t } = useTranslation(['orders', 'dashboard']);
    const [reason, setReason] = useState('');
    const dedicated = trip.driverType === 'STORE_DRIVER';
    const closed = trip.state === 'closed';
    const outcome = closedTripOutcome(trip);
    const showFinancials = trip.state !== 'reserved' && trip.orders.some(order => !order.excluded) && (trip.acknowledged || trip.orders.some(order => order.collected));
    const stateKey = closed ? `dispatch.outcomes.${outcome}.label` : dedicated && !trip.acknowledged && trip.state === 'pickup_open' ? 'dispatch.awaitingAck' : `dispatch.states.${trip.state}`;
    const responseKey = closed ? `dispatch.outcomes.${outcome}.help` : trip.state === 'reserved' ? 'dispatch.waitingOffer' : trip.state === 'pickup_open' && dedicated && !trip.acknowledged ? 'dispatch.waitingAck' : trip.state === 'pickup_open' ? 'dispatch.waitingPickup' : 'dispatch.onDelivery';
    const deadline = trip.responseDeadline || trip.pickupCutoff;
    const step = trip.state === 'delivering' ? 2 : trip.state === 'pickup_open' && trip.acknowledged ? 1 : 0;
    return <article className="workspace-panel dispatch-trip" data-state={trip.state}>
        <header><div className="dispatch-driver"><span className="dispatch-icon">{trip.driver.avatarUrl ? <img src={trip.driver.avatarUrl} alt="" /> : <UserRound size={20} aria-hidden="true" />}</span><div><h3>{trip.driver.name}</h3><p className="dispatch-muted">{t(dedicated ? 'dispatch.storeDriver' : 'dispatch.freelancer')}</p></div></div><span className="dispatch-state">{t(stateKey)}</span></header>
        {trip.state !== 'closed' && <ol className="dispatch-trip-progress" aria-label={t('dispatch.board.tripProgress')}>{['offer', 'pickup', 'delivery'].map((name, index) => <li key={name} aria-current={index === step ? 'step' : undefined} data-complete={index < step}><span aria-hidden="true">{index < step ? <Check size={12} /> : index + 1}</span>{t(`dispatch.board.tripSteps.${name}`)}</li>)}</ol>}
        <div className="dispatch-trip-facts"><span><Store size={16} aria-hidden="true" />{isRTL ? trip.branch.nameAr || trip.branch.name : trip.branch.name}</span>{!closed && <span><Package size={16} aria-hidden="true" /><bdi>{trip.orders.filter(order => !order.excluded).length} / {trip.capacity}</bdi> {t('dispatch.capacity')}</span>}</div>
        <p className="dispatch-response">{t(responseKey)}</p>
        {trip.state !== 'closed' && <p className="dispatch-deadline"><Clock3 size={15} aria-hidden="true" />{t(trip.responseDeadline ? 'dispatch.responseBy' : 'dispatch.pickupBy')} <bdi>{formatTimestamp(deadline, isRTL ? 'ar-EG' : 'en-US')}</bdi></p>}
        {showFinancials && <p className="dispatch-muted">{t(dedicated ? 'dispatch.salaryHelp' : 'dispatch.freelancerHelp')}</p>}
        {trip.orders.length > 0 && <ul className="dispatch-order-list">{trip.orders.map(order => <li key={order.orderId}><Link to={`/orders/${encodeURIComponent(order.orderId)}`}><bdi>#{order.orderNumber}</bdi></Link><span className="dispatch-muted">{[order.townName, order.placeName].filter(Boolean).join(' · ')}</span><span>{['delivered', 'returned', 'cancelled'].includes(order.status) ? t(`dashboard:status.${order.status}`) : t(order.excluded ? 'dispatch.requeued' : order.collected ? 'dispatch.collected' : order.ready ? 'dispatch.foodReady' : 'dispatch.foodPreparing')}</span></li>)}</ul>}
        {showFinancials && <p className="dispatch-cash">{t(closed ? 'dispatch.historyCash' : 'dispatch.cash')} <bdi>{Number(trip.totals.cashToCollect).toLocaleString('en-US', { numberingSystem: 'latn' })}</bdi> {t('dispatch.currency')}</p>}
        {trip.exception && <p role="status" className="dispatch-warning">{t('dispatch.problemReported')}</p>}
        {retryAllowed(trip) && <details className="dispatch-recovery"><summary>{t('dispatch.recovery')}</summary><form onSubmit={event => { event.preventDefault(); if (reason.trim().length >= 3 && !pending) onRetry(trip, reason.trim()); }}><p className="dispatch-muted">{t('dispatch.recoveryHelp')}</p><label htmlFor={`reason-${trip.id}`}>{t('dispatch.reason')}</label><input className="workspace-input" id={`reason-${trip.id}`} value={reason} onChange={event => setReason(event.target.value)} minLength={3} maxLength={500} required disabled={pending} /><button type="submit" disabled={pending || reason.trim().length < 3} className="workspace-button workspace-button-secondary">{t(pending ? 'dispatch.saving' : 'dispatch.release')}</button></form></details>}
    </article>;
}
