import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { dispatchApi, type OrderDispatchStatus } from './dispatch.api';

export default function DispatchSearchActions({ data, canAssign, pending = false, onChanged }: {
    data: OrderDispatchStatus; canAssign: boolean; pending?: boolean;
    onChanged: (next?: OrderDispatchStatus) => void;
}) {
    const { t } = useTranslation('orders');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const busy = useRef(false);
    const generation = useRef(0);
    const choice = useRef<HTMLAnchorElement>(null);
    useEffect(() => { ++generation.current; setError(''); setSaving(false); busy.current = false; return () => { ++generation.current; }; }, [data.orderId]);
    const search = async () => {
        if (!canAssign || !data.canSearchAgain || pending || busy.current) return;
        const request = generation.current;
        busy.current = true; setSaving(true); setError('');
        try {
            const next = await dispatchApi.searchAgain(data.orderId, data.searchStartedAt);
            if (request === generation.current) {
                onChanged(next);
                if (next.canChooseDriver) choice.current?.focus();
            }
        } catch {
            if (request === generation.current) { setError(t('matching.searchError')); onChanged(); }
        } finally {
            if (request === generation.current) { busy.current = false; setSaving(false); }
        }
    };
    if (!canAssign || (!data.canSearchAgain && !data.canChooseDriver)) return null;
    return <div className="dispatch-recovery-actions">
        <div className="dispatch-actions" aria-label={t('matching.actions')} role="group">
            {data.canSearchAgain && <button type="button" className="workspace-button workspace-button-primary" disabled={pending || saving} onClick={() => void search()}><RefreshCw size={16} aria-hidden="true" />{t(saving ? 'matching.startingSearch' : 'matching.searchAgain')}</button>}
            {data.canChooseDriver && <Link ref={choice} className="workspace-button workspace-button-secondary" to={`/orders/batch-assign?orderId=${encodeURIComponent(data.orderId)}`}><Truck size={16} aria-hidden="true" />{t('matching.chooseDriver')}</Link>}
        </div>
        {error && <p role="alert">{error}</p>}
    </div>;
}
