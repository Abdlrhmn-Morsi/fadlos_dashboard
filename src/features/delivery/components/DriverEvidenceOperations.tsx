import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { approveMissingEvidence, closureSecurityQueue, requestMissingEvidence, reviewEvidenceHold, SecurityDecision } from '../api/driver-closure.api';

export default function DriverEvidenceOperations() {
  const { t } = useTranslation('delivery');
  const {user}=useAuth();
  const [rows, setRows] = useState<{ holds: SecurityDecision[]; missing: SecurityDecision[] }>({ holds: [], missing: [] });
  const [page, setPage] = useState(1); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const [operation, setOperation] = useState<{ id: string; action: 'approveMissing' | 'approveHold' | 'releaseHold' }>();
  const [createdId, setCreatedId] = useState(''); const alive = useRef(true); const pending = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { let current = true; void closureSecurityQueue(page).then(data => { if (current) setRows(data); }).catch(() => { if (current) setMessage(t('closure.failed')); }); return () => { current = false; }; }, [page, t]);
  async function perform(work: () => Promise<void>) {
    if (pending.current) return; pending.current = true; setBusy(true); setMessage('');
    try { await work(); const data = await closureSecurityQueue(page); if (alive.current) setRows(data); }
    catch { if (alive.current) setMessage(t('closure.failed')); }
    finally { pending.current = false; if (alive.current) setBusy(false); }
  }
  return <details className="workspace-panel p-5 space-y-4"><summary>{t('closure.securityOperations')}</summary><p>{t('closure.independentNotice')}</p>
    <p role="status">{message}</p>
    {[...rows.holds.map(row => ({ ...row, kind: 'hold' })), ...rows.missing.map(row => ({ ...row, kind: 'missing' }))].map(row => <section key={row.id} className="workspace-panel p-4 space-y-2">
      <h3>{t(row.kind === 'hold' ? 'closure.holdTitle' : 'closure.missingTitle')}</h3><p>{row.reason}</p><p>{row.caseReference}</p>
      <p>{row.reviewAt || row.expiresAt}</p>
      {row.createdBy!==user?.id && (!row.approvedBy || row.kind === 'hold') && <button className="workspace-button workspace-button-secondary" disabled={busy} onClick={() => setOperation({ id: row.id, action: row.kind === 'missing' ? 'approveMissing' : row.approvedBy ? 'releaseHold' : 'approveHold' })}>{t(row.approvedBy ? 'closure.releaseHold' : 'closure.approveDecision')}</button>}
    </section>)}
    <nav aria-label={t('closure.pages')} className="flex gap-3"><button className="workspace-button workspace-button-secondary" disabled={busy || page === 1} onClick={() => setPage(value => value - 1)}>{t('closure.previous')}</button><span>{page}</span><button className="workspace-button workspace-button-secondary" disabled={busy || (rows.holds.length < 100 && rows.missing.length < 100)} onClick={() => setPage(value => value + 1)}>{t('closure.next')}</button></nav>
    {operation && <form className="space-y-3" onSubmit={event => {
      event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const selected = operation;
      const proof = { reason: String(data.get('reason')).trim(), currentPassword: String(data.get('password')) }; form.reset();
      void perform(async () => { if (selected.action === 'approveMissing') await approveMissingEvidence(selected.id, proof); else await reviewEvidenceHold(selected.id, { ...proof, action: selected.action === 'approveHold' ? 'approve' : 'release' }); if (alive.current) { setOperation(undefined); setMessage(t('closure.updated')); } });
    }}><p className="break-all">{operation.id}</p><label className="block">{t('closure.reason')}<textarea className="workspace-textarea w-full" name="reason" required minLength={8} maxLength={2000} disabled={busy} /></label><label className="block">{t('closure.adminPassword')}<input className="workspace-input w-full px-3 py-2" type="password" autoComplete="current-password" name="password" required disabled={busy} /></label><button className="workspace-button workspace-button-primary" disabled={busy}>{t('closure.submitReview')}</button><button type="button" className="workspace-button workspace-button-secondary" disabled={busy} onClick={() => setOperation(undefined)}>{t('closure.cancel')}</button></form>}
    <h3>{t('closure.missingTitle')}</h3><p>{t('closure.missingNotice')}</p>
    <form className="space-y-3" onSubmit={event => {
      event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
      const id = String(data.get('userId')).trim(); const body = { field: String(data.get('field')), caseReference: String(data.get('reference')).trim(), reason: String(data.get('reason')).trim(), currentPassword: String(data.get('password')) }; form.reset();
      void perform(async () => { const result = await requestMissingEvidence(id, body); if (alive.current) setCreatedId(result.id); });
    }}>
      <label className="block">{t('closure.userId')}<input className="workspace-input w-full px-3 py-2" name="userId" required pattern="[a-fA-F0-9-]{36}" dir="ltr" disabled={busy} /></label>
      <label className="block">{t('closure.missingField')}<select className="workspace-select w-full px-3" name="field" disabled={busy}>{['avatar', 'front', 'back', 'selfie'].map(field => <option value={field} key={field}>{t(`closure.missingFields.${field}`)}</option>)}</select></label>
      <label className="block">{t('closure.caseReference')}<input className="workspace-input w-full px-3 py-2" name="reference" required minLength={8} maxLength={128} disabled={busy} /></label>
      <label className="block">{t('closure.reason')}<textarea className="workspace-textarea w-full" name="reason" required minLength={8} maxLength={2000} disabled={busy} /></label>
      <label className="block">{t('closure.adminPassword')}<input className="workspace-input w-full px-3 py-2" type="password" autoComplete="current-password" name="password" required disabled={busy} /></label><button className="workspace-button workspace-button-primary" disabled={busy}>{t('closure.requestDecision')}</button>
    </form>
    {createdId && <p role="status">{t('closure.holdPending')} {createdId}</p>}
  </details>;
}
