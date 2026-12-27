import apiService from '../../../services/api.service';

export interface Plan {
    id: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    currency: string;
    features: string[];
    limits: Record<string, number>;
}

export interface PlanMetadata {
    features: string[];
    limits: string[];
}

export const getAdminPlans = async (): Promise<Plan[]> => {
    const plans = await apiService.get<Plan[]>('/admin/plans');
    if (!Array.isArray(plans) || plans.some((plan) => plan.currency !== 'EGP'))
        throw new Error('egpCatalogMigrationRequired');
    return plans;
};

export type PlanUpdate = Partial<
    Pick<
        Plan,
        'priceMonthly' | 'priceYearly' | 'currency' | 'features' | 'limits'
    >
>;

export const getPlanUpdate = (plan: Plan, original?: Plan): PlanUpdate => {
    const fields = [
        'priceMonthly',
        'priceYearly',
        'currency',
        'features',
        'limits',
    ] as const;
    return Object.fromEntries(
        fields
            .filter((field) => {
                if (plan[field] === null || plan[field] === undefined)
                    return false;
                if (!original) return true;
                if (field === 'priceMonthly' || field === 'priceYearly') {
                    return Number(plan[field]) !== Number(original[field]);
                }
                return (
                    JSON.stringify(plan[field]) !==
                    JSON.stringify(original[field])
                );
            })
            .map((field) => [field, plan[field]]),
    );
};

export const updateAdminPlan = async (
    id: string,
    data: PlanUpdate,
): Promise<Plan> => {
    if (data.currency !== undefined && data.currency !== 'EGP')
        throw new Error('egpSubscriptionCatalogRequired');
    const editableFields = [
        'priceMonthly',
        'priceYearly',
        'currency',
        'features',
        'limits',
    ];
    const payload = Object.fromEntries(
        Object.entries(data).filter(
            ([key, value]) =>
                editableFields.includes(key) &&
                value !== undefined &&
                value !== null,
        ),
    );
    return apiService.patch(`/admin/plans/${id}`, payload);
};

export const getPlanMetadata = async (): Promise<PlanMetadata> => {
    return apiService.get('/admin/plans/metadata');
};
