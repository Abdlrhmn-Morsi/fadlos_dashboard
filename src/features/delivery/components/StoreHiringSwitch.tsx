import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import { useAuth } from '../../../contexts/AuthContext';
import { Permissions } from '../../../types/permissions';
import { UserRole } from '../../../types/user-role';
import { getMyStore, updateStore } from '../../stores/api/stores.api';

export default function StoreHiringSwitch() {
    const { t } = useTranslation(['stores', 'delivery', 'common']);
    const { user, hasPermission } = useAuth();
    const business = user?.role === UserRole.STORE_OWNER || user?.role === UserRole.EMPLOYEE;
    const [enabled, setEnabled] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [reload, setReload] = useState(0);
    const version = useRef(0);
    const inFlight = useRef(false);

    useEffect(() => {
        if (!business) return;
        let active = true;
        const load = async () => {
            if (inFlight.current) return;
            const request = ++version.current;
            setLoading(true);
            setError('');
            setSaved(false);
            try {
                const store = await getMyStore();
                if (typeof store.isHiringDrivers !== 'boolean') throw new Error('Hiring status unavailable');
                if (active && request === version.current) setEnabled(store.isHiringDrivers);
            } catch {
                if (active && request === version.current) {
                    setEnabled(null);
                    setError('delivery:workflow.loadError');
                }
            } finally {
                if (active && request === version.current) setLoading(false);
            }
        };
        void load();
        window.addEventListener('focus', load);
        return () => {
            active = false;
            ++version.current;
            window.removeEventListener('focus', load);
        };
    }, [business, reload]);

    const toggle = async () => {
        if (!business || !hasPermission(Permissions.STORE_UPDATE) || enabled === null || loading || inFlight.current) return;
        inFlight.current = true;
        const request = ++version.current;
        const next = !enabled;
        setSaving(true);
        setError('');
        setSaved(false);
        const data = new FormData();
        data.append('isHiringDrivers', String(next));
        try {
            await updateStore(data);
            if (request === version.current) {
                setEnabled(next);
                setSaved(true);
            }
        } catch {
            if (request === version.current) setError('delivery:workflow.hiringSaveError');
        } finally {
            inFlight.current = false;
            if (request === version.current) setSaving(false);
        }
    };

    if (!business) return null;
    return (
        <section className="workspace-panel p-4" aria-labelledby="driver-hiring-title">
            <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <h2 id="driver-hiring-title" className="workspace-section-title">{t('stores:isHiringDrivers')}</h2>
                    <p id="driver-hiring-help" className="mt-1 text-sm text-[var(--work-muted)]">{t('stores:isHiringDriversDesc')}</p>
                </div>
                {loading && enabled === null ? <LoadingSkeleton variant="inline" /> : (
                    <button type="button" role="switch" aria-checked={enabled === true}
                        aria-labelledby="driver-hiring-title" aria-describedby="driver-hiring-help"
                        aria-busy={saving || loading} aria-disabled={loading || saving || enabled === null || !hasPermission(Permissions.STORE_UPDATE)} disabled={enabled === null || saving || !hasPermission(Permissions.STORE_UPDATE)}
                        onClick={toggle} className="driver-switch driver-hiring-switch disabled:opacity-50 disabled:cursor-not-allowed">
                        <span />
                    </button>
                )}
            </div>
            {saving && <p role="status" className="mt-2 text-sm text-[var(--work-muted)]">{t('common:saving')}</p>}
            {saved && <p role="status" className="mt-2 text-sm text-[var(--work-muted)]">{t('delivery:workflow.hiringSaved')}</p>}
            {error && <div role="alert" className="mt-2 text-sm">
                <p>{t(error)}</p>
                <button type="button" className="workspace-button min-h-11" onClick={() => setReload(value => value + 1)} disabled={saving}>{t('delivery:workflow.refresh')}</button>
            </div>}
        </section>
    );
}
