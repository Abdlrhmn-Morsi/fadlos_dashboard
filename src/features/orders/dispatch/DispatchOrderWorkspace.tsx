import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Settings2, Route, Truck, Clock3, AlertTriangle, ListOrdered } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { UserRole } from '../../../types/user-role';
import { Permissions } from '../../../types/permissions';
import { ORDERS_CHANGED_EVENT } from '../../notification/live/dashboard-events';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import { dispatchApi, type DispatchTimelinePage } from './dispatch.api';
import DispatchOrderCard from './DispatchOrderCard';
import DispatchOrderFilters from './DispatchOrderFilters';
import DispatchOrderPager from './DispatchOrderPager';
import { defaultOrderFilters, timelineQuery, type DispatchOrderFilters as Filters } from './dispatch-order-filters';
import './dispatch.css';

export default function DispatchOrderWorkspace({ onTrips }: { onTrips: () => void }) {
    const { t } = useTranslation('orders');
    const { user, hasPermission } = useAuth();
    const { isRTL } = useLanguage();
    const scopeKey = [user?.id, user?.storeId, user?.branchId].join(':');
    const canAssign = user?.role === UserRole.STORE_OWNER || hasPermission(Permissions.ORDERS_ASSIGN_DRIVER);
    const canViewDriverDetails = user?.role === UserRole.STORE_OWNER || hasPermission(Permissions.DELIVERY_DRIVERS_VIEW);
    const canViewCustomerDetails = user?.role === UserRole.STORE_OWNER || hasPermission(Permissions.CLIENTS_VIEW);
    const canViewCustomer = user?.role === UserRole.STORE_OWNER || hasPermission(Permissions.ORDERS_VIEW);
    const canRecover = canAssign && (user?.role === UserRole.STORE_OWNER || hasPermission(Permissions.ORDERS_UPDATE));
    const [result, setResult] = useState<DispatchTimelinePage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [pending, setPending] = useState(false);
    const [query, setQuery] = useState<Filters>(defaultOrderFilters);
    const [search, setSearch] = useState('');
    const { page, status } = query;
    const readKey = JSON.stringify([scopeKey, query]);
    const resultScope = useRef(readKey);
    const [now, setNow] = useState(Date.now());
    const offset = useRef(0);
    const busy = useRef(false);
    const refreshRef = useRef<() => void>(() => {});
    useEffect(() => {
        if (search.trim() === query.search) return;
        const timer = window.setTimeout(() => setQuery(previous => ({ ...previous, page: 1, search: search.trim() })), 350);
        return () => window.clearTimeout(timer);
    }, [search, query.search]);
    useEffect(() => {
        let active = true;
        let reading = false;
        const controller = new AbortController();
        const load = async (quiet = false) => {
            if (reading || !active) return;
            reading = true;
            if (!quiet) setLoading(true);
            try {
                const next = await dispatchApi.orderTimeline(timelineQuery(query), controller.signal);
                if (!active) return;
                const lastPage = Math.max(1, next.meta.totalPages);
                if (page > lastPage) {
                    setQuery(previous => previous === query ? { ...previous, page: lastPage } : previous);
                    return;
                }
                offset.current = Date.parse(next.data.serverNow) - Date.now();
                setNow(Date.now() + offset.current);
                resultScope.current = readKey;
                setResult(next); setError('');
            } catch { if (active) setError(t('timeline.refreshError')); }
            finally { reading = false; if (active) setLoading(false); }
        };
        setResult(null); setError('');
        refreshRef.current = () => void load(true);
        void load();
        const refresh = () => { if (document.visibilityState === 'visible' && !busy.current) void load(true); };
        const poll = window.setInterval(refresh, 5000);
        const tick = window.setInterval(() => { if (document.visibilityState === 'visible') setNow(Date.now() + offset.current); }, 1000);
        window.addEventListener('focus', refresh);
        window.addEventListener('online', refresh);
        window.addEventListener(ORDERS_CHANGED_EVENT, refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => { active = false; controller.abort(); window.clearInterval(poll); window.clearInterval(tick); window.removeEventListener('focus', refresh); window.removeEventListener('online', refresh); window.removeEventListener(ORDERS_CHANGED_EVENT, refresh); document.removeEventListener('visibilitychange', refresh); };
    }, [query, t, scopeKey, readKey, page]);
    const mutate = useCallback(async (action: () => Promise<unknown>, propagate = false) => {
        if (busy.current) return;
        busy.current = true; setPending(true); setError(''); setNotice('');
        try { await action(); setNotice(t('dispatch.updated')); }
        catch (failure) { setError(t('dispatch.actionError')); if (propagate) throw failure; }
        finally { busy.current = false; setPending(false); refreshRef.current(); }
    }, [t]);
    const data = resultScope.current === readKey ? result?.data : null;
    const changeFilters = (patch: Partial<Filters>) => setQuery(previous => ({ ...previous, ...patch, page: 1 }));
    const changePage = (next: number) => { if (data && result && next !== page && next >= 1 && next <= Math.max(1, result.meta.totalPages)) setQuery(previous => ({ ...previous, page: next })); };
    const filtered = Boolean(query.search || query.orderStatus || query.placedOn);
    const pager = result && data ? <DispatchOrderPager page={page} limit={result.meta.limit ?? 20} total={result.meta.total} totalPages={result.meta.totalPages} count={data.orders.length} disabled={pending || loading} onPageChange={changePage} /> : null;
    const waiting = data?.orders.filter(order => order.attempts.some(attempt => attempt.current)).length || 0;
    const attention = data?.orders.filter(order => order.pickupOverdue || (order.matching.state === 'needs_attention' && !(order.matching.reason === 'response_expired' && order.attempts.some(attempt => attempt.current)))).length || 0;
    return <main className="workspace-page dispatch-page dispatch-order-workspace" dir={isRTL ? 'rtl' : 'ltr'}>
        <header className="dispatch-heading"><div><h1 className="workspace-page-title">{t('dispatch.title')}</h1></div><div className="dispatch-actions">
            {user?.role === UserRole.STORE_OWNER && <Link className="workspace-button workspace-button-secondary" to="/store-settings?tab=dispatch"><Settings2 size={16} aria-hidden="true" />{t('dispatch.board.settings')}</Link>}
            <button type="button" className="workspace-button workspace-button-secondary" disabled={pending || loading} onClick={() => refreshRef.current()}><RefreshCw size={16} aria-hidden="true" />{t('dispatch.refresh')}</button>
        </div></header>
        {error && <p role="alert" className="dispatch-warning">{error}</p>}
        {notice && <p role="status" className="dispatch-notice">{notice}</p>}
        {result && data && <>
            <section className="workspace-panel dispatch-overview" aria-label={t('dispatch.summary')}>
                <div className="dispatch-control-strip"><div className="dispatch-running-summary"><Route size={20} aria-hidden="true" /><span className="dispatch-state">{t(data.settings.enabled ? 'dispatch.enabled' : 'dispatch.disabled')}</span><span className="dispatch-muted">{t('timeline.serverUpdates')}</span></div><button type="button" className="workspace-button workspace-button-primary" disabled={!canAssign || pending || !data.settings.enabled || !data.settings.configured} onClick={() => void mutate(() => dispatchApi.match())}>{t('dispatch.matchNow')}</button></div>
                <div className="dispatch-metrics">{[{ key: 'orders', count: result.meta.total, Icon: ListOrdered }, { key: 'waiting', count: waiting, Icon: Clock3 }, { key: 'attention', count: attention, Icon: AlertTriangle }].map(({ key, count, Icon }) => <div key={key}><Icon size={20} aria-hidden="true" /><span className="dispatch-metric-label">{t(`timeline.metrics.${key}`)}{key !== 'orders' && <small className="dispatch-muted">{t('dispatch.board.thisPage')}</small>}</span><strong><bdi>{count}</bdi></strong></div>)}</div>
            </section>
        </>}
        <div className="dispatch-list-heading"><div role="group" aria-label={t('timeline.orderFilter')} className="dispatch-filter">{['active', 'history'].map(value => <button type="button" key={value} aria-pressed={status === value} disabled={pending} onClick={() => changeFilters({ status: value as Filters['status'], orderStatus: '' })}>{t(`timeline.filters.${value}`)}</button>)}</div><button type="button" className="workspace-button workspace-button-secondary" onClick={onTrips}><Truck size={16} aria-hidden="true" />{t('timeline.tripControls')}</button></div>
        <DispatchOrderFilters filters={query} search={search} canSearchCustomer={canViewCustomer} disabled={pending} onSearch={setSearch} onChange={changeFilters} />
        {loading ? <LoadingSkeleton /> : result && data && <>
            <div className="dispatch-orders-board">{data.orders.map(order => <DispatchOrderCard key={order.orderId} order={order} canViewCustomer={canViewCustomer} canViewCustomerDetails={canViewCustomerDetails} canViewDriverDetails={canViewDriverDetails} onTripControls={onTrips} searchWindowMinutes={data.settings.searchWindowMinutes} now={now} isRTL={isRTL} canAssign={canAssign} canRecover={canRecover} pending={pending} onChanged={() => refreshRef.current()} onReprepare={(id, minutes, reason) => mutate(() => dispatchApi.reprepare(id, minutes, reason), true)} onUpdatePreparation={(id, minutes) => mutate(() => dispatchApi.prepare(id, minutes), true)} />)}</div>
            {!data.orders.length && <div className="workspace-panel dispatch-empty"><svg className="dispatch-empty-illustration" viewBox="0 0 160 64" aria-hidden="true"><path d="M24 32H72Q96 32 96 20T136 20" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5"/><circle cx="24" cy="32" r="14"/><path d="M18 35v-9h12v9m-9 0v-5h6v5" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="96" cy="20" r="5"/><circle cx="136" cy="20" r="12"/><path d="m131 20 4 4 7-8" fill="none" stroke="currentColor" strokeWidth="2"/></svg><div><h2>{t(filtered ? 'timeline.emptyFiltered' : status === 'history' ? 'timeline.emptyHistory' : 'timeline.empty')}</h2><p className="dispatch-muted">{t(filtered ? 'timeline.emptyFilteredHelp' : status === 'history' ? 'timeline.emptyHistoryHelp' : 'timeline.emptyHelp')}</p></div></div>}
            {pager}
        </>}
    </main>;
}
