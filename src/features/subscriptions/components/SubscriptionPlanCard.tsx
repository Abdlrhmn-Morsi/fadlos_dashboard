import { Check, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Plan, SubscriptionUsage } from '../api/subscriptions.api';
import { subscriptionAction } from '../api/subscription-policy';
import PlanTierLabel from './PlanTierLabel';

interface Props {
    plan: Plan;
    usage: SubscriptionUsage | null;
    billingCycle: 'monthly' | 'yearly';
    processingId: string | null;
    confirmingCheckout: boolean;
    onSubscribe: (id: string) => void;
}

export default function SubscriptionPlanCard({
    plan,
    usage,
    billingCycle,
    processingId,
    confirmingCheckout,
    onSubscribe,
}: Props) {
    const { t } = useTranslation('subscriptions');
    const current = usage?.plan === plan.id;
    const action = subscriptionAction(usage, plan.id);
    const name = t(`plans.${plan.id}.name`, { defaultValue: plan.name });
    const busy =
        processingId === plan.id ||
        (current && plan.id !== 'free' && processingId === 'cancel');
    const price =
        billingCycle === 'yearly'
            ? Number(plan.pricing.yearly) / 12
            : Number(plan.pricing.monthly);
    return (
        <article
            className="plan-offer"
            data-plan={plan.id}
            aria-labelledby={`offer-${plan.id}`}
        >
            <div className="plan-offer-heading">
                <PlanTierLabel tier={plan.id} />
                {current && (
                    <span className="plan-current-badge">
                        <Check size={13} aria-hidden="true" />
                        {t('currentPlan')}
                    </span>
                )}
            </div>
            <h2 id={`offer-${plan.id}`}>{name}</h2>
            <p className="plan-offer-description">
                {t(`plans.${plan.id}.description`, {
                    defaultValue: plan.description,
                })}
            </p>
            <div className="plan-offer-price">
                <bdi>{price.toFixed(2).replace(/\.00$/, '')}</bdi>
                <span>
                    {plan.currency} / {t('monthly')}
                </span>
            </div>
            <p className="plan-annual-total">
                {billingCycle === 'yearly' && Number(plan.pricing.monthly) > 0
                    ? `${t('billedAnnually')} · ${plan.pricing.yearly} ${plan.currency}`
                    : '\u00a0'}
            </p>
            {plan.id === 'free' && !current ? (
                <div className="plan-default-label">{t('defaultPlan')}</div>
            ) : (
                <button
                    type="button"
                    className={`workspace-button plan-action ${action === 'cancel' ? 'is-cancel' : ''}`}
                    disabled={
                        processingId !== null ||
                        confirmingCheckout ||
                        !['checkout', 'cancel'].includes(action)
                    }
                    onClick={() => onSubscribe(plan.id)}
                >
                    {busy ? (
                        <LoaderCircle
                            size={16}
                            className="animate-spin"
                            aria-hidden="true"
                        />
                    ) : action === 'scheduled' ? (
                        <RefreshCw size={16} aria-hidden="true" />
                    ) : action === 'cancel' ? (
                        <X size={16} aria-hidden="true" />
                    ) : current ? (
                        <Check size={16} aria-hidden="true" />
                    ) : null}
                    {action === 'scheduled'
                        ? t(
                              usage?.source === 'paytabs'
                                  ? 'paidUntilPeriodEnd'
                                  : 'cancellationScheduled',
                          )
                        : action === 'cancel'
                          ? t('cancelSubscription')
                          : current && plan.id === 'free'
                            ? t('currentPlan')
                            : t('getPlan', { name })}
                </button>
            )}
        </article>
    );
}
