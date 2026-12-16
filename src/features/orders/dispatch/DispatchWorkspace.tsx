import { formatTimestamp } from '../../../utils/time-format';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Radio, ArrowRight, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { UserRole } from '../../../types/user-role';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import { dispatchApi, DispatchPage, DispatchSettings, DispatchTrip } from './dispatch.api';
import DispatchSettingsPanel from './DispatchSettingsPanel';
import DispatchTripCard from './DispatchTripCard';
import RecoverOrderAction from './RecoverOrderAction';
import { Permissions } from '../../../types/permissions';
import './dispatch.css';

export default function DispatchWorkspace() {
    const { t } = useTranslation('orders');
    const { user, hasPermission } = useAuth();
    const canRecover = user?.role === UserRole.STORE_OWNER || (hasPermission(Permissions.ORDERS_UPDATE) && hasPermission(Permissions.ORDERS_ASSIGN_DRIVER));
    const { isRTL } = useLanguage();
    const [result, setResult] = useState<DispatchPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [pending, setPending] = useState(false);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('active');
    const busy = useRef(false);
    const generation = useRef(0);
    const mounted = useRef(true);
    const load = useCallback(async (quiet = false) => {
        const request = ++generation.current;
        if (!quiet) setLoading(true);
        try {
            const response = await dispatchApi.trips(page, status);
            if (mounted.current && request === generation.current) { setResult(response); setError(''); }
        } catch {
            if (mounted.current && request === generation.current) setError(t('dispatch.loadError'));
        } finally { if (mounted.current && request === generation.current) setLoading(false); }
    }, [page, status, t]);
    useEffect(() => {
        mounted.current = true;
        void load();
        const refresh = () => { if (document.visibilityState === 'visible' && !busy.current) void load(true); };
        const timer = window.setInterval(refresh, 30000);
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => { mounted.current = false; ++generation.current; window.clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
    }, [load]);
    const mutate = async (action: () => Promise<unknown>) => {
        if (busy.current) return;
        busy.current = true; setPending(true); setError(''); setNotice('');
        try { await action(); if (mounted.current) setNotice(t('dispatch.updated')); await load(true); }
        catch (failure: unknown) {
            const code = (failure as { response?: { status?: number } }).response?.status;
            if (mounted.current) setError(t(code === 409 ? 'dispatch.conflict' : 'dispatch.actionError'));
            if (code === 409) { await load(true); if (mounted.current) setError(t('dispatch.conflict')); }
        } finally { busy.current = false; if (mounted.current) setPending(false); }
    };
    const save = async (settings: Partial<DispatchSettings>) => {
        await mutate(async () => { await dispatchApi.saveSettings(settings); });
    };
    const retry = (trip: DispatchTrip, reason: string) => void mutate(() => dispatchApi.retry(trip.id, trip.version, reason));
    const reprepare = (orderId: string, minutes: number, reason: string) => mutate(() => dispatchApi.reprepare(orderId, minutes, reason));
    const data = result?.data;
    return <main className="workspace-page dispatch-page" dir={isRTL ? 'rtl' : 'ltr'}>
        <header className="dispatch-heading"><div><p className="dispatch-eyebrow"><Radio size={16} aria-hidden="true" />{t('dispatch.noTracking')}</p><h1 className="workspace-page-title">{t('dispatch.title')}</h1><p className="dispatch-muted">{t('dispatch.intro')}</p></div><div className="dispatch-actions"><Link className="workspace-button workspace-button-secondary" to="/orders/batch-assign">{t('dispatch.manual')}<ArrowRight size={16} aria-hidden="true" /></Link><button type="button" className="workspace-button workspace-button-secondary" disabled={pending || loading} onClick={() => void load()}><RefreshCw size={16} aria-hidden="true" />{t('dispatch.refresh')}</button></div></header>
        {error && <div className="workspace-panel dispatch-warning" role="alert"><p>{error}</p><button type="button" className="workspace-button workspace-button-secondary" disabled={pending} onClick={() => void load()}>{t('dispatch.refresh')}</button></div>}
        {notice && <p role="status">{notice}</p>}
        {loading ? <LoadingSkeleton /> : data && <>
            <section className="dispatch-metrics" aria-label={t('dispatch.summary')}>{(['activeTrips', 'pendingOffers', 'exceptions'] as const).map(key => <div className="workspace-panel" key={key}><span className="dispatch-muted">{t(`dispatch.metrics.${key}`)}</span><strong><bdi>{data.metrics[key]}</bdi></strong></div>)}</section>
            <section className="workspace-panel dispatch-policy"><div><span className="dispatch-state">{t(data.settings.enabled ? 'dispatch.enabled' : 'dispatch.disabled')}</span><p>{t(data.settings.enabled ? 'dispatch.matchHelp' : 'dispatch.offHelp')}</p></div><button type="button" className="workspace-button workspace-button-primary" disabled={pending || !data.settings.enabled || !data.settings.configured} onClick={() => void mutate(() => dispatchApi.match())}>{t('dispatch.matchNow')}</button></section>
            {user?.role === UserRole.STORE_OWNER && <DispatchSettingsPanel key={JSON.stringify(data.settings)} value={data.settings} saving={pending} onSave={save} />}
            <section className="workspace-panel dispatch-explanation"><h2>{t('dispatch.howTitle')}</h2><div><p><strong>{t('dispatch.storeDriver')}</strong> — {t('dispatch.dedicatedFlow')}</p><p><strong>{t('dispatch.freelancer')}</strong> — {t('dispatch.freelanceFlow')}</p><p>{t('dispatch.additionsHelp')}</p></div></section>
            {data.exceptions.some(item => !item.resolvedAt) && <section className="workspace-panel dispatch-exceptions"><h2><AlertTriangle size={18} aria-hidden="true" />{t('dispatch.exceptionsTitle')}</h2><ul>{data.exceptions.filter(item => !item.resolvedAt).map(item => <li key={item.id}><span>{t(`dispatch.exceptions.${item.code}`, { defaultValue: t('dispatch.exceptions.other') })}</span>{item.orderId && <Link to={`/orders/${encodeURIComponent(item.orderId)}`}>{t('dispatch.viewOrder')}</Link>}<bdi className="dispatch-muted">{formatTimestamp(item.createdAt, isRTL ? 'ar-EG' : 'en-US')}</bdi>{canRecover && item.orderId && !item.tripId && <RecoverOrderAction orderId={item.orderId} exceptionId={item.id} pending={pending} onRecover={reprepare} />}</li>)}</ul></section>}
            <div className="dispatch-list-heading"><h2>{t('dispatch.trips')}</h2><div role="group" aria-label={t('dispatch.tripFilter')} className="dispatch-actions">{['active', 'history'].map(value => <button className="workspace-button workspace-button-secondary" type="button" aria-pressed={status === value} key={value} disabled={pending} onClick={() => { setStatus(value); setPage(1); setResult(null); }}>{t(`dispatch.${value}`)}</button>)}</div></div>
            {data.trips.length ? <div className="dispatch-trip-grid">{data.trips.map(trip => <DispatchTripCard key={trip.id} trip={trip} isRTL={isRTL} pending={pending} onRetry={retry} />)}</div> : <div className="workspace-panel dispatch-empty"><PackagePlaceholder /><h3>{t('dispatch.empty')}</h3><p className="dispatch-muted">{t('dispatch.emptyHelp')}</p></div>}
            <nav aria-label={t('dispatch.pagination')} className="dispatch-pagination"><button type="button" className="workspace-button workspace-button-secondary" disabled={page <= 1 || pending} onClick={() => setPage(value => value - 1)}>{t('dispatch.previous')}</button><bdi>{page} / {result.meta?.totalPages || 1}</bdi><button type="button" className="workspace-button workspace-button-secondary" disabled={page >= (result.meta?.totalPages || 1) || pending} onClick={() => setPage(value => value + 1)}>{t('dispatch.next')}</button></nav>
        </>}
    </main>;
}

function PackagePlaceholder() { return <Radio size={28} aria-hidden="true" />; }
