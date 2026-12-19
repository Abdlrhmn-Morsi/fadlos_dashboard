import { useState } from 'react';
import { Clock3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';

/** Display elapsed minutes:seconds; keep the API's original unit and precision. */
export function formatDispatchDuration(value: number, unit: 'seconds' | 'minutes'): string {
    const seconds = unit === 'minutes' ? value * 60 : value;
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function DispatchDurationPicker({ id, value, unit, min, max, label, help, disabled = false, presets, onChange }: {
    id: string; value: string; unit: 'seconds' | 'minutes'; min: number; max: number;
    label: string; help: string; disabled?: boolean; presets?: number[]; onChange: (value: string) => void;
}) {
    const { t } = useTranslation('orders');
    const [open, setOpen] = useState(false);
    const [selection, setSelection] = useState(0);
    const factor = unit === 'minutes' ? 60 : 1;
    const lower = min * factor;
    const upper = max * factor;
    const current = Number(value);
    const valid = value !== '' && Number.isInteger(current) && current >= min && current <= max;
    const selectedMinutes = Math.floor(selection / 60);
    const selectedSeconds = selection % 60;
    const validSelection = Number.isInteger(selection) && selection >= lower && selection <= upper && selection % factor === 0;
    const show = () => {
        setSelection(valid ? current * factor : lower);
        setOpen(true);
    };
    const apply = () => {
        if (disabled || !validSelection) return;
        onChange(String(selection / factor));
        setOpen(false);
    };

    return <div className={`dispatch-duration-field ${presets ? 'dispatch-duration-preparation' : ''}`}>
        <label id={`${id}-label`} htmlFor={id}>{label}</label>
        <button type="button" id={id} className="workspace-input dispatch-duration-trigger" disabled={disabled}
            aria-labelledby={`${id}-label ${id}-value`} aria-describedby={`${id}-format ${id}-help`} aria-haspopup="dialog" aria-expanded={open}
            onClick={show}>
            <span id={`${id}-value`} dir="ltr">{valid ? formatDispatchDuration(current, unit) : '––:––'}</span>
            <span id={`${id}-format`} className="dispatch-duration-format">{t('dispatch.duration.format')}</span>
            <Clock3 size={18} aria-hidden="true" />
        </button>
        {presets && <div className="dispatch-duration-presets">{presets.map(duration => <button key={duration} type="button"
            disabled={disabled} aria-pressed={current === duration} onClick={() => onChange(String(duration))}>
            <bdi>{formatDispatchDuration(duration, unit)}</bdi>
        </button>)}</div>}
        <small id={`${id}-help`} className="dispatch-muted">{help}<span className="dispatch-field-range"><bdi>{formatDispatchDuration(min, unit)}–{formatDispatchDuration(max, unit)}</bdi></span></small>
        <WorkspaceDialog isOpen={open && !disabled} onClose={() => setOpen(false)} title={label} width="360px"
            className="dispatch-duration-dialog" footer={<>
                <button type="button" className="workspace-button workspace-button-secondary" onClick={() => setOpen(false)}>{t('dispatch.duration.cancel')}</button>
                <button type="button" className="workspace-button workspace-button-primary" disabled={disabled || !validSelection} onClick={apply}>{t('dispatch.duration.apply')}</button>
            </>}>
            <div className="dispatch-duration-columns">
                <div><label htmlFor={`${id}-minutes`}>{t('preparation.minutes')}</label>
                    <select data-autofocus id={`${id}-minutes`} className="workspace-select" dir="ltr" value={selectedMinutes} onChange={event => {
                        const next = Number(event.target.value) * 60 + selectedSeconds;
                        setSelection(Math.min(upper, Math.max(lower, next)));
                    }}>
                        {Array.from({ length: Math.floor(upper / 60) - Math.floor(lower / 60) + 1 }, (_, i) => i + Math.floor(lower / 60)).map(minute =>
                            <option key={minute} value={minute}>{String(minute).padStart(2, '0')}</option>)}
                    </select>
                </div>
                <span aria-hidden="true">:</span>
                <div><label htmlFor={`${id}-seconds`}>{t('dispatch.duration.seconds')}</label>
                    <select id={`${id}-seconds`} className="workspace-select" dir="ltr" disabled={unit === 'minutes'} value={selectedSeconds} onChange={event => setSelection(selectedMinutes * 60 + Number(event.target.value))}>
                        {Array.from({ length: unit === 'minutes' ? 1 : 60 }, (_, second) => second).map(second =>
                            <option key={second} value={second} disabled={selectedMinutes * 60 + second < lower || selectedMinutes * 60 + second > upper}>{String(second).padStart(2, '0')}</option>)}
                    </select>
                </div>
            </div>
            <p className="dispatch-duration-selection" aria-live="polite"><bdi>{formatDispatchDuration(selection, 'seconds')}</bdi> <span>{t('dispatch.duration.format')}</span></p>
        </WorkspaceDialog>
    </div>;
}
