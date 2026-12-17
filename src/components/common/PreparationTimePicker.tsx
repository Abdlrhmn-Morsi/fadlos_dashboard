import { useTranslation } from 'react-i18next';

/** Preparation is a duration, not a wall-clock time. Native options avoid free typing. */
export default function PreparationTimePicker({ id, value, onChange, label, placeholder, help, disabled = false, required = false, allowUnset = true }: {
    id: string; value: string; onChange: (value: string) => void; label?: string;
    placeholder?: string; help?: string; disabled?: boolean; required?: boolean; allowUnset?: boolean;
}) {
    const { t } = useTranslation('orders');
    return <div className="preparation-time-picker">
        <label htmlFor={id}>{label || t('preparation.duration')}</label>
        <select id={id} className="workspace-select" value={value} onChange={event => onChange(event.target.value)} disabled={disabled} required={required} aria-describedby={help ? `${id}-help` : undefined}>
            <option value="" disabled={!allowUnset}>{placeholder || t('preparation.choose')}</option>
            {Array.from({ length: 240 }, (_, index) => index + 1).map(minutes => <option key={minutes} value={minutes}>{t('preparation.durationMinutes', { count: minutes })}</option>)}
        </select>
        {help && <p id={`${id}-help`} className="text-sm text-[var(--work-muted)]">{help}</p>}
    </div>;
}
