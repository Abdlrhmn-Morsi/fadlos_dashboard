import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import { useAuth } from '../../../contexts/AuthContext';
import { AdminPermissions } from '../../../types/admin-permissions';
import { createEvidenceHold, EvidenceView, reviewEvidenceHold, viewClosureAsset, viewClosureEvidence } from '../api/driver-closure.api';

export default function DriverEvidenceReview({ evidenceId, onClose }: { evidenceId: string; onClose: () => void }) {
    const { t } = useTranslation('delivery');
    const { hasAdminPermission, user } = useAuth();
    const [view, setView] = useState<EvidenceView>();
    const [reason, setReason] = useState('');
    const [password, setPassword] = useState('');
    const [reference, setReference] = useState('');
    const [reviewAt, setReviewAt] = useState('');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [image, setImage] = useState('');
    const inFlight = useRef(false);
    const alive = useRef(true);
    useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
    useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);
    async function perform(action: (proof: { reason: string; currentPassword: string }) => Promise<void>) {
        if (inFlight.current || reason.trim().length < 8 || !password) return;
        inFlight.current = true; setBusy(true); setMessage('');
        const proof = { reason: reason.trim(), currentPassword: password };
        setPassword('');
        try { await action(proof); }
        catch { if (alive.current) setMessage(t('closure.failed')); }
        finally { inFlight.current = false; if (alive.current) setBusy(false); }
    }
    return <WorkspaceDialog isOpen onClose={onClose} busy={busy} title={t('closure.evidenceTitle')}>
        <div className="space-y-4">
            <p>{t('closure.evidenceNotice')}</p>
            <label className="block space-y-2">{t('closure.reason')}
                <textarea className="workspace-textarea w-full" value={reason} onChange={event => setReason(event.target.value)} minLength={8} maxLength={2000} disabled={busy} />
            </label>
            <label className="block space-y-2">{t('closure.adminPassword')}
                <input className="workspace-input w-full px-3 py-2" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} disabled={busy} />
            </label>
            <button className="workspace-button workspace-button-primary" disabled={busy || !password || reason.trim().length < 8}
                onClick={() => perform(async proof => { const next = await viewClosureEvidence(evidenceId, proof); if (alive.current) setView(next); })}>{t('closure.viewEvidence')}</button>
            {message && <p role="status">{message}</p>}
            {view && <>
                <dl className="space-y-2">{['name', 'phone', 'email', 'username', 'nationalId', 'verificationStatus', 'creationOrigin', 'accountWasActive'].map(key =>
                    (typeof view.payload[key] === 'string' || typeof view.payload[key] === 'boolean') && <div key={key} className="flex flex-wrap justify-between gap-3"><dt>{t(`closure.identity.${key}`)}</dt><dd className="break-all">{typeof view.payload[key] === 'boolean' ? t(view.payload[key] ? 'closure.accountActive' : 'closure.accountInactive') : String(view.payload[key])}</dd></div>)}</dl>
                {Array.isArray(view.payload.assets) && view.payload.assets.map((id, index) => typeof id === 'string' &&
                    <button className="workspace-button workspace-button-secondary" key={id} disabled={busy || !password || reason.trim().length < 8}
                        onClick={() => perform(async proof => {
                            const blob = await viewClosureAsset(id, proof);
                            if (alive.current) setImage(URL.createObjectURL(blob));
                        })}>{t('closure.viewImage', { count: index + 1 })}</button>)}
                {image && <img className="max-h-96 max-w-full object-contain" src={image} alt={t('closure.evidenceImage')} />}
                {hasAdminPermission(AdminPermissions.DRIVER_EVIDENCE_MANAGE) && <fieldset className="space-y-3" disabled={busy}>
                    <legend>{t('closure.holdTitle')}</legend>
                    <label className="block space-y-2">{t('closure.caseReference')}<input className="workspace-input w-full px-3 py-2" value={reference} onChange={event => setReference(event.target.value)} minLength={8} maxLength={128} /></label>
                    <label className="block space-y-2">{t('closure.holdReviewDate')}<input className="workspace-input w-full px-3 py-2" type="date" value={reviewAt} onChange={event => setReviewAt(event.target.value)} /></label>
                    <button className="workspace-button workspace-button-secondary" disabled={busy || !password || reason.trim().length < 8 || reference.length < 8 || !reviewAt}
                        onClick={() => perform(async proof => {
                            const next = await createEvidenceHold(evidenceId, { ...proof, caseReference: reference, reviewAt: `${reviewAt}T12:00:00.000Z` });
                            if (alive.current) setMessage(`${t('closure.holdPending')} ${next.id}`);
                        })}>{t('closure.createHold')}</button>
                    {(view.holds || []).filter(hold => !hold.releasedAt).map(hold => <div key={hold.id} className="workspace-panel p-3 space-y-2">
                        <p>{hold.reason}</p><p>{t('closure.holdReviewDate')}: {new Date(hold.reviewAt).toLocaleDateString('en-CA', { numberingSystem: 'latn' })}</p>
                        <button className="workspace-button workspace-button-secondary" disabled={busy || !password || reason.trim().length < 8 || hold.createdBy===user?.id}
                            onClick={() => perform(async proof => {
                                await reviewEvidenceHold(hold.id, { ...proof, action: hold.approvedBy ? 'release' : 'approve' });
                                if (alive.current) { setView(undefined); setMessage(t('closure.updated')); }
                            })}>{t(hold.approvedBy ? 'closure.releaseHold' : 'closure.approveHold')}</button>
                    </div>)}
                </fieldset>}
            </>}
        </div>
    </WorkspaceDialog>;
}
