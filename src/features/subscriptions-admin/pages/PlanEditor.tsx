import { LoaderCircle, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Plan, PlanMetadata } from '../api/plans.api';
import PlanTierLabel from '../../subscriptions/components/PlanTierLabel';

interface Props {
    plan: Plan;
    metadata: PlanMetadata | null;
    saving: boolean;
    onChange: (patch: Partial<Plan>) => void;
    onToggleFeature: (feature: string) => void;
    onLimitChange: (key: string, value: string) => void;
    onSave: () => void;
}

export default function PlanEditor({
    plan,
    metadata,
    saving,
    onChange,
    onToggleFeature,
    onLimitChange,
    onSave,
}: Props) {
    const { t } = useTranslation('subscriptions');
    const prefix = `plan-${plan.id}`;
    return (
        <form
            className="plan-editor"
            data-plan={plan.name}
            aria-labelledby={`${prefix}-title`}
            onSubmit={(event) => {
                event.preventDefault();
                onSave();
            }}
        >
            <header className="plan-editor-heading">
                <PlanTierLabel tier={plan.name} />
                <div>
                    <h2 id={`${prefix}-title`}>
                        {t(`plans.${plan.name}.name`)}
                    </h2>
                    <p>{t('admin.editorDescription')}</p>
                </div>
            </header>
            <div className="plan-editor-grid">
                <fieldset className="plan-editor-pricing" disabled={saving}>
                    <legend>{t('admin.pricingAndBilling')}</legend>
                    <div className="plan-price-fields">
                        {(['Monthly', 'Yearly'] as const).map((cycle) => {
                            const field = `price${cycle}` as const;
                            return (
                                <div className="plan-field" key={field}>
                                    <label htmlFor={`${prefix}-${field}`}>
                                        {t(`admin.${cycle.toLowerCase()}Price`)}
                                    </label>
                                    <div className="plan-currency-input">
                                        <input
                                            id={`${prefix}-${field}`}
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            dir="ltr"
                                            disabled={plan.name === 'free'}
                                            value={
                                                Number.isFinite(
                                                    Number(plan[field]),
                                                )
                                                    ? plan[field]
                                                    : ''
                                            }
                                            onChange={(event) =>
                                                onChange({
                                                    [field]: Number.parseFloat(
                                                        event.target.value,
                                                    ),
                                                })
                                            }
                                        />
                                        <span>{plan.currency}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="plan-field">
                        <label htmlFor={`${prefix}-currency`}>
                            {t('admin.currency')}
                        </label>
                        <input
                            id={`${prefix}-currency`}
                            dir="ltr"
                            value={plan.currency}
                            maxLength={3}
                            onChange={(event) =>
                                onChange({
                                    currency: event.target.value.toUpperCase(),
                                })
                            }
                        />
                    </div>
                    {plan.name !== 'free' && (
                        <details className="plan-provider-fields">
                            <summary>{t('admin.paymentConfiguration')}</summary>
                            {(['Monthly', 'Yearly'] as const).map((cycle) => {
                                const field = `paddlePriceId${cycle}` as const;
                                return (
                                    <div className="plan-field" key={field}>
                                        <label htmlFor={`${prefix}-${field}`}>
                                            {t(`admin.${field}`)}
                                        </label>
                                        <input
                                            id={`${prefix}-${field}`}
                                            dir="ltr"
                                            value={plan[field] ?? ''}
                                            placeholder="pri_..."
                                            onChange={(event) =>
                                                onChange({
                                                    [field]:
                                                        event.target.value.trim(),
                                                })
                                            }
                                        />
                                    </div>
                                );
                            })}
                            <p className="plan-field-help">
                                {t('admin.priceBindingHelp')}
                            </p>
                        </details>
                    )}
                </fieldset>
                <fieldset className="plan-editor-features" disabled={saving}>
                    <legend>
                        {t('admin.unlockedFeatures')}{' '}
                        <span className="plan-count">
                            {plan.features.length}
                        </span>
                    </legend>
                    <div className="plan-feature-choices">
                        {metadata?.features.map((key) => (
                            <label key={key} className="plan-feature-choice">
                                <input
                                    type="checkbox"
                                    className="workspace-choice"
                                    checked={plan.features.includes(key)}
                                    onChange={() => onToggleFeature(key)}
                                />
                                <span>
                                    {t(`admin.featureKeys.${key}`, {
                                        defaultValue: key,
                                    })}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <fieldset className="plan-editor-limits" disabled={saving}>
                    <legend>{t('admin.resourceLimits')}</legend>
                    <p id={`${prefix}-limits-help`} className="plan-field-help">
                        {t('admin.unlimitedHint')}
                    </p>
                    <div className="plan-limit-fields">
                        {metadata?.limits.map((key) => (
                            <div className="plan-field" key={key}>
                                <label htmlFor={`${prefix}-limit-${key}`}>
                                    {t(`admin.limitKeys.${key}`, {
                                        defaultValue: key,
                                    })}
                                </label>
                                <div className="plan-limit-input">
                                    <input
                                        id={`${prefix}-limit-${key}`}
                                        type="number"
                                        min="-1"
                                        dir="ltr"
                                        value={plan.limits[key] ?? 0}
                                        aria-describedby={`${prefix}-limits-help`}
                                        onChange={(event) =>
                                            onLimitChange(
                                                key,
                                                event.target.value,
                                            )
                                        }
                                    />
                                    {plan.limits[key] === -1 && (
                                        <span aria-hidden="true">∞</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </fieldset>
            </div>
            <footer className="plan-editor-footer">
                <button
                    type="submit"
                    disabled={saving}
                    className="workspace-button workspace-button-primary"
                >
                    {saving ? (
                        <LoaderCircle
                            size={17}
                            className="animate-spin"
                            aria-hidden="true"
                        />
                    ) : (
                        <Save size={17} aria-hidden="true" />
                    )}
                    {t('admin.updateBundle')}
                </button>
            </footer>
        </form>
    );
}
