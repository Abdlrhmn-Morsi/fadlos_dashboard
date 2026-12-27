import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PlanTierLabel from './PlanTierLabel';
import { isStorePlan } from '../plan-tier';
import '../../../styles/plans.css';

export default function StorePlanBadge({
    plan,
    canManage,
}: {
    plan: string;
    canManage: boolean;
}) {
    const { t } = useTranslation(['dashboard', 'subscriptions']);
    if (!isStorePlan(plan)) return null;

    const name = t(`dashboard:plans.${plan.toUpperCase()}`);
    const label = `${t('subscriptions:currentPlan')}: ${name}`;
    const content = (
        <>
            <span className="sr-only">{t('subscriptions:currentPlan')}: </span>
            <PlanTierLabel tier={plan} />
            <span>{name}</span>
        </>
    );

    return canManage ? (
        <Link to="/subscription" className="dashboard-plan-badge" data-plan={plan} title={label}>
            {content}
        </Link>
    ) : (
        <span className="dashboard-plan-badge" data-plan={plan} title={label}>
            {content}
        </span>
    );
}
