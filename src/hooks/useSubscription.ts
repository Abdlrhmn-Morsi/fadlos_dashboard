import { useState, useEffect } from 'react';
import { getMySubscriptionUsage, SubscriptionUsage } from '../features/subscriptions/api/subscriptions.api';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types/user-role';
import { PlanFeature } from '../types/plan-feature';

export const useSubscription = () => {
    const { user } = useAuth();
    const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchUsage = async () => {
        if (!user || (user.role !== UserRole.STORE_OWNER && user.role !== UserRole.EMPLOYEE)) {
            setUsage(null);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const data = await getMySubscriptionUsage();
            setUsage(data);
        } catch (error) {
            console.error('Error fetching subscription usage:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsage();
    }, [user?.id]);

    const hasFeature = (feature: PlanFeature | string): boolean => {
        if (!user) return false;
        if (user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.ADMIN) return true;

        // Usage contains the current effective entitlement, including expiry and grace periods.
        if (!usage) return user?.subscription?.features?.includes(feature as string) ?? false;

        if (!Array.isArray(usage.features)) return false;
        return usage.features.includes(feature as string);
    };

    return { usage, loading, hasFeature, refreshUsage: fetchUsage };
};
