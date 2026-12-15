import DriverEvidenceOperations from '../components/DriverEvidenceOperations';
import { isAxiosError } from 'axios';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { UserRole } from '../../../types/user-role';
import { AdminPermissions } from '../../../types/admin-permissions';
import { Permissions } from '../../../types/permissions';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import DriverAssistedControlForm from '../components/DriverAssistedControlForm';
import DriverEvidenceReview from '../components/DriverEvidenceReview';
import DriverClosureReviewForm from '../components/DriverClosureReviewForm';
import { closureCaseDetail, closureTerminal, DriverClosureCase, DriverClosureDetail,
    finalizeClosure, listClosureCases, respondToClosure, reviewClosure } from '../api/driver-closure.api';

export default function DriverClosureCasesPage() {
    const { t } = useTranslation('delivery');
    const { user, hasAdminPermission, hasPermission } = useAuth();
    const platform = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
    const [page, setPage] = useState(1);
    const [rows, setRows] = useState<DriverClosureCase[]>([]);
    const [current, setCurrent] = useState<DriverClosureDetail>();
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [selectedEvidence, setSelectedEvidence] = useState('');
    const [storeReason, setStoreReason] = useState('');
    const [storeCase, setStoreCase] = useState('');
    const alive = useRef(true);
    const actionPending = useRef(false);
    useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
    const currentCaseId = current?.id;
    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [data, detail] = await Promise.all([
                listClosureCases(platform, page),
                currentCaseId ? closureCaseDetail(currentCaseId) : Promise.resolve(undefined),
            ]);
            if (alive.current) { setRows(data); if (detail) setCurrent(detail); }
        }
        catch { if (alive.current) setMessage(t('closure.failed')); }
        finally { if (alive.current) setLoading(false); }
    }, [platform, page, t, currentCaseId]);
    useEffect(() => { void load(); }, [load]);
    async function perform(action: () => Promise<void>) {
        if (actionPending.current) return;
        actionPending.current = true; setBusy(true); setMessage('');
        try { await action(); }
        catch (error) {
            const response = isAxiosError<{ message?: unknown }>(error) ? error.response : undefined;
            const detail = response?.status && response.status < 500 ? response.data?.message : undefined;
            if (alive.current) setMessage(typeof detail === 'string' && detail.trim() && detail.length <= 500 ? detail : t('closure.failed'));
        }
        finally { actionPending.current = false; if (alive.current) setBusy(false); }
    }
    return <div className="workspace-page p-6 space-y-6">
        <div className="flex flex-wrap justify-between gap-4"><h1 className="workspace-page-title">{t('closure.title')}</h1>
            <button className="workspace-button workspace-button-secondary" disabled={loading || busy} onClick={() => { setMessage(''); void load(); }}>{t('closure.refresh')}</button></div>
        <p>{t(platform ? 'closure.platformIntro' : 'closure.storeIntro')}</p>
        <p role="status" aria-live="polite">{message}</p>
        {loading ? <LoadingSkeleton /> : rows.length === 0 ? <p>{t('closure.empty')}</p> :
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map(row => {
                const overdue = !closureTerminal(row.status) && ((!row.respondedAt && new Date(row.responseDueAt).getTime() < Date.now()) || (!row.reviewedAt && new Date(row.reviewDueAt).getTime() < Date.now()));
                return <section className="workspace-panel p-5 space-y-3" key={row.id}>
                    <h2 className="font-semibold">{t(`closure.kinds.${row.kind}`)}</h2>
                    <p>{t(`closure.status.${row.status}`)}</p>
                    {overdue && <p className="font-semibold">{t('closure.overdue')}</p>}
                    <p>{t('closure.responseDue')}: <time dateTime={row.responseDueAt}>{new Date(row.responseDueAt).toLocaleDateString('en-CA', { numberingSystem: 'latn' })}</time></p>
                    <p>{t('closure.reviewDue')}: <time dateTime={row.reviewDueAt}>{new Date(row.reviewDueAt).toLocaleDateString('en-CA', { numberingSystem: 'latn' })}</time></p>
                    <p className="break-all">{t('closure.driver')}: {row.deliveryId}</p>
                    {platform ? <button className="workspace-button workspace-button-secondary" disabled={busy} onClick={() => perform(async () => { const detail = await closureCaseDetail(row.id); if (alive.current) setCurrent(detail); })}>{t('closure.openCase')}</button> :
                        !closureTerminal(row.status) && hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) && <button className="workspace-button workspace-button-secondary" disabled={busy} onClick={() => { setStoreCase(row.id); setStoreReason(''); }}>{t('closure.storeResponse')}</button>}
                </section>;
            })}</div>}
        <nav className="flex flex-wrap gap-3" aria-label={t('closure.pages')}>
          <button className="workspace-button workspace-button-secondary" disabled={page === 1 || loading || busy} onClick={() => setPage(value => value - 1)}>{t('closure.previous')}</button>
          <span>{page}</span>
          <button className="workspace-button workspace-button-secondary" disabled={rows.length < 100 || loading || busy} onClick={() => setPage(value => value + 1)}>{t('closure.next')}</button>
        </nav>
        {storeCase && <form className="workspace-panel p-5 space-y-4" onSubmit={event => { event.preventDefault(); void perform(async () => {
            await respondToClosure(storeCase, storeReason.trim()); if (alive.current) { setStoreCase(''); setStoreReason(''); setMessage(t('closure.updated')); } await load();
        }); }}>
            <h2 className="font-semibold">{t('closure.storeResponse')}</h2><p>{t('closure.storeIntro')}</p>
            <label className="block space-y-2">{t('closure.reason')}<textarea className="workspace-textarea w-full" required minLength={8} maxLength={2000} disabled={busy} value={storeReason} onChange={event => setStoreReason(event.target.value)} /></label>
            <button className="workspace-button workspace-button-primary" disabled={busy || storeReason.trim().length < 8}>{t('closure.sendResponse')}</button>
            <button className="workspace-button workspace-button-secondary" type="button" disabled={busy} onClick={() => setStoreCase('')}>{t('closure.cancel')}</button>
        </form>}
        {current && <section className="space-y-4" aria-label={t('closure.caseDetails')}>
            <div className="workspace-panel p-5 space-y-3"><h2 className="font-semibold">{t('closure.caseDetails')}</h2>
                <p>{t(`closure.status.${current.status}`)}</p><p className="break-words">{current.reason}</p>
                <dl className="space-y-2">{Object.entries(current.blockers).map(([key, value]) => <div className="flex flex-wrap justify-between gap-3" key={key}>
                    <dt>{t(`closure.blockers.${key}`)}</dt><dd>{typeof value === 'boolean' ? t(value ? 'closure.required' : 'closure.clear') : String(value)}</dd>
                </div>)}</dl>
                {current.responses.map(response => <p key={response.storeId}>{response.reason}</p>)}
                {hasAdminPermission(AdminPermissions.DRIVER_VERIFICATION_VIEW) && <Link to={`/drivers/verification/${current.deliveryId}`} className="workspace-button workspace-button-secondary">{t('closure.driverProfile')}</Link>}
            </div>
            {!closureTerminal(current.status) && current.status !== 'PROCESSING' && hasAdminPermission(AdminPermissions.DRIVER_CLOSURE_MANAGE) &&
                <DriverClosureReviewForm key={`${current.id}:${current.version}`} current={current} busy={busy} canVerify={hasAdminPermission(AdminPermissions.DRIVER_EVIDENCE_MANAGE)}
                    onFinalize={body => perform(async () => { await finalizeClosure(current.id, body); const detail = await closureCaseDetail(current.id); if (alive.current) setCurrent(detail); await load(); })}
                    onSubmit={body => perform(async () => { await reviewClosure(current.id, body); const detail = await closureCaseDetail(current.id); if (alive.current) setCurrent(detail); await load(); })} />}
            {hasAdminPermission(AdminPermissions.DRIVER_EVIDENCE_VIEW) && <div className="workspace-panel p-5 space-y-3"><h2 className="font-semibold">{t('closure.evidenceTitle')}</h2>
                {current.evidence.filter(item => !item.purgedAt).map(item => <button className="workspace-button workspace-button-secondary" key={item.id} onClick={() => setSelectedEvidence(item.id)}>{t(`closure.evidence.${item.category}`)}</button>)}
            </div>}
        </section>}
        {platform && hasAdminPermission(AdminPermissions.DRIVER_EVIDENCE_MANAGE) && <><DriverAssistedControlForm /><DriverEvidenceOperations /></>}
        {selectedEvidence && <DriverEvidenceReview key={selectedEvidence} evidenceId={selectedEvidence} onClose={() => setSelectedEvidence('')} />}
    </div>;
}
