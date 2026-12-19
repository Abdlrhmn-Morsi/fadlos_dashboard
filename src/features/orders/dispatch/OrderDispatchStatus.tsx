import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Clock3, Radio, Truck } from 'lucide-react';
import { dispatchApi, type OrderDispatchStatus as Status } from './dispatch.api';
import { useLanguage } from '../../../contexts/LanguageContext';
import { formatClock } from '../../../utils/time-format';
import DispatchSearchActions from './DispatchSearchActions';

export default function OrderDispatchStatus({ orderId, orderStatus, knownTripId, knownDeliveryId, canAssign, onOrderChange }: {
    orderId: string; orderStatus: string; knownTripId?: string | null; knownDeliveryId?: string | null;
    canAssign: boolean; onOrderChange: () => void;
}) {
    const { t } = useTranslation('orders');
    const { isRTL } = useLanguage();
    const [data, setData] = useState<Status | null>(null);
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);
    const current = useRef({ orderStatus, knownTripId, knownDeliveryId, onOrderChange });
    current.current = { orderStatus, knownTripId, knownDeliveryId, onOrderChange };
    useEffect(() => {
        let active = true;
        let inFlight = false;
        let lastChange = '';
        const controller = new AbortController();
        setData(null); setError(false);
        const load = async () => {
            if (inFlight || !active) return;
            inFlight = true;
            try {
                const next = await dispatchApi.orderStatus(orderId, controller.signal);
                if (!active) return;
                setData(next); setError(false);
                const known = current.current;
                const signature = [next.orderStatus, next.tripId, next.deliveryId].join('|');
                if (signature !== lastChange && (next.orderStatus !== known.orderStatus || next.tripId !== (known.knownTripId ?? null) || next.deliveryId !== (known.knownDeliveryId ?? null))) {
                    lastChange = signature; known.onOrderChange();
                }
            } catch { if (active) setError(true); }
            finally { inFlight = false; }
        };
        void load();
        const refresh = () => { if (document.visibilityState === 'visible') void load(); };
        const timer = window.setInterval(refresh, 10000);
        window.addEventListener('focus', refresh);
        window.addEventListener('online', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            active = false; controller.abort(); window.clearInterval(timer);
            window.removeEventListener('focus', refresh); window.removeEventListener('online', refresh);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, [orderId, retry]);
    if (error) return <div className="order-dispatch-status" role="status"><strong>{t('matching.unavailable')}</strong><p>{t('matching.unavailableHelp')}</p><button type="button" className="workspace-button workspace-button-secondary" onClick={() => setRetry(value => value + 1)}>{t('dispatch.refresh')}</button></div>;
    if (!data) return <p role="status" className="dispatch-muted">{t('matching.loading')}</p>;
    const searching = data.state === 'searching' || data.state === 'retrying';
    const waiting = data.state === 'awaiting_response' || data.state === 'awaiting_ack';
    const Icon = searching ? Radio : waiting ? Clock3 : data.state === 'needs_attention' ? AlertTriangle : Truck;
    return <section className="order-dispatch-status" data-state={data.state} aria-labelledby={`dispatch-status-${orderId}`}>
        <div className="order-dispatch-status-heading">
            <span className="dispatch-search-visual" data-searching={searching} aria-hidden="true"><span /><span /><Icon size={22} /></span>
            <div role="status"><h3 id={`dispatch-status-${orderId}`}>{t(data.canSearchAgain ? 'matching.noDriverAccepted' : `matching.states.${data.state}`)}</h3><p>{t(data.state === 'needs_attention' ? `matching.reasons.${data.reason}` : `matching.help.${data.state}`, { defaultValue: t('matching.reviewHelp') })}</p></div>
        </div>
        {waiting && data.responseDeadline && <p className="dispatch-muted">{t('dispatch.responseBy')} <bdi>{formatClock(data.responseDeadline, isRTL ? 'ar-EG' : 'en-US')}</bdi></p>}
        {data.state === 'retrying' && data.retryAt && new Date(data.retryAt).getTime() > Date.now() && <p className="dispatch-muted">{t('matching.nextCheck')} <bdi>{formatClock(data.retryAt, isRTL ? 'ar-EG' : 'en-US')}</bdi></p>}
        {searching && data.searchDeadline && <p className="dispatch-muted">{t('matching.searchEnds')} <bdi>{formatClock(data.searchDeadline, isRTL ? 'ar-EG' : 'en-US')}</bdi></p>}
        <div className="dispatch-actions">
            <DispatchSearchActions data={data} canAssign={canAssign} onChanged={next => { if (next) { setData(next); current.current.onOrderChange(); } else setRetry(value => value + 1); }} />
            {canAssign && <Link className="dispatch-text-link" to="/orders/dispatch">{t(data.state === 'off' || data.state === 'unconfigured' ? 'matching.configure' : 'dispatch.openWorkspace')}</Link>}
        </div>
    </section>;
}
