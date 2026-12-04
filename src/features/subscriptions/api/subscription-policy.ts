import type { SubscriptionUsage } from './subscriptions.api';

export const subscriptionAction = (usage: SubscriptionUsage | null, plan: string) => {
    if (!usage) return 'blocked';
    if (usage.pendingPaddleCancellation) return 'pending';
    const hasPaidSubscription = Boolean(usage.paddleSubscriptionId) && usage.status !== 'cancelled';
    const hasCodeAccess = usage.source === 'code' && usage.plan !== 'free';
    if (hasPaidSubscription || hasCodeAccess) {
        if (plan !== usage.purchasedPlan) return 'blocked';
        return usage.cancelAtPeriodEnd ? 'scheduled' : 'cancel';
    }
    return plan === 'free' ? 'current' : 'checkout';
};
