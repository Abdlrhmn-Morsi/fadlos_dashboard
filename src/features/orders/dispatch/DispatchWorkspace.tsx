import DispatchOrderWorkspace from './DispatchOrderWorkspace';
import { formatTimestamp } from '../../../utils/time-format';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Route, ArrowRight, AlertTriangle, Truck, Clock3, Settings2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { UserRole } from '../../../types/user-role';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import { dispatchApi, DispatchPage, DispatchTrip } from './dispatch.api';
import DispatchTripCard from './DispatchTripCard';
import RecoverOrderAction from './RecoverOrderAction';
import DispatchSearchActions from './DispatchSearchActions';
import { Permissions } from '../../../types/permissions';
import './dispatch.css';

export function DispatchTripsWorkspace({ onOrders }: { onOrders?: () => void } = {}) {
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
        const timer = window.setInterval(refresh, 10000);
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => { mounted.current = false; ++generation.current; window.clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
    }, [load]);
    const mutate = async (action: () => Promise<unknown>, propagate = false) => {
        if (busy.current) return;
        busy.current = true; setPending(true); setError(''); setNotice('');
        try { await action(); if (mounted.current) setNotice(t('dispatch.updated')); await load(true); }
        catch (failure: unknown) {
            const code = (failure as { response?: { status?: number } }).response?.status;
            if (mounted.current) setError(t(code === 409 ? 'dispatch.conflict' : 'dispatch.actionError'));
            if (code === 409) { await load(true); if (mounted.current) setError(t('dispatch.conflict')); }
            if (propagate) throw failure;
        } finally { busy.current = false; if (mounted.current) setPending(false); }
    };
    const retry = (trip: DispatchTrip, reason: string) => void mutate(() => dispatchApi.retry(trip.id, trip.version, reason));
    const reprepare = (orderId: string, minutes: number, reason: string) => mutate(() => dispatchApi.reprepare(orderId, minutes, reason), true);
    const updatePreparation = (orderId: string, minutes: number) => mutate(() => dispatchApi.prepare(orderId, minutes), true);
    const data = result?.data;
    const issues = data?.exceptions.filter((item, index, all) => !item.resolvedAt && (!item.orderId || all.findIndex(other => other.orderId === item.orderId && !other.resolvedAt) === index)) || [];
    const pendingOnPage = data?.trips.filter(trip => trip.state !== 'closed' && (trip.state === 'reserved' || !trip.acknowledged)).length ?? 0;
    return <main className="workspace-page dispatch-page" dir={isRTL ? 'rtl' : 'ltr'}>
        <header className="dispatch-heading">
            <h1 className="workspace-page-title">{t('dispatch.title')}</h1>
            <div className="dispatch-actions">
                {onOrders && <button type="button" className="workspace-button workspace-button-secondary" onClick={onOrders}>{t('timeline.backToOrders')}</button>}
                {user?.role === UserRole.STORE_OWNER && <Link className="workspace-button workspace-button-secondary" to="/store-settings?tab=dispatch"><Settings2 size={16} aria-hidden="true" />{t('dispatch.board.settings')}</Link>}
                <button type="button" className="workspace-button workspace-button-secondary" disabled={pending || loading} onClick={() => void load()}><RefreshCw size={16} aria-hidden="true" />{t('dispatch.refresh')}</button>
            </div>
        </header>
        {error && <div className="workspace-panel dispatch-warning" role="alert"><p>{error}</p><button type="button" className="workspace-button workspace-button-secondary" disabled={pending} onClick={() => void load()}>{t('dispatch.refresh')}</button></div>}
        {notice && <p className="dispatch-notice" role="status"><CheckCircle2 size={16} aria-hidden="true" />{notice}</p>}
        {loading ? <LoadingSkeleton /> : data && <>
            <section className="workspace-panel dispatch-overview" aria-label={t('dispatch.summary')}>
                <div className="dispatch-control-strip" data-enabled={data.settings.enabled && data.settings.configured}>
                    <div className="dispatch-running-summary">
                        <Route size={20} aria-hidden="true" />
                        <span className="dispatch-state">{t(data.settings.enabled ? 'dispatch.enabled' : 'dispatch.disabled')}</span>
                        <span className="dispatch-muted">{t(!data.settings.enabled ? 'dispatch.board.queuePaused' : data.settings.configured ? 'dispatch.board.queueActive' : 'dispatch.board.setupRequired')}</span>
                    </div>
                    <button type="button" className="workspace-button workspace-button-primary" disabled={pending || !data.settings.enabled || !data.settings.configured} onClick={() => void mutate(() => dispatchApi.match())}>{t('dispatch.matchNow')}<ArrowRight size={16} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" /></button>
                </div>
                <div className="dispatch-metrics">
                    {([{ key: 'activeTrips', Icon: Truck }, { key: 'pendingOffers', Icon: Clock3 }, { key: 'exceptions', Icon: AlertTriangle }] as const).map(({ key, Icon }) => <div key={key} data-metric={key}>
                        <Icon size={20} aria-hidden="true" />
                        <span className="dispatch-metric-label">{t(status === 'history' && key === 'activeTrips' ? 'dispatch.board.historyTrips' : `dispatch.metrics.${key}`)}{key === 'pendingOffers' && <small className="dispatch-muted">{t('dispatch.board.thisPage')}</small>}</span>
                        <strong><bdi>{key === 'pendingOffers' ? pendingOnPage : status === 'history' && key === 'activeTrips' ? data.trips.length : data.metrics[key]}</bdi></strong>
                    </div>)}
                </div>
            </section>
            <div className="workspace-panel dispatch-work-layout">
                <section className="dispatch-trip-section" aria-labelledby="dispatch-trips-heading">
                    <div className="dispatch-list-heading">
                        <h2 id="dispatch-trips-heading">{t('dispatch.trips')}</h2>
                        <div className="dispatch-actions">
                            <div role="group" aria-label={t('dispatch.tripFilter')} className="dispatch-filter">{['active', 'history'].map(value => <button type="button" aria-pressed={status === value} key={value} disabled={pending} onClick={() => { setStatus(value); setPage(1); setResult(null); }}>{t(`dispatch.${value}`)}</button>)}</div>
                            <Link className="workspace-button workspace-button-secondary" to="/orders/batch-assign">{t('dispatch.board.manualAction')}<ArrowRight size={16} aria-hidden="true" /></Link>
                        </div>
                    </div>
                    {data.trips.length ? <div className="dispatch-trip-grid">{data.trips.map(trip => <DispatchTripCard key={trip.id} trip={trip} isRTL={isRTL} pending={pending} onRetry={retry} />)}</div> : <div className="dispatch-empty">
                        <Route size={22} aria-hidden="true" />
                        <div><h3>{t(status === 'history' ? 'dispatch.board.historyEmpty' : 'dispatch.empty')}</h3><p className="dispatch-muted">{t(status === 'history' ? 'dispatch.board.historyEmptyHelp' : 'dispatch.emptyHelp')}</p></div>
                    </div>}
                    {(result.meta?.totalPages || 1) > 1 && <nav aria-label={t('dispatch.pagination')} className="dispatch-pagination"><button type="button" className="workspace-button workspace-button-secondary" disabled={page <= 1 || pending} onClick={() => setPage(value => value - 1)}>{t('dispatch.previous')}</button><bdi>{page} / {result.meta?.totalPages || 1}</bdi><button type="button" className="workspace-button workspace-button-secondary" disabled={page >= (result.meta?.totalPages || 1) || pending} onClick={() => setPage(value => value + 1)}>{t('dispatch.next')}</button></nav>}
                </section>
                <section className="dispatch-exceptions" aria-labelledby="dispatch-attention-heading">
                    <header><AlertTriangle size={18} aria-hidden="true" /><h2 id="dispatch-attention-heading">{t('dispatch.exceptionsTitle')}</h2><bdi className="dispatch-count">{issues.length}</bdi></header>
                    {issues.length ? <ul>{issues.map(item => <li key={item.id}>
                        <div className="dispatch-exception-copy"><p>{t(`dispatch.exceptions.${item.code}`, { defaultValue: t('dispatch.exceptions.other') })}</p><bdi className="dispatch-muted">{formatTimestamp(item.createdAt, isRTL ? 'ar-EG' : 'en-US')}</bdi></div>
                        {item.orderId && <Link className="dispatch-text-link" to={`/orders/${encodeURIComponent(item.orderId)}`}>{t('dispatch.viewOrder')}<ArrowRight size={14} aria-hidden="true" /></Link>}
                        {item.matching && <DispatchSearchActions data={item.matching} canAssign={user?.role === UserRole.STORE_OWNER || hasPermission(Permissions.ORDERS_ASSIGN_DRIVER)} pending={pending} onChanged={() => void load(true)} />}
                        {canRecover && item.orderId && !item.tripId && (item.matching?.canUpdatePreparation || item.matching?.canPrepareFreshFood) && <RecoverOrderAction orderId={item.orderId} exceptionId={item.id} pending={pending} canUpdatePreparation={item.matching.canUpdatePreparation === true} canPrepareFreshFood={item.matching.canPrepareFreshFood === true} onRecover={reprepare} onUpdatePreparation={updatePreparation} />}
                    </li>)}</ul> : <div className="dispatch-all-clear"><CheckCircle2 size={20} aria-hidden="true" /><p>{t('dispatch.board.clear')}</p></div>}
                </section>
            </div>
            <section className="workspace-panel dispatch-guide" aria-labelledby="dispatch-guide-heading">
                <h2 id="dispatch-guide-heading">{t('dispatch.board.howItWorks')}</h2>
                <ol role="list">{['prepare', 'offer', 'pickup'].map((step, index) => <li key={step}>
                    <span aria-hidden="true">{index + 1}</span>
                    <div><h3>{t(`dispatch.board.steps.${step}`)}</h3><p className="dispatch-muted">{t(`dispatch.board.steps.${step}Help`)}</p></div>
                </li>)}</ol>
            </section>
        </>}
    </main>;
}

export default function DispatchWorkspace() {
    const [view, setView] = useState('orders');
    return view === 'orders' ? <DispatchOrderWorkspace onTrips={() => setView('trips')} /> : <DispatchTripsWorkspace onOrders={() => setView('orders')} />;
}
