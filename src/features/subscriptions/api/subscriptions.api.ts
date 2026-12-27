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
    source: 'free' | 'code' | 'paytabs' | 'paddle';
    provider: 'paytabs' | null;
    providerSubscriptionId: string | null;
    paymentEnvironment: 'test' | 'live' | null;
    billingEnvironment: 'test' | 'live' | null;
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
    const plans: Plan[] = response.data.data.plans;
    if (
        !Array.isArray(plans) ||
        plans.some((plan) => plan.currency !== 'EGP')
    ) {
        throw new Error('egpCatalogMigrationRequired');
    }
    return plans;
};

export const getMySubscriptionUsage = async (): Promise<SubscriptionUsage> => {
    const response = await api.get('/subscriptions/usage');
    return response.data.data || response.data;
};

export interface PaytabsCheckoutSession {
    provider: 'paytabs';
    environment: 'test' | 'live';
    checkoutId: string;
    checkoutUrl: string | null;
    status: 'creating' | 'ready' | 'completed' | 'cancelled';
    autoRenew: boolean;
    confirmed?: boolean;
}

export const createCheckoutSession = async (
    plan: string,
    billingCycle: 'monthly' | 'yearly',
): Promise<PaytabsCheckoutSession> => {
    const response = await api.post('/subscriptions/create', {
        plan,
        billingCycle,
    });
    return response.data.data;
};

export const cancelSubscription = async (): Promise<void> => {
    await api.post('/subscriptions/cancel');
};

export const syncSubscription = async (): Promise<SubscriptionUsage> => {
    await api.post('/subscriptions/sync');
    return getMySubscriptionUsage();
};

export const getBillingHistory = async (
    page = 1,
    limit = 10,
): Promise<{ data: any[]; meta: any }> => {
    const response = await api.get(
        `/subscriptions/billing-history?page=${page}&limit=${limit}`,
    );
    return response.data;
};

export const reconcileCheckout = async (
    checkoutId: string,
): Promise<PaytabsCheckoutSession> => {
    const response = await api.post('/subscriptions/checkout/reconcile', {
        checkoutId,
    });
    return response.data.data;
};

export const confirmCheckout = async (
    checkoutId: string,
    wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
        new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<{
    confirmed: boolean;
    usage: SubscriptionUsage;
    checkout: PaytabsCheckoutSession | null;
}> => {
    let latestUsage: SubscriptionUsage | null = null;
    let latestError: unknown;
    let latestReceipt: PaytabsCheckoutSession | null = null;
    for (const delay of [0, 1000, 2000, 4000, 8000]) {
        if (delay) await wait(delay);
        let receipt: PaytabsCheckoutSession | null = null;
        try {
            receipt = await reconcileCheckout(checkoutId);
            latestReceipt = receipt;
        } catch (error) {
            const status = (error as { response?: { status?: number } })
                ?.response?.status;
            if (status === 403 || status === 404 || status === 409) throw error;
            latestError = error;
        }
        try {
            latestUsage = await getMySubscriptionUsage();
            if (
                receipt?.confirmed === true &&
                receipt.checkoutId === checkoutId &&
                receipt.provider === 'paytabs' &&
                (receipt.environment === 'test' || receipt.environment === 'live') &&
                latestUsage.source === 'paytabs' &&
                latestUsage.provider === 'paytabs' &&
                latestUsage.providerSubscriptionId === checkoutId &&
                latestUsage.paymentEnvironment === receipt.environment &&
                latestUsage.billingEnvironment === receipt.environment &&
                latestUsage.plan !== 'free'
            ) {
                return {
                    confirmed: true,
                    usage: latestUsage,
                    checkout: receipt,
                };
            }
        } catch (error) {
            latestError = error;
        }
    }
    if (!latestUsage)
        throw latestError ?? new Error('Could not refresh subscription');
    return { confirmed: false, usage: latestUsage, checkout: latestReceipt };
};
