import { useTranslation } from 'react-i18next';

export type HiringWorkType = 'FREELANCER' | 'STORE_DRIVER';

export default function HiringWorkTypeSelector({ value, onChange, disabled = false }: {
    value: HiringWorkType;
    onChange: (value: HiringWorkType) => void;
    disabled?: boolean;
}) {
    const { t } = useTranslation('delivery');
    return <fieldset disabled={disabled} className="space-y-3">
        <legend className="text-sm font-semibold">{t('workflow.workType')}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
            {(['FREELANCER', 'STORE_DRIVER'] as const).map(type => <label key={type} className="workspace-panel flex cursor-pointer items-start gap-3 p-4 has-[:checked]:border-[var(--dash-accent)] has-[:checked]:bg-[var(--dash-accent-bg)] focus-within:outline focus-within:outline-2 focus-within:outline-[var(--dash-accent)]">
                <input type="radio" name="hiring-work-type" value={type} checked={value === type} onChange={() => onChange(type)} className="mt-1 size-4 shrink-0" />
                <span><span className="block text-sm font-semibold">{t(type === 'FREELANCER' ? 'workflow.freelanceType' : 'workflow.exclusiveType')}</span><span className="mt-1 block text-sm text-[var(--dash-muted)]">{t(type === 'FREELANCER' ? 'workflow.freelanceTerms' : 'workflow.exclusiveTerms')}</span></span>
            </label>)}
        </div>
    </fieldset>;
}
