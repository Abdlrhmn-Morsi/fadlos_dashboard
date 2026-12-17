import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const QUICK_MINUTES = [10, 15, 20, 30, 45];

/** Keep the API value in minutes; custom controls select a duration, not a clock time. */
export default function PreparationTimePicker({ id, value, onChange, label, placeholder, help, disabled = false, required = false, allowUnset = true }: {
    id: string; value: string; onChange: (value: string) => void; label?: string;
    placeholder?: string; help?: string; disabled?: boolean; required?: boolean; allowUnset?: boolean;
}) {
    const { t } = useTranslation('orders');
    const [customOpen, setCustomOpen] = useState(false);
    const total = Number(value);
    const valid = value !== '' && Number.isInteger(total) && total >= 1 && total <= 240;
    const custom = customOpen || (valid && !QUICK_MINUTES.includes(total));
    const hours = valid ? Math.floor(total / 60) : 0;
    const minutes = valid ? total % 60 : null;
    const choose = (next: string) => { setCustomOpen(false); onChange(next); };
    const chooseHours = (next: number) => {
        const remainder = next === 4 ? 0 : minutes === null ? (next === 0 ? null : 0) : next === 0 ? Math.max(1, minutes) : minutes;
        if (remainder !== null) onChange(String(next * 60 + remainder));
    };
    const summary = hours > 0
        ? minutes ? t('preparation.durationHoursMinutes', { hours, minutes }) : t('preparation.durationHours', { count: hours })
        : t('preparation.durationMinutes', { count: total });

    return <fieldset id={id} className="preparation-time-picker" disabled={disabled} aria-describedby={help ? `${id}-help` : undefined}>
        <legend>{label || t('preparation.duration')}</legend>
        <div className="preparation-time-picker-options">
            {QUICK_MINUTES.map(duration => {
                const selected = !custom && total === duration;
                return <button key={duration} type="button" disabled={disabled} aria-pressed={selected} onClick={() => choose(String(duration))}>
                    {selected && <span aria-hidden="true">✓ </span>}{t('preparation.durationMinutes', { count: duration })}
                </button>;
            })}
            <button type="button" disabled={disabled} aria-pressed={custom} aria-expanded={custom} aria-controls={`${id}-custom`} onClick={() => setCustomOpen(true)}>
                {custom && <span aria-hidden="true">✓ </span>}{t('preparation.custom')}
            </button>
        </div>
        {custom && <div id={`${id}-custom`} className="preparation-time-picker-custom">
            <div>
                <label htmlFor={`${id}-hours`}>{t('preparation.hours')}</label>
                <select id={`${id}-hours`} className="workspace-select" value={hours} disabled={disabled} onChange={event => chooseHours(Number(event.target.value))}>
                    {[0, 1, 2, 3, 4].map(hour => <option key={hour} value={hour}>{hour}</option>)}
                </select>
            </div>
            <div>
                <label htmlFor={`${id}-minutes`}>{t('preparation.minutes')}</label>
                <select id={`${id}-minutes`} className="workspace-select" value={minutes ?? ''} disabled={disabled} required={required} onChange={event => onChange(String(hours * 60 + Number(event.target.value)))}>
                    <option value="" disabled>{t('preparation.chooseMinutes')}</option>
                    {Array.from({ length: hours === 4 ? 1 : hours === 0 ? 59 : 60 }, (_, index) => hours === 0 ? index + 1 : index).map(minute => <option key={minute} value={minute}>{minute}</option>)}
                </select>
            </div>
            {valid && <output className="preparation-time-picker-summary" htmlFor={`${id}-hours ${id}-minutes`} aria-live="polite">{summary}</output>}
        </div>}
        {allowUnset && !required && <button type="button" className="preparation-time-picker-inherit" disabled={disabled} aria-pressed={!valid} onClick={() => choose('')}>{!valid && <span aria-hidden="true">✓ </span>}{placeholder || t('preparation.unset')}</button>}
        {!valid && required && !custom && <p className="text-sm text-[var(--work-muted)]">{placeholder || t('preparation.choose')}</p>}
        {help && <p id={`${id}-help`} className="text-sm text-[var(--work-muted)]">{help}</p>}
    </fieldset>;
}
