import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Clock3, X, UserRound, ArrowRight, AlertTriangle, ChevronDown, ListFilter } from 'lucide-react';
import type { DispatchOrderTimeline, DispatchDriverIdentity } from './dispatch.api';
import { durationClock, remainingSeconds, responseWindow, searchingStates } from './dispatch-timeline';
import { formatClock } from '../../../utils/time-format';

function DriverAvatar({ driver }: { driver: DispatchDriverIdentity | null }) {
    const [failed, setFailed] = useState(false);
    const initials = driver?.name?.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
    return <span className="dispatch-attempt-avatar" aria-hidden="true">{driver?.avatarUrl && !failed ? <img src={driver.avatarUrl} alt="" onError={() => setFailed(true)} /> : initials ? <span>{initials}</span> : <UserRound size={16} />}</span>;
}
export function DriverIdentity({ driver, subtitle, result, canViewDetails, fallbackName }: { driver: DispatchDriverIdentity | null; subtitle: string; result?: ReactNode; canViewDetails: boolean; fallbackName?: string }) {
    const { t } = useTranslation('orders');
    const name = driver?.name || fallbackName || t('timeline.unknownDriver');
    const identity = <><span className="dispatch-attempt-symbol"><DriverAvatar driver={driver} />{result}</span><div><strong title={driver?.name || undefined}>{name}</strong><small>{subtitle}</small></div></>;
    return driver?.id && canViewDetails ? <Link className="dispatch-attempt-identity dispatch-identity-link" to={`/delivery-drivers/${encodeURIComponent(driver.id)}`} state={{ from: '/orders/dispatch' }} aria-label={t('timeline.viewDriverDetails', { name })}>{identity}</Link> : <div className="dispatch-attempt-identity">{identity}</div>;
}
export default function DispatchDriverTimeline({ order, now, isRTL, canViewDriverDetails = false }: { order: DispatchOrderTimeline; now: number; isRTL: boolean; canViewDriverDetails?: boolean }) {
    const { t } = useTranslation('orders');
    const rail = useRef<HTMLOListElement>(null);
    const activeId = order.attempts.find(attempt => attempt.current)?.id || order.attempts.at(-1)?.id;
    useEffect(() => {
        const element = rail.current;
        if (!element) return;
        const alignCurrent = () => {
            const current = element.querySelector<HTMLElement>('[aria-current="step"]') || element.querySelector<HTMLElement>('li[data-outcome]:last-of-type');
            if (!current || element.scrollWidth <= element.clientWidth) return;
            const bounds = element.getBoundingClientRect();
            const target = current.getBoundingClientRect();
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            element.scrollTo({ left: element.scrollLeft + (isRTL ? target.right - bounds.right : target.left - bounds.left), behavior: reduce ? 'auto' : 'smooth' });
        };
        alignCurrent();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(alignCurrent);
        observer?.observe(element);
        return () => observer?.disconnect();
    }, [activeId, isRTL]);
    const [expanded, setExpanded] = useState(false);
    const [details, setDetails] = useState(false);
    const attempts = expanded ? order.attempts : order.attempts.slice(-4);
    const locale = isRTL ? 'ar-EG' : 'en-US';
    const searching = searchingStates.includes(order.matching.state) || order.attempts.some(attempt => attempt.current);
    const showNextCandidate = searching && !!order.nextCandidate && remainingSeconds(order.matching.searchDeadline, now) !== 0;
    const detailsId = `dispatch-response-details-${order.orderId}`;
    return <div className="dispatch-driver-history">
        <div className="dispatch-timeline-label">
            <h3><ListFilter size={14} aria-hidden="true" />{t('timeline.driverResponses')}</h3>
            <span className="dispatch-attempt-count">{order.attempts.length}</span>
            <div className="dispatch-history-tools">
                {order.attempts.length > 4 && <button type="button" aria-expanded={expanded} className="dispatch-text-link" onClick={() => setExpanded(value => !value)}>{t(expanded ? 'timeline.showRecent' : 'timeline.showAll', { count: order.attempts.length })}</button>}
                {!!order.attempts.length && <button type="button" aria-expanded={details} aria-controls={detailsId} className="dispatch-details-toggle" onClick={() => setDetails(value => !value)}>{t('timeline.details')}<ChevronDown size={14} aria-hidden="true" /></button>}
            </div>
        </div>
        <ol ref={rail} role="list" tabIndex={0} className="dispatch-driver-stepper" aria-label={t('timeline.driverResponses')}>
            {attempts.map((attempt, index) => {
                const seconds = remainingSeconds(attempt.deadline, now);
                const window = responseWindow(attempt.offeredAt, attempt.deadline);
                const pending = attempt.outcome === 'pending';
                const progress = pending ? window && seconds !== null ? Math.max(0, Math.min(1, 1 - seconds / window)) : 0 : 1;
                const accepted = ['accepted', 'acknowledged'].includes(attempt.outcome);
                const Icon = accepted ? Check : ['declined', 'withdrawn'].includes(attempt.outcome) ? X : Clock3;
                const outcome = attempt.kind === 'assignment' && pending ? 'timeline.awaitingConfirmation' : attempt.kind === 'assignment' && attempt.outcome === 'withdrawn' ? 'timeline.assignmentWithdrawn' : `timeline.outcomes.${attempt.outcome}`;
                return <li key={attempt.id} data-outcome={attempt.outcome} data-current={attempt.current} aria-current={attempt.current ? 'step' : undefined}>
                    {(index < attempts.length - 1 || showNextCandidate) && <span className="dispatch-driver-connector" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></span>}
                    <DriverIdentity driver={attempt.driver} canViewDetails={canViewDriverDetails} subtitle={t(attempt.driverType === 'STORE_DRIVER' ? 'dispatch.storeDriver' : 'dispatch.freelancer')} result={<span className="dispatch-attempt-result" key={attempt.outcome}><Icon size={10} aria-hidden="true" /></span>} />
                    <span className="dispatch-attempt-outcome" key={`outcome-${attempt.outcome}`}><Icon size={12} aria-hidden="true" />{t(outcome, { defaultValue: t('timeline.outcomes.closed') })}</span>
                    {attempt.current && pending ? <div className="dispatch-response-clock">
                        <span className="sr-only">{t(seconds === 0 ? 'timeline.checkingResponse' : 'timeline.responseRemaining')}</span>
                        <div><Clock3 size={12} aria-hidden="true" /><bdi role="timer" aria-label={t('timeline.responseRemaining')}>{durationClock(seconds)}</bdi>{window !== null && <small title={t('timeline.responseWindow')}>/ <bdi>{durationClock(window)}</bdi><span className="sr-only"> {t('timeline.responseWindow')}</span></small>}</div>
                        {window && seconds !== null ? <span className="dispatch-inline-progress" role="progressbar" aria-label={t('timeline.responseRemaining')} aria-valuemin={0} aria-valuemax={window} aria-valuenow={Math.min(window, seconds)}><span style={{ transform: `scaleX(${Math.min(1, seconds / window)})` }} /></span> : null}
                        {seconds === 0 && <small>{t('timeline.checkingResponse')}</small>}
                    </div> : <small className="dispatch-attempt-time">{formatClock(attempt.respondedAt || attempt.offeredAt, locale)}{order.matching.searchStartedAt && Date.parse(attempt.offeredAt) < Date.parse(order.matching.searchStartedAt) && <span> · {t('timeline.previousSearch')}</span>}</small>}
                    {attempt.problem && <span className="dispatch-attempt-problem"><AlertTriangle size={12} aria-hidden="true" />{t('timeline.driverProblem')}: {attempt.problem}</span>}
                    {attempt.released && <small className="dispatch-attempt-note">{t('timeline.assignmentEnded')}</small>}
                </li>;
            })}
            {showNextCandidate && <li className="dispatch-next-candidate">
                <DriverIdentity driver={order.nextCandidate} fallbackName={t('timeline.recheckingDrivers')} canViewDetails={canViewDriverDetails} subtitle={t('timeline.nextCandidate')} />
                <span className="dispatch-attempt-outcome"><ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" />{t('timeline.notSent')}</span>
                <small className="dispatch-attempt-time">{t('timeline.candidateShortHint')}</small>
            </li>}
        </ol>
        <div id={detailsId} className="dispatch-attempt-details" data-open={details} aria-hidden={!details}>
            <div><div className="dispatch-attempt-details-table" dir={isRTL ? 'rtl' : 'ltr'} role="table" aria-label={t('timeline.details')}>
                <div role="row" className="dispatch-detail-head"><span role="columnheader">{t('driver')}</span><span role="columnheader">{t('timeline.offeredAt')}</span><span role="columnheader">{t('timeline.responseWindow')}</span><span role="columnheader">{t('timeline.recordedAt')}</span></div>
                {attempts.map(attempt => <div key={attempt.id} role="row"><strong role="cell">{attempt.driver?.name || t('timeline.unknownDriver')}{attempt.kind === 'addition' && <small>{t('timeline.additionOffer')}</small>}</strong><span role="cell"><bdi dir="ltr">{formatClock(attempt.offeredAt, locale)}</bdi></span><span role="cell"><bdi dir="ltr">{durationClock(responseWindow(attempt.offeredAt, attempt.deadline))}</bdi></span><span role="cell"><bdi dir="ltr">{attempt.respondedAt ? formatClock(attempt.respondedAt, locale) : '—'}</bdi></span></div>)}
            </div></div>
        </div>
        {!order.attempts.length && !searching && <p className="dispatch-muted">{t('timeline.noOffers')}</p>}
    </div>;
}
