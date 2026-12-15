import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { closureObligationsClear, DriverClosureDetail, ReviewAction } from '../api/driver-closure.api';

export default function DriverClosureReviewForm({ current, busy, canVerify, onSubmit, onFinalize }: {
    onFinalize: (body: { version: number; reason: string; currentPassword: string }) => Promise<void>;
    current: DriverClosureDetail; busy: boolean; canVerify: boolean;
    onSubmit: (body: { version: number; action: ReviewAction; reason: string; currentPassword: string; verificationReference?: string; identityVersion?: string }) => Promise<void>;
}) {
    const { t } = useTranslation('delivery');
    const [action, setAction] = useState<ReviewAction>('respond');
    const [reason, setReason] = useState('');
    const [password, setPassword] = useState('');
    const [reference, setReference] = useState('');
    const options: ReviewAction[] = ['respond', 'decline', ...(current.kind === 'CLOSURE' ? ['ready' as const] :
        canVerify ? [current.kind === 'CONTROL' ? 'approveControl' as const : 'clearRegistration' as const] : [])];
    const independentReview = action === 'approveControl' || action === 'clearRegistration';
    return <form className="workspace-panel p-5 space-y-4" onSubmit={event => {
        event.preventDefault(); if (busy) return;
        const body = { version: current.version, action, reason: reason.trim(), currentPassword: password,
            ...(independentReview ? { verificationReference: reference.trim(), identityVersion: current.identityVersion } : {}) };
        setPassword(''); void onSubmit(body);
    }}>
        <h2 className="font-semibold">{t('closure.reviewTitle')}</h2>
        <label className="block space-y-2">{t('closure.action')}<select className="workspace-select w-full px-3" value={action} onChange={event => setAction(event.target.value as ReviewAction)} disabled={busy}>
            {options.map(option => <option key={option} value={option}>{t(`closure.actions.${option}`)}</option>)}
        </select></label>
        <label className="block space-y-2">{t('closure.reason')}<textarea className="workspace-textarea w-full" required minLength={8} maxLength={2000} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} /></label>
        {independentReview && <label className="block space-y-2">{t('closure.verificationReference')}<input className="workspace-input w-full px-3 py-2" required minLength={8} maxLength={128} value={reference} onChange={event => setReference(event.target.value)} disabled={busy} /></label>}
        <label className="block space-y-2">{t('closure.adminPassword')}<input className="workspace-input w-full px-3 py-2" required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} disabled={busy} /></label>
        <p>{t('closure.noDebtOverride')}</p>
        {current.kind === 'CLOSURE' && current.status === 'READY' && closureObligationsClear(current.blockers) && <button type="button" className="workspace-button workspace-button-secondary" disabled={busy || !password || reason.trim().length < 8} onClick={() => {
          if (!window.confirm(t('closure.finalizeConfirm'))) return;
          const body = { version: current.version, reason: reason.trim(), currentPassword: password };
          setPassword(''); void onFinalize(body);
        }}>{t('closure.finalize')}</button>}
        <button className="workspace-button workspace-button-primary" disabled={busy || !password || reason.trim().length < 8 || (independentReview && reference.trim().length < 8)}>{t('closure.submitReview')}</button>
    </form>;
}
