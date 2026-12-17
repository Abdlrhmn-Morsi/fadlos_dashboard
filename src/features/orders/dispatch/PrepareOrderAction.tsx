import { FormEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { dispatchApi, type PreparationEstimate } from './dispatch.api';
import PreparationTimePicker from '../../../components/common/PreparationTimePicker';
import { formatClock } from '../../../utils/time-format';
import { useLanguage } from '../../../contexts/LanguageContext';

export default function PrepareOrderAction({ orderId, status, onPrepared }: { orderId: string; status: string; onPrepared: () => void }) {
    const { t } = useTranslation('orders');
    const { isRTL } = useLanguage();
    const [suggestion, setSuggestion] = useState<PreparationEstimate | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reload, setReload] = useState(0);
    const [now, setNow] = useState(Date.now());
    const edited = useRef(false);
    const [minutes, setMinutes] = useState('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const busy = useRef(false);
    const [adjusted, setAdjusted] = useState(false);
    useEffect(() => {
        if (!['pending', 'confirmed', 'preparing'].includes(status.toLowerCase())) return;
        let active = true; edited.current = false; setMinutes(''); setLoading(true); setLoadError(false); setSuggestion(null); setAdjusted(false);
        void dispatchApi.preparationEstimate(orderId).then(result => {
            if (!active) return;
            setSuggestion(result);
            if (!edited.current && Number.isInteger(result.suggestedMinutes) && Number(result.suggestedMinutes) >= 1 && Number(result.suggestedMinutes) <= 240) setMinutes(String(result.suggestedMinutes));
        }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [orderId, status, reload]);
    useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
    const choose = (value: string) => { edited.current = true; setAdjusted(true); setMinutes(value); setNow(Date.now()); };
    const valid = minutes !== '' && Number.isInteger(Number(minutes)) && Number(minutes) >= 1 && Number(minutes) <= 240;
    if (!['pending', 'confirmed', 'preparing'].includes(status.toLowerCase())) return null;
    const savedReadyAt = status === 'preparing' && !adjusted ? suggestion?.currentReadyAt : null;
    const unchangedDeadline = !!savedReadyAt;
    const readyAt = savedReadyAt ?? now + Number(minutes) * 60000;
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const value = Number(minutes);
        if (busy.current || unchangedDeadline || !minutes.trim() || !Number.isInteger(value) || value < 1 || value > 240) return;
        busy.current = true; setPending(true); setError('');
        try { await dispatchApi.prepare(orderId, value); onPrepared(); }
        catch { setError(t('dispatch.prepareError')); }
        finally { busy.current = false; setPending(false); }
    };
    return <form className="dispatch-prepare" onSubmit={submit} onClick={event => event.stopPropagation()}>
        {loading && <p role="status">{t('preparation.loading')}</p>}
        {loadError && <p role="status">{t('preparation.loadError')} <button type="button" className="workspace-button" onClick={() => setReload(value => value + 1)}>{t('preparation.retry')}</button></p>}
        {!loading && !loadError && suggestion?.source !== 'remaining' && <p>{t(suggestion?.suggestedMinutes ? 'preparation.suggested' : 'preparation.unconfigured')}</p>}
        {suggestion?.currentReadyAt && <p>{t('preparation.currentReady')} <bdi>{formatClock(suggestion.currentReadyAt, isRTL ? 'ar-EG' : 'en-US')}</bdi></p>}
        <PreparationTimePicker id={`prep-${orderId}`} value={minutes} onChange={choose} required disabled={pending} />
        <div className="dispatch-prepare-controls">
            <button type="button" className="workspace-button workspace-button-secondary" disabled={pending || !valid || Number(minutes) <= 1} onClick={() => choose(String(Math.max(1, Number(minutes) - 5)))}>{t('preparation.lessFive')}</button>
            <button type="button" className="workspace-button workspace-button-secondary" disabled={pending || !valid || Number(minutes) >= 240} onClick={() => choose(String(Math.min(240, Number(minutes) + 5)))}>{t('preparation.moreFive')}</button>
            <button type="submit" className="workspace-button workspace-button-primary" disabled={pending || !valid || unchangedDeadline}>{pending ? t('dispatch.saving') : t(status === 'preparing' ? 'dispatch.updatePrep' : 'dispatch.startPrep')}</button>
        </div>
        {valid && <p>{t('preparation.readyAround')} <bdi>{formatClock(readyAt, isRTL ? 'ar-EG' : 'en-US')}</bdi></p>}
        <p className="dispatch-muted">{t('preparation.help')}</p>
        {error && <p role="alert">{error}</p>}
    </form>;
}
