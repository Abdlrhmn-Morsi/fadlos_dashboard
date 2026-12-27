export const isStorePlan = (plan?: string): plan is 'free' | 'pro' | 'premium' =>
    plan === 'free' || plan === 'pro' || plan === 'premium';
