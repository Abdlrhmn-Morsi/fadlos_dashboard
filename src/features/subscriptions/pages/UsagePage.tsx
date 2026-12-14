import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    Package,
    MapPin,
    Layers,
    Truck,
    Users,
    ShoppingBag,
    BarChart3,
    ArrowUpRight,
    Infinity,
    Check,
    Lock,
    AlertCircle,
} from 'lucide-react';
import { getMySubscriptionUsage, SubscriptionUsage } from '../api/subscriptions.api';
import { useLanguage } from '../../../contexts/LanguageContext';
import PlanTierLabel from '../components/PlanTierLabel';
import '../../../styles/plans.css';

const RESOURCE_ICONS: Record<string, React.ElementType> = {
    branches: MapPin,
    products: Package,
    orders_per_month: ShoppingBag,
    drivers: Truck,
    staff_accounts: Users,
    categories: Layers,
    promotion_ads_per_month: BarChart3,
};

const UsagePage: React.FC = () => {
    const { t } = useTranslation(['subscriptions', 'common']);
    const { isRTL } = useLanguage();
    const [data, setData] = useState<SubscriptionUsage | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        let active = true;
        const load = async () => {
            setLoading(true);
            setFailed(false);
            try {
                const result = await getMySubscriptionUsage();
                if (active) setData(result);
            } catch (err) {
                console.error('Failed to load usage data', err);
                if (active) setFailed(true);
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => {
            active = false;
        };
    }, [retry]);
    const number = (value: number) =>
        Number(value || 0).toLocaleString(isRTL ? 'ar-EG' : 'en-US', { numberingSystem: 'latn' });
    if (loading && !data) return <LoadingSkeleton />;
    const planKey = data?.plan?.toLowerCase() || 'free';
    const resources = Object.entries(data?.limits || {}).filter(([key]) => RESOURCE_ICONS[key]);
    return (
        <div className="workspace-page operations-page usage-page">
            <header className="operations-heading">
                <div>
                    <p className="operations-eyebrow">{t('usage.subscriptionEyebrow')}</p>
                    <h1 className="workspace-page-title">{t('usage.title')}</h1>
                    <p>{t('usage.description')}</p>
                </div>
            </header>
            {failed && (
                <div className="operations-error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <p>{t('usage.loadFailed')}</p>
                    <button type="button" onClick={() => setRetry((v) => v + 1)}>
                        {t('usage.retry')}
                    </button>
                </div>
            )}
            {!failed && data && (
                <>
                    <section className="workspace-panel usage-summary" data-plan={planKey}>
                        <div className="usage-plan-identity">
                            <PlanTierLabel tier={planKey} />
                            <div>
                                <p>{t('usage.currentPlan')}</p>
                                <h2>{t(`plans.${planKey}.name`, { defaultValue: data.plan })}</h2>
                                {data.purchasedPlan && data.purchasedPlan !== data.plan && (
                                    <small>
                                        {t('usage.purchasedPlan')}:{' '}
                                        {t(`plans.${data.purchasedPlan.toLowerCase()}.name`, {
                                            defaultValue: data.purchasedPlan,
                                        })}
                                    </small>
                                )}
                            </div>
                        </div>
                        <Link
                            to="/subscription"
                            className="workspace-button workspace-button-secondary"
                        >
                            {t(planKey === 'premium' ? 'usage.viewPlans' : 'usage.upgradeForMore')}
                            <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                    </section>
                    <section className="workspace-panel usage-resources" aria-busy={loading}>
                        <div className="operations-section-heading">
                            <div>
                                <h2>{t('usage.resourceUsage')}</h2>
                                <p>{t('usage.resourcesHelp')}</p>
                            </div>
                        </div>
                        <ul>
                            {resources.map(([key, limit]) => {
                                const Icon = RESOURCE_ICONS[key];
                                const used = Math.max(0, Number(data.usage?.[key]) || 0);
                                const unlimited = limit === -1;
                                const percentage = limit > 0 ? (used / limit) * 100 : 0;
                                const atLimit = !unlimited && (limit === 0 || used >= limit);
                                const nearLimit = !atLimit && !unlimited && percentage >= 80;
                                const status = unlimited
                                    ? 'unlimited'
                                    : limit === 0
                                      ? 'notIncluded'
                                      : used > limit
                                        ? 'overLimit'
                                        : atLimit
                                          ? 'limitReached'
                                          : nearLimit
                                            ? 'nearLimit'
                                            : 'available';
                                const label = t(`admin.limitKeys.${key}`, { defaultValue: key });
                                return (
                                    <li
                                        key={key}
                                        className={`usage-resource ${atLimit ? 'is-at-limit' : nearLimit ? 'is-near-limit' : ''}`}
                                    >
                                        <div className="usage-resource-name">
                                            <Icon size={18} aria-hidden="true" />
                                            <div>
                                                <h3>{label}</h3>
                                                <p>
                                                    {t(
                                                        key === 'orders_per_month' ||
                                                            key === 'promotion_ads_per_month'
                                                            ? 'usage.thisMonth'
                                                            : 'usage.currentUsage',
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="usage-resource-quantity" dir="ltr">
                                            <strong>{number(used)}</strong>
                                            <span>
                                                {unlimited ? (
                                                    <Infinity size={15} aria-hidden="true" />
                                                ) : (
                                                    <>/ {number(limit)}</>
                                                )}
                                            </span>
                                        </div>
                                        <div className="usage-resource-capacity">
                                            {!unlimited && limit > 0 ? (
                                                <>
                                                    <progress
                                                        value={Math.min(used, limit)}
                                                        max={limit}
                                                        aria-label={label}
                                                        aria-valuetext={t('usage.usedOf', {
                                                            used: number(used),
                                                            limit: number(limit),
                                                        })}
                                                    />
                                                    <small>
                                                        {t('usage.remaining', {
                                                            count: Math.max(0, limit - used),
                                                        })}
                                                    </small>
                                                </>
                                            ) : (
                                                <p>
                                                    {t(
                                                        unlimited
                                                            ? 'usage.noCap'
                                                            : 'usage.notIncludedHelp',
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                        <span
                                            className={`operations-badge ${atLimit ? 'is-danger' : nearLimit ? 'is-warning' : unlimited ? 'is-success' : ''}`}
                                        >
                                            {t(`usage.${status}`)}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                        {!resources.length && (
                            <p className="operations-empty">{t('common:noData')}</p>
                        )}
                    </section>
                    <section className="workspace-panel usage-features">
                        <div className="operations-section-heading">
                            <div>
                                <h2>{t('usage.unlockedFeatures')}</h2>
                                <p>{t('usage.featuresHelp')}</p>
                            </div>
                        </div>
                        <ul>
                            {(data.allAvailableFeatures || []).map((feature) => {
                                const included = data.features?.includes(feature);
                                return (
                                    <li key={feature}>
                                        <span
                                            className={
                                                included
                                                    ? 'usage-feature-check'
                                                    : 'usage-feature-lock'
                                            }
                                        >
                                            {included ? (
                                                <Check size={16} aria-hidden="true" />
                                            ) : (
                                                <Lock size={15} aria-hidden="true" />
                                            )}
                                        </span>
                                        <span>
                                            {t(`admin.featureKeys.${feature}`, {
                                                defaultValue: feature,
                                            })}
                                        </span>
                                        <small>
                                            {t(included ? 'usage.included' : 'usage.notIncluded')}
                                        </small>
                                    </li>
                                );
                            })}
                        </ul>
                        {!data.allAvailableFeatures?.length && (
                            <p className="operations-empty">{t('common:noData')}</p>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};
export default UsagePage;
