import api from '../../../services/api';

export interface Plan {
    id: string;
    name: string;
    description: string;
    currency: string;
    pricing: {
        monthly: number;
        yearly: number;
    };
    features: string[];
    limits: {
        branches: number;
        products: number;
        categories: number;
        orders_per_month: number;
        drivers: number;
        staff_accounts: number;
    };
}

export interface SubscriptionUsage {
    plan: string;
    purchasedPlan: string;
    source: 'free' | 'code' | 'paddle';
    pendingPaddleCancellation: boolean;
    status: string;
    daysUntilExpiry: number;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    isGracePeriod: boolean;
    graceDaysRemaining: number;
    gracePeriodEnd: string | null;
    features: string[];
    allAvailableFeatures: string[];
    limits: Record<string, number>;
    usage: Record<string, number>;
    paddleSubscriptionId: string | null;
}

export const getPlans = async (): Promise<Plan[]> => {
    const response = await api.get('/subscriptions/plans');
    return response.data.data.plans;
};

export const getMySubscriptionUsage = async (): Promise<SubscriptionUsage> => {
    const response = await api.get('/subscriptions/usage');
    return response.data.data || response.data;
};

export const createCheckoutSession = async (plan: string, billingCycle: 'monthly' | 'yearly'): Promise<{ checkoutUrl: string; checkoutId: string }> => {
    const response = await api.post('/subscriptions/create', { plan, billingCycle });
    return response.data.data; // Unwrap: axios.data -> backend wrapper .data -> { checkoutUrl, checkoutId }
};

export const cancelSubscription = async (): Promise<void> => {
    await api.post('/subscriptions/cancel');
};

export const syncSubscription = async (): Promise<SubscriptionUsage> => {
    await api.post('/subscriptions/sync');
    return getMySubscriptionUsage();
};

export const getBillingHistory = async (page = 1, limit = 10): Promise<{ data: any[]; meta: any }> => {
    const response = await api.get(`/subscriptions/billing-history?page=${page}&limit=${limit}`);
    return response.data;
};

export const reconcileCheckout = async (transactionId: string): Promise<void> => {
    await api.post('/subscriptions/checkout/reconcile', { transactionId });
};

export const confirmCheckout = async (
    transactionId: string,
    wait: (milliseconds: number) => Promise<void> = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<{ confirmed: boolean; usage: SubscriptionUsage }> => {
    let latestUsage: SubscriptionUsage | null = null;
    let latestError: unknown;
    // Checkout completion can precede provider subscription creation and the webhook.
    for (const delay of [0, 1000, 2000, 4000, 8000]) {
        if (delay) await wait(delay);
        try {
            await reconcileCheckout(transactionId);
        } catch (error) {
            latestError = error;
        }
        try {
            latestUsage = await getMySubscriptionUsage();
            if (latestUsage.source === 'paddle' && latestUsage.paddleSubscriptionId && latestUsage.plan !== 'free') {
                return { confirmed: true, usage: latestUsage };
            }
        } catch (error) {
            latestError = error;
        }
    }
    if (!latestUsage) throw latestError ?? new Error('Could not refresh subscription');
    return { confirmed: false, usage: latestUsage };
};
