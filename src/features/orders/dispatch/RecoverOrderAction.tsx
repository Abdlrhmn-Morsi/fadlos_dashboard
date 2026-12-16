import { FormEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function RecoverOrderAction({
    orderId,
    exceptionId,
    pending,
    onRecover,
}: {
    orderId: string;
    exceptionId: string;
    pending: boolean;
    onRecover: (orderId: string, minutes: number, reason: string) => Promise<void>;
}) {
    const { t } = useTranslation('orders');
    const [open, setOpen] = useState(false);
    const [minutes, setMinutes] = useState('');
    const [reason, setReason] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const busy = useRef(false);
    const disabled = pending || saving;
    const formId = `recover-${exceptionId}`;
    const trimmedReason = reason.trim();
    const valid = minutes.trim() !== '' && Number.isInteger(Number(minutes)) && Number(minutes) >= 1 && Number(minutes) <= 240 && trimmedReason.length >= 3 && trimmedReason.length <= 500;
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!valid || disabled || busy.current) return;
        busy.current = true; setSaving(true); setError('');
        try { await onRecover(orderId, Number(minutes), trimmedReason); }
        catch { setError(t('dispatch.recoverError')); }
        finally { busy.current = false; setSaving(false); }
    };
    return <div className="dispatch-order-recovery">
        <button className="workspace-button workspace-button-secondary" type="button" aria-expanded={open} aria-controls={formId} disabled={disabled} onClick={() => setOpen(value => !value)}>{t('dispatch.prepareAgain')}</button>
        {open && <form id={formId} onSubmit={submit} aria-label={t('dispatch.prepareAgain')}>
            <p className="dispatch-muted" id={`${formId}-help`}>{t('dispatch.recoverHelp')}</p>
            <div><label htmlFor={`${formId}-minutes`}>{t('dispatch.prepMinutes')}</label><input id={`${formId}-minutes`} type="number" inputMode="numeric" dir="ltr" className="workspace-input" min="1" max="240" step="1" required value={minutes} disabled={disabled} onChange={event => setMinutes(event.target.value)} aria-describedby={`${formId}-help`} /></div>
            <div><label htmlFor={`${formId}-reason`}>{t('dispatch.reason')}</label><textarea id={`${formId}-reason`} className="workspace-input" required minLength={3} maxLength={500} rows={3} value={reason} disabled={disabled} onChange={event => setReason(event.target.value)} aria-describedby={`${formId}-help`} /></div>
            {error && <p role="alert">{error}</p>}
            <button className="workspace-button workspace-button-primary" type="submit" disabled={disabled || !valid}>{t(disabled ? 'dispatch.saving' : 'dispatch.confirmReprepare')}</button>
        </form>}
    </div>;
}
