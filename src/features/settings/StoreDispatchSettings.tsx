import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types/user-role';
import DispatchSettingsPanel from '../orders/dispatch/DispatchSettingsPanel';
import { dispatchApi, type DispatchSettings } from '../orders/dispatch/dispatch.api';
import '../orders/dispatch/dispatch.css';

export default function StoreDispatchSettings({ onSaved, onSavingChange }: { onSaved: (settings: DispatchSettings) => void; onSavingChange?: (saving: boolean) => void }) {
    const { user } = useAuth();
    const { t } = useTranslation('orders');
    const canManage = user?.role === UserRole.STORE_OWNER;
    const [settings, setSettings] = useState<DispatchSettings | null>(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [saving, setSaving] = useState(false);
    const [retry, setRetry] = useState(0);
    const mounted = useRef(false);
    const busy = useRef(false);
    const saved = useRef(onSaved);
    const translate = useRef(t);
    saved.current = onSaved;
    translate.current = t;
    useEffect(() => {
        if (!canManage) return;
        let active = true;
        mounted.current = true;
        setSettings(null); setError('');
        void dispatchApi.settings().then(value => {
            if (active) setSettings(value);
        }).catch(() => { if (active) setError(translate.current('dispatch.loadError')); });
        return () => { active = false; mounted.current = false; };
    }, [canManage, retry]);
    const save = async (draft: Partial<DispatchSettings>) => {
        if (!canManage || busy.current) return;
        busy.current = true; setSaving(true); setError(''); setNotice('');
        onSavingChange?.(true);
        try {
            const value = await dispatchApi.saveSettings(draft);
            saved.current(value);
            if (mounted.current) { setSettings(value); setNotice(t('dispatch.updated')); }
        } catch {
            if (mounted.current) setError(t('dispatch.actionError'));
        } finally {
            busy.current = false;
            onSavingChange?.(false);
            if (mounted.current) setSaving(false);
        }
    };
    if (!canManage) return null;
    return <div className="store-dispatch-settings dispatch-page" id="dispatch-settings">
        <Link className="dispatch-text-link" to="/orders/dispatch">{t('dispatch.openWorkspace')}</Link>
        {error && <div className="workspace-panel dispatch-warning" role="alert"><p>{error}</p>{!settings && <button type="button" className="workspace-button workspace-button-secondary" onClick={() => setRetry(value => value + 1)}>{t('dispatch.refresh')}</button>}</div>}
        {notice && <p className="dispatch-notice" role="status">{notice}</p>}
        {!settings && !error && <p className="dispatch-muted" role="status">{t('matching.loading')}</p>}
        {settings && <DispatchSettingsPanel key={JSON.stringify(settings)} value={settings} saving={saving} onSave={save} />}
    </div>;
}
