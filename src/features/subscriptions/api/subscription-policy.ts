import type { SubscriptionUsage } from './subscriptions.api';

export const subscriptionAction = (
    usage: SubscriptionUsage | null,
    plan: string,
) => {
    if (!usage) return 'blocked';
    if (
        usage.pendingPaddleCancellation ||
        usage.source === 'paddle' ||
        usage.paddleSubscriptionId
    )
        return 'legacy';
    const hasPaidAccess = usage.source === 'paytabs' && usage.plan !== 'free';
    const hasCodeAccess = usage.source === 'code' && usage.plan !== 'free';
    if (hasPaidAccess || hasCodeAccess) {
        if (plan !== usage.purchasedPlan) return 'blocked';
        if (usage.cancelAtPeriodEnd) return 'scheduled';
        return 'cancel';
    }
    // An expired agreement must still be cancelled before another checkout.
    if (
        usage.source === 'paytabs' &&
        usage.providerSubscriptionId &&
        !usage.cancelAtPeriodEnd &&
        usage.status !== 'cancelled'
    ) {
        return plan === usage.purchasedPlan ? 'cancel' : 'blocked';
    }
    return plan === 'free' ? 'current' : 'checkout';
};
