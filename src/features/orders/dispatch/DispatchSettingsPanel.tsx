import DispatchDurationPicker from './DispatchDurationPicker';
import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DispatchSettings } from './dispatch.api';
import { settingsDraft, timingFields, validSettings } from './dispatch-policy';

const suggestedTimings = { offerTimeoutSeconds: 60, ackTimeoutSeconds: 60, additionTimeoutSeconds: 60, defaultPrepMinutes: 15, pickupGraceMinutes: 10, maxFoodHoldMinutes: 30, searchWindowMinutes: 10 };

export default function DispatchSettingsPanel({ value, saving, onSave }: { value: DispatchSettings; saving: boolean; onSave: (draft: Partial<DispatchSettings>) => Promise<void> }) {
    const { t } = useTranslation('orders');
    const [draft, setDraft] = useState(() => settingsDraft({ ...value, ...Object.fromEntries(timingFields.map(({ key }) => [key, value[key] ?? suggestedTimings[key]])) }));
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!validSettings(draft) || saving) return;
        void onSave({ enabled: draft.enabled, ...Object.fromEntries(timingFields.map(({ key }) => [key, Number(draft[key])])) });
    };
    const timing = ({ key, min, max }: typeof timingFields[number]) => <DispatchDurationPicker
        key={key} id={`dispatch-${key}`} value={draft[key]} unit={key.endsWith('Seconds') ? 'seconds' : 'minutes'}
        min={min} max={max} label={t(`dispatch.fields.${key}`)} help={t(`dispatch.fieldHelp.${key}`)}
        disabled={saving} presets={key === 'defaultPrepMinutes' ? [10, 15, 20, 30, 45] : undefined}
        onChange={value => setDraft({ ...draft, [key]: value })}
    />;
    return <section className="workspace-panel dispatch-settings" aria-labelledby="dispatch-settings-heading"><header className="dispatch-settings-heading"><h2 id="dispatch-settings-heading">{t('dispatch.settingsTitle')}</h2><span className="dispatch-state">{t(value.enabled ? 'dispatch.enabled' : 'dispatch.disabled')}</span></header>
        <form onSubmit={submit} className="dispatch-settings-form">
            <p className="dispatch-muted">{t(timingFields.some(({ key }) => value[key] == null) ? 'dispatch.suggestedTimings' : 'dispatch.settingsHelp')}</p>
            <label className="dispatch-switch"><span>{t('dispatch.enable')}</span><span className="dispatch-switch-control"><input type="checkbox" role="switch" aria-checked={draft.enabled} checked={draft.enabled} disabled={saving} onChange={event => setDraft({ ...draft, enabled: event.target.checked })} /><span className="dispatch-switch-track" aria-hidden="true" /></span></label>
            <fieldset className="dispatch-rule-group"><legend>{t('dispatch.board.responseRules')}</legend><div className="dispatch-settings-grid">{timingFields.filter(field => field.key.endsWith('Seconds')).map(timing)}</div></fieldset>
            <fieldset className="dispatch-rule-group"><legend>{t('dispatch.board.foodRules')}</legend><div className="dispatch-settings-grid">{timingFields.filter(field => !field.key.endsWith('Seconds')).map(timing)}</div></fieldset>
            <div className="dispatch-settings-footer"><p className="dispatch-muted">{t('dispatch.capacityHelp', { count: value.capacity })}</p><button className="workspace-button workspace-button-primary" type="submit" disabled={saving || !validSettings(draft)}>{t(saving ? 'dispatch.saving' : 'dispatch.saveSettings')}</button></div>
        </form>
    </section>;
}
