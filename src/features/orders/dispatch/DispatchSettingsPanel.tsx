import PreparationTimePicker from '../../../components/common/PreparationTimePicker';
import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DispatchSettings } from './dispatch.api';
import { settingsDraft, timingFields, validSettings } from './dispatch-policy';

export default function DispatchSettingsPanel({ value, saving, onSave }: { value: DispatchSettings; saving: boolean; onSave: (draft: Partial<DispatchSettings>) => Promise<void> }) {
    const { t } = useTranslation('orders');
    const [draft, setDraft] = useState(() => settingsDraft(value));
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!validSettings(draft) || saving) return;
        void onSave({ enabled: draft.enabled, ...Object.fromEntries(timingFields.map(({ key }) => [key, Number(draft[key])])) });
    };
    const timing = ({ key, min, max }: typeof timingFields[number]) => key === 'defaultPrepMinutes'
        ? <PreparationTimePicker key={key} id={`dispatch-${key}`} value={draft[key]} onChange={value => setDraft({ ...draft, [key]: value })} label={t(`dispatch.fields.${key}`)} required disabled={saving} />
        : <div key={key}><label htmlFor={`dispatch-${key}`}>{t(`dispatch.fields.${key}`)}</label><input className="workspace-input" id={`dispatch-${key}`} type="number" inputMode="numeric" dir="ltr" min={min} max={max} step="1" required value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })} disabled={saving} aria-describedby={`dispatch-help-${key}`} /><small id={`dispatch-help-${key}`} className="dispatch-muted"><bdi>{min}–{max}</bdi> {t(key.endsWith('Seconds') ? 'dispatch.seconds' : key === 'maxAttempts' ? 'dispatch.attempts' : 'dispatch.minutes')}</small></div>;
    return <section className="workspace-panel dispatch-settings" aria-labelledby="dispatch-settings-heading"><header className="dispatch-settings-heading"><h2 id="dispatch-settings-heading">{t('dispatch.settingsTitle')}</h2><span className="dispatch-state">{t(value.enabled ? 'dispatch.enabled' : 'dispatch.disabled')}</span></header>
        <form onSubmit={submit} className="dispatch-settings-form">
            <p className="dispatch-muted">{t('dispatch.settingsHelp')}</p>
            <label className="dispatch-switch"><input type="checkbox" checked={draft.enabled} disabled={saving} onChange={event => setDraft({ ...draft, enabled: event.target.checked })} /><span>{t('dispatch.enable')}</span></label>
            <fieldset className="dispatch-rule-group"><legend>{t('dispatch.board.responseRules')}</legend><div className="dispatch-settings-grid">{timingFields.filter(field => field.key.endsWith('Seconds')).map(timing)}</div></fieldset>
            <fieldset className="dispatch-rule-group"><legend>{t('dispatch.board.foodRules')}</legend><div className="dispatch-settings-grid">{timingFields.filter(field => !field.key.endsWith('Seconds')).map(timing)}</div></fieldset>
            <div className="dispatch-settings-footer"><p className="dispatch-muted">{t('dispatch.capacityHelp', { count: value.capacity })}</p><button className="workspace-button workspace-button-primary" type="submit" disabled={saving || !validSettings(draft)}>{t(saving ? 'dispatch.saving' : 'dispatch.saveSettings')}</button></div>
        </form>
    </section>;
}
