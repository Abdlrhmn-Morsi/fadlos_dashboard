import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Clock3, X, UserRound, ArrowRight, AlertTriangle } from 'lucide-react';
import type { DispatchOrderTimeline, DispatchDriverIdentity } from './dispatch.api';
import { durationClock, remainingSeconds, responseWindow, searchingStates } from './dispatch-timeline';
import { formatClock } from '../../../utils/time-format';

function DriverAvatar({ driver }: { driver: DispatchDriverIdentity | null }) {
    const [failed, setFailed] = useState(false);
    return <span className="dispatch-attempt-avatar" aria-hidden="true">{driver?.avatarUrl && !failed ? <img src={driver.avatarUrl} alt="" onError={() => setFailed(true)} /> : <UserRound size={20} />}</span>;
}
export default function DispatchDriverTimeline({ order, now, isRTL }: { order: DispatchOrderTimeline; now: number; isRTL: boolean }) {
    const { t } = useTranslation('orders');
    const [expanded, setExpanded] = useState(false);
    const attempts = expanded ? order.attempts : order.attempts.slice(-4);
    const locale = isRTL ? 'ar-EG' : 'en-US';
    const searching = searchingStates.includes(order.matching.state) || order.attempts.some(attempt => attempt.current);
    return <div className="dispatch-driver-history">
        <div className="dispatch-timeline-label"><h3>{t('timeline.driverResponses')}</h3><span>{t('timeline.offersSent', { count: order.attempts.length })}</span>{order.attempts.length > 4 && <button type="button" aria-expanded={expanded} className="dispatch-text-link" onClick={() => setExpanded(value => !value)}>{t(expanded ? 'timeline.showRecent' : 'timeline.showAll', { count: order.attempts.length })}</button>}</div>
        <ol role="list" tabIndex={0} className="dispatch-driver-stepper" aria-label={t('timeline.driverResponses')}>
            {attempts.map(attempt => {
                const seconds = remainingSeconds(attempt.deadline, now);
                const window = responseWindow(attempt.offeredAt, attempt.deadline);
                const pending = attempt.outcome === 'pending';
                const accepted = ['accepted', 'acknowledged'].includes(attempt.outcome);
                const Icon = accepted ? Check : ['declined', 'withdrawn'].includes(attempt.outcome) ? X : attempt.outcome === 'timed_out' ? Clock3 : null;
                return <li key={attempt.id} data-outcome={attempt.outcome} data-current={attempt.current} aria-current={attempt.current ? 'step' : undefined}>
                    <div className="dispatch-attempt-symbol"><DriverAvatar driver={attempt.driver} />{Icon && <span className="dispatch-attempt-result"><Icon size={12} aria-hidden="true" /></span>}</div>
                    <div className="dispatch-attempt-body">
                        <strong title={attempt.driver?.name || undefined}>{attempt.driver?.name || t('timeline.unknownDriver')}</strong>
                        <small>{t(attempt.driverType === 'STORE_DRIVER' ? 'dispatch.storeDriver' : 'dispatch.freelancer')}</small>
                        {attempt.kind === 'addition' && <small>{t('timeline.additionOffer')}</small>}
                        <span className="dispatch-attempt-outcome">{t(attempt.kind === 'assignment' && pending ? 'timeline.awaitingConfirmation' : attempt.kind === 'assignment' && attempt.outcome === 'withdrawn' ? 'timeline.assignmentWithdrawn' : `timeline.outcomes.${attempt.outcome}`, { defaultValue: t('timeline.outcomes.closed') })}</span>
                        {attempt.current && pending && <div className="dispatch-response-clock">
                            <span>{t(seconds === 0 ? 'timeline.checkingResponse' : 'timeline.responseRemaining')}</span>
                            <bdi role="timer" aria-label={t('timeline.responseRemaining')}>{durationClock(seconds)}</bdi>
                            {window && seconds !== null ? <progress max={window} value={Math.min(window, seconds)} aria-label={t('timeline.responseRemaining')} /> : null}
                        </div>}
                        {window !== null && <small>{t('timeline.responseWindow')} <bdi>{durationClock(window)}</bdi></small>}
                        <small>{t('timeline.offeredAt')} <bdi>{formatClock(attempt.offeredAt, locale)}</bdi></small>
                        {attempt.respondedAt && <small>{t('timeline.recordedAt')} <bdi>{formatClock(attempt.respondedAt, locale)}</bdi></small>}
                        {order.matching.searchStartedAt && Date.parse(attempt.offeredAt) < Date.parse(order.matching.searchStartedAt) && <small className="dispatch-earlier-round">{t('timeline.previousSearch')}</small>}
                        {attempt.problem && <span className="dispatch-attempt-problem"><AlertTriangle size={12} aria-hidden="true" />{t('timeline.driverProblem')}<span>{attempt.problem}</span></span>}
                        {attempt.released && <small>{t('timeline.assignmentEnded')}</small>}
                    </div>
                </li>;
            })}
            {searching && <li className="dispatch-next-candidate">
                <div className="dispatch-attempt-symbol"><DriverAvatar driver={order.nextCandidate} /><ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" /></div>
                <div className="dispatch-attempt-body"><small>{t('timeline.nextCandidate')}</small><strong>{order.nextCandidate?.name || t('timeline.recheckingDrivers')}</strong><small>{t('timeline.candidateHint')}</small></div>
            </li>}
        </ol>
        {!order.attempts.length && !searching && <p className="dispatch-muted">{t('timeline.noOffers')}</p>}
    </div>;
}
