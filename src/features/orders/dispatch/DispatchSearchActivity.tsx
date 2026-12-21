import { useTranslation } from 'react-i18next';
import { Clock3, UsersRound } from 'lucide-react';
import type { DispatchOrderTimeline } from './dispatch.api';
import { durationClock, remainingSeconds, searchingStates } from './dispatch-timeline';

/** Explain server state; local clocks never infer a driver response or a finished round. */
export default function DispatchSearchActivity({ order, now }: { order: DispatchOrderTimeline; now: number }) {
    const { t } = useTranslation('orders');
    const matching = order.matching;
    const responsePending = order.attempts.some(attempt => attempt.current && attempt.outcome === 'pending');
    const checkingResponse = matching.reason === 'response_expired' && responsePending;
    if (!searchingStates.includes(matching.state) && !checkingResponse) return null;
    if (!matching.searchStartedAt) return null; // Queued help already appears above the timeline.
    const activity = order.searchActivity;
    const expired = remainingSeconds(matching.searchDeadline, now) === 0;
    const kind = expired ? 'confirming_end' : checkingResponse ? 'checking_response'
        : responsePending ? 'awaiting_response' : activity?.kind
            || (matching.state === 'retrying' ? 'waiting_availability' : 'checking');
    const nextCheck = remainingSeconds(activity?.nextCheckAt || matching.retryAt, now);
    const nextEligible = remainingSeconds(activity?.nextEligibleAt, now);
    const waiting = ['waiting_availability', 'waiting_new_driver', 'cooldown'].includes(kind);
    return <div className="dispatch-search-activity" data-activity={kind}>
        <UsersRound size={17} aria-hidden="true" />
        <div className="dispatch-search-explanation" role="status" aria-atomic="true">
            <strong>{t(`timeline.activity.${kind}.title`)}</strong>
            <p>{t(`timeline.activity.${kind}.body`)}</p>
        </div>
        {waiting && <div className="dispatch-search-checks">
            {kind === 'cooldown' && nextEligible !== null && nextEligible > 0 && <span>{t('timeline.activity.retryEligible')} <bdi>{durationClock(nextEligible)}</bdi></span>}
            <span><Clock3 size={13} aria-hidden="true" />{nextCheck !== null && nextCheck > 0 ? <>{t('timeline.activity.nextCheck')} <bdi>{durationClock(nextCheck)}</bdi></> : t('timeline.activity.waitingUpdate')}</span>
        </div>}
    </div>;
}
