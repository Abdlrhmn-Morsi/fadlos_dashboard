import { FormEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { dispatchApi } from './dispatch.api';

export default function PrepareOrderAction({ orderId, status, onPrepared }: { orderId: string; status: string; onPrepared: () => void }) {
    const { t } = useTranslation('orders');
    const [minutes, setMinutes] = useState('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const busy = useRef(false);
    if (!['pending', 'confirmed', 'preparing'].includes(status.toLowerCase())) return null;
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const value = Number(minutes);
        if (busy.current || !minutes.trim() || !Number.isInteger(value) || value < 1 || value > 240) return;
        busy.current = true; setPending(true); setError('');
        try { await dispatchApi.prepare(orderId, value); onPrepared(); }
        catch { setError(t('dispatch.prepareError')); }
        finally { busy.current = false; setPending(false); }
    };
    return <form className="dispatch-prepare" onSubmit={submit} onClick={event => event.stopPropagation()}>
        <label htmlFor={`prep-${orderId}`}>{t('dispatch.prepMinutes')}</label>
        <div className="dispatch-prepare-controls"><input id={`prep-${orderId}`} type="number" inputMode="numeric" dir="ltr" className="workspace-input" value={minutes} onChange={event => setMinutes(event.target.value)} min="1" max="240" step="1" required disabled={pending} />
            <button type="submit" className="workspace-button workspace-button-primary" disabled={pending}>{pending ? t('dispatch.saving') : t(status === 'preparing' ? 'dispatch.updatePrep' : 'dispatch.startPrep')}</button></div>
        <p className="dispatch-muted">{t('dispatch.prepHelp')}</p>
        {error && <p role="alert">{error}</p>}
    </form>;
}
