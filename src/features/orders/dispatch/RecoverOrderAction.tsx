import PreparationTimePicker from '../../../components/common/PreparationTimePicker';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Mode = 'update' | 'fresh';
export default function RecoverOrderAction({
    orderId, exceptionId, pending, onRecover,
    canUpdatePreparation = false, canPrepareFreshFood = true, onUpdatePreparation,
}: {
    orderId: string; exceptionId: string; pending: boolean;
    onRecover: (orderId: string, minutes: number, reason: string) => Promise<void>;
    canUpdatePreparation?: boolean; canPrepareFreshFood?: boolean;
    onUpdatePreparation?: (orderId: string, minutes: number) => Promise<void>;
}) {
    const { t } = useTranslation('orders');
    const [mode, setMode] = useState<Mode | null>(null);
    const [minutes, setMinutes] = useState('');
    const [reason, setReason] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const busy = useRef(false);
    const generation = useRef(0);
    const opener = useRef<HTMLButtonElement | null>(null);
    useEffect(() => {
        ++generation.current; setMode(null); setMinutes(''); setReason(''); setError(''); setSaving(false); busy.current = false;
        return () => { ++generation.current; };
    }, [orderId]);
    useEffect(() => { if (mode === null && !pending && !saving) opener.current?.focus(); }, [mode, pending, saving]);
    const disabled = pending || saving;
    const formId = `recover-${exceptionId}`;
    const trimmedReason = reason.trim();
    const valid = minutes.trim() !== '' && Number.isInteger(Number(minutes)) && Number(minutes) >= 1 && Number(minutes) <= 240 && (mode === 'update' || trimmedReason.length >= 3 && trimmedReason.length <= 500);
    const title = mode === 'update' ? 'dispatch.updatePreparation' : 'dispatch.prepareAgain';
    const close = () => { setMode(null); setError(''); };
    const choose = (next: Mode, button: HTMLButtonElement) => {
        opener.current = button;
        setMode(mode === next ? null : next); setMinutes(''); setReason(''); setError('');
    };
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!valid || disabled || busy.current || !mode) return;
        if (mode === 'update' ? !canUpdatePreparation || !onUpdatePreparation : !canPrepareFreshFood) return;
        const request = generation.current;
        busy.current = true; setSaving(true); setError('');
        try {
            if (mode === 'update') await onUpdatePreparation!(orderId, Number(minutes));
            else await onRecover(orderId, Number(minutes), trimmedReason);
            if (request === generation.current) close();
        } catch {
            if (request === generation.current) setError(t(mode === 'update' ? 'dispatch.prepareError' : 'dispatch.recoverError'));
        } finally {
            if (request === generation.current) { busy.current = false; setSaving(false); }
        }
    };
    if (!canPrepareFreshFood && (!canUpdatePreparation || !onUpdatePreparation)) return null;
    return <div className="dispatch-order-recovery">
        <div className="dispatch-preparation-buttons" role="group" aria-label={t('dispatch.preparationActions')}>
            {canUpdatePreparation && onUpdatePreparation && <button className="workspace-button workspace-button-secondary" type="button" aria-expanded={mode === 'update'} aria-controls={formId} disabled={disabled} onClick={event => choose('update', event.currentTarget)}>{t('dispatch.updatePreparation')}</button>}
            {canPrepareFreshFood && <button className="workspace-button workspace-button-secondary" type="button" aria-expanded={mode === 'fresh'} aria-controls={formId} disabled={disabled} onClick={event => choose('fresh', event.currentTarget)}>{t('dispatch.prepareAgain')}</button>}
        </div>
        {mode && <form id={formId} onSubmit={submit} aria-label={t(title)}>
            <p className="dispatch-muted" id={`${formId}-help`}>{t(mode === 'update' ? 'dispatch.updatePreparationHelp' : 'dispatch.recoverHelp')}</p>
            <PreparationTimePicker id={`${formId}-minutes`} value={minutes} onChange={setMinutes} required disabled={disabled} />
            {mode === 'fresh' && <div><label htmlFor={`${formId}-reason`}>{t('dispatch.reason')}</label><textarea id={`${formId}-reason`} className="workspace-input" required minLength={3} maxLength={500} rows={2} value={reason} disabled={disabled} onChange={event => setReason(event.target.value)} aria-describedby={`${formId}-help`} /></div>}
            {error && <p role="alert">{error}</p>}
            <div className="dispatch-preparation-buttons">
                <button className="workspace-button workspace-button-primary" type="submit" disabled={disabled || !valid}>{t(disabled ? 'dispatch.saving' : mode === 'update' ? 'dispatch.savePreparation' : 'dispatch.confirmReprepare')}</button>
                <button className="workspace-button workspace-button-secondary" type="button" disabled={disabled} onClick={close}>{t('dispatch.cancelPreparationEdit')}</button>
            </div>
        </form>}
    </div>;
}
