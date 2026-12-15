import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getDriverWorkPolicy, updateDriverWorkPolicy, DriverWorkPolicy } from '../delivery/api/work-policy.api';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import { useLanguage } from '../../contexts/LanguageContext';
import { ConfirmModal } from '../../components/ConfirmModal';

export default function DriverWorkSettings() {
    const { t } = useTranslation(['delivery', 'common']);
    const { isRTL } = useLanguage();
    const [policy, setPolicy] = useState<DriverWorkPolicy | null>(null);
    const [limit, setLimit] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const savingRef = useRef(false);
    const load = async () => {
        setLoading(true); setError('');
        try { const value = await getDriverWorkPolicy(); setPolicy(value); setLimit(String(value.maxStoresPerFreelancer)); }
        catch { setError(t('workflow.loadError')); }
        finally { setLoading(false); }
    };
    useEffect(() => { void load(); }, []);
    const submit = (event: FormEvent) => { event.preventDefault(); if (policy && Number.isInteger(Number(limit)) && Number(limit) >= 1 && Number(limit) <= 100 && !savingRef.current) setConfirming(true); };
    const save = async () => {
        if (!policy || savingRef.current) return;
        savingRef.current = true; setSaving(true); setError(''); setSaved(false);
        try { const value = await updateDriverWorkPolicy({ maxStoresPerFreelancer: Number(limit), version: policy.version }); setPolicy(value); setLimit(String(value.maxStoresPerFreelancer)); setSaved(true); setConfirming(false); }
        catch (error: any) { setConfirming(false); setError(t(error.response?.status === 409 ? 'workflow.changedSettings' : 'workflow.saveError')); }
        finally { savingRef.current = false; setSaving(false); }
    };
    return <main className="workspace-page space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
        <Link to="/settings" className="workspace-button inline-flex min-h-11 items-center text-primary">{t('common:settings')}</Link>
        <header><h1 className="workspace-page-title">{t('workflow.settingsTitle')}</h1><p className="mt-2 text-[var(--dash-muted)]">{t('workflow.settingsIntro')}</p></header>
        {loading ? <LoadingSkeleton /> : <form onSubmit={submit} className="workspace-panel max-w-2xl space-y-6 p-6">
            {error && <div role="alert" className="space-y-2"><p>{error}</p><button type="button" className="workspace-button min-h-11 text-primary" onClick={load} disabled={saving}>{t('common:refresh')}</button></div>}
            {policy && <>
                <div><label htmlFor="driver-store-limit" className="block font-semibold mb-2">{t('workflow.storeLimitLabel')}</label>
                    <input id="driver-store-limit" type="number" inputMode="numeric" min="1" max="100" step="1" required value={limit} onChange={(event) => { setLimit(event.target.value); setSaved(false); }} disabled={saving} aria-describedby="driver-limit-help" className="workspace-input w-full sm:w-40" dir="ltr" />
                    <p id="driver-limit-help" className="mt-2 text-sm text-[var(--dash-muted)]">{t('workflow.limitHelp')}</p></div>
                <dl className="space-y-3 border-y border-[var(--dash-line)] py-4">
                    <div className="flex flex-wrap justify-between gap-2"><dt>{t('workflow.dedicated')}</dt><dd className="font-semibold">{t('workflow.exclusiveOne')}</dd></div>
                    <div className="flex flex-wrap justify-between gap-2"><dt>{t('workflow.workArea')}</dt><dd className="font-semibold">{t('workflow.cityRule', { days: policy.cityChangeCooldownDays })}</dd></div>
                </dl>
                <button type="submit" disabled={saving || Number(limit) === policy.maxStoresPerFreelancer} className="workspace-button bg-primary text-white px-5 py-3 disabled:opacity-50">{saving ? t('common:saving') : t('common:save')}</button>
                {saved && <p role="status">{t('workflow.saved')}</p>}
            </>}
        </form>}
        <ConfirmModal isOpen={confirming} onCancel={() => { if (!saving) setConfirming(false); }} onConfirm={save} title={t('workflow.settingsTitle')} message={t('workflow.confirmLimit', { limit })} />
    </main>;
}
