import { Check, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import type { Plan } from '../api/subscriptions.api';
import { PlanFeature } from '../../../types/plan-feature';

const resources = [
    'branches',
    'products',
    'orders_per_month',
    'drivers',
    'staff_accounts',
    'categories',
] as const;

export default function PlanComparison({ plans }: { plans: Plan[] }) {
    const { t } = useTranslation('subscriptions');
    const features = [
        ...new Set(
            plans.flatMap((plan) =>
                plan.features.filter(
                    (feature) => !feature.startsWith('limit:'),
                ),
            ),
        ),
    ];
    const promotions = plans.map((plan) =>
        plan.features.some((feature) =>
            [
                PlanFeature.STORE_CLIENTS_MANAGEMENT,
                PlanFeature.STORE_FOLLOWERS_MANAGEMENT,
            ].includes(feature as PlanFeature),
        )
            ? plan.features
                  .find((feature) =>
                      feature.startsWith('limit:promotion_ads_per_month:'),
                  )
                  ?.split(':')[2]
            : undefined,
    );
    const limit = (value: number | string | undefined) =>
        value === -1 || value === 'unlimited' ? t('unlimited') : (value ?? '—');
    return (
        <section className="plan-comparison">
            <div className="plan-section-heading">
                <h2 id="plan-comparison-title">{t('comparison.title')}</h2>
                <p>{t('comparison.description')}</p>
            </div>
            <WorkspaceTableScroll
                className="plan-comparison-scroll"
                aria-label={t('comparison.title')}
            >
                <table className="plan-comparison-table">
                    <caption className="sr-only">
                        {t('comparison.description')}
                    </caption>
                    <thead>
                        <tr>
                            <th scope="col">{t('comparison.benefit')}</th>
                            {plans.map((plan) => (
                                <th
                                    scope="col"
                                    key={plan.id}
                                    data-plan={plan.id}
                                >
                                    <span className="plan-comparison-name">
                                        {t(`plans.${plan.id}.name`, {
                                            defaultValue: plan.name,
                                        })}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {resources.map((key) => (
                            <tr key={key}>
                                <th scope="row">
                                    {t(`admin.limitKeys.${key}`)}
                                </th>
                                {plans.map((plan) => (
                                    <td key={plan.id}>
                                        {limit(plan.limits[key])}
                                    </td>
                                ))}
                            </tr>
                        ))}
                        {promotions.some(Boolean) && (
                            <tr>
                                <th scope="row">
                                    {t(
                                        'admin.limitKeys.promotion_ads_per_month',
                                    )}
                                </th>
                                {promotions.map((value, index) => (
                                    <td key={plans[index].id}>
                                        {limit(value)}
                                    </td>
                                ))}
                            </tr>
                        )}
                        {features.map((feature) => (
                            <tr key={feature}>
                                <th scope="row">
                                    {t(`features.${feature}`, {
                                        defaultValue: feature,
                                    })}
                                </th>
                                {plans.map((plan) => (
                                    <td key={plan.id}>
                                        {plan.features.includes(feature) ? (
                                            <span className="plan-feature-value">
                                                <Check
                                                    size={17}
                                                    aria-hidden="true"
                                                />
                                                <span className="sr-only">
                                                    {t('comparison.included')}
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="plan-feature-missing">
                                                <Minus
                                                    size={16}
                                                    aria-hidden="true"
                                                />
                                                <span className="sr-only">
                                                    {t(
                                                        'comparison.notIncluded',
                                                    )}
                                                </span>
                                            </span>
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </WorkspaceTableScroll>
        </section>
    );
}
