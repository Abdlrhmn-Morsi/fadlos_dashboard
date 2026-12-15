import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { assistedDriverControl } from '../api/driver-closure.api';

export default function DriverAssistedControlForm() {
  const { t } = useTranslation('delivery');
  const [busy, setBusy] = useState(false); const pending = useRef(false);
  const [message, setMessage] = useState(''); const [session, setSession] = useState('');
  return <details className="workspace-panel p-5 space-y-4"><summary>{t('closure.assistedTitle')}</summary>
    <p>{t('closure.assistedIntro')}</p><p role="status">{message}</p>
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault(); if (pending.current) return;
      const form = event.currentTarget; const data = new FormData(form);
      pending.current = true; setBusy(true); setMessage(''); setSession('');
      const body = { personalEmail: String(data.get('personalEmail')).trim(), reason: String(data.get('reason')).trim(), verificationReference: String(data.get('verificationReference')).trim(), currentPassword: String(data.get('password')) };
      const id = String(data.get('userId')).trim(); form.reset();
      try { const result = await assistedDriverControl(id, body); setSession(result.deletionSessionToken); }
      catch { setMessage(t('closure.failed')); }
      finally { pending.current = false; setBusy(false); }
    }}>
      <label className="block">{t('closure.userId')}<input className="workspace-input w-full px-3 py-2" name="userId" required pattern="[a-fA-F0-9-]{36}" dir="ltr" disabled={busy} /></label>
      <label className="block">{t('closure.personalEmail')}<input className="workspace-input w-full px-3 py-2" name="personalEmail" required type="email" maxLength={254} dir="ltr" disabled={busy} /></label>
      <label className="block">{t('closure.verificationReference')}<input className="workspace-input w-full px-3 py-2" name="verificationReference" required minLength={8} maxLength={128} disabled={busy} /></label>
      <label className="block">{t('closure.reason')}<textarea className="workspace-textarea w-full" name="reason" required minLength={8} maxLength={2000} disabled={busy} /></label>
      <label className="block">{t('closure.adminPassword')}<input className="workspace-input w-full px-3 py-2" name="password" required type="password" autoComplete="current-password" disabled={busy} /></label>
      <button className="workspace-button workspace-button-primary" disabled={busy}>{t('closure.sendProof')}</button>
    </form>
    {session && <div className="space-y-3"><p>{t('closure.sessionHandoff')}</p><output className="break-all" dir="ltr">{session}</output><button className="workspace-button workspace-button-secondary" onClick={() => setSession('')}>{t('closure.dismissSession')}</button></div>}
  </details>;
}
