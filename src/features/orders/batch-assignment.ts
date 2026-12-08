export interface BatchAddress {
    townEnName?: string;
    townArName?: string;
    placeEnName?: string;
    placeArName?: string;
    addressDetails?: string;
    phone?: string;
    email?: string;
}
export interface BatchOrder {
    id: string;
    orderNumber?: string;
    status: string;
    createdAt: string;
    subtotal?: number | string;
    deliveryFee?: number | string;
    total: number | string;
    deliveryAddress?: BatchAddress | string | null;
    client?: { name?: string; profileImage?: string };
    clientInfo?: { name?: string; profileImage?: string };
    branch?: {
        town?: { arName?: string; enName?: string };
        place?: { arName?: string; enName?: string };
    };
    items?: {
        id: string;
        quantity: number;
        price?: number | string;
        productName?: string;
        product?: { name?: string; nameAr?: string; coverImage?: string };
    }[];
}
export interface BatchDriver {
    id: string;
    name: string;
    avatarUrl?: string;
    activeOrdersCount?: number;
    todayOrdersCount?: number;
    isBusy?: boolean;
    isOverLimit?: boolean;
}
export interface BatchMeta {
    total: number;
    totalPages: number;
    page?: number;
    limit?: number;
}
export const preparationStages = [
    'pending',
    'confirmed',
    'preparing',
    'ready',
] as const;

export function parseBatchAddress(
    value: BatchOrder['deliveryAddress'],
): BatchAddress | null {
    if (!value) return null;
    try {
        const address = typeof value === 'string' ? JSON.parse(value) : value;
        return address && typeof address === 'object' && !Array.isArray(address)
            ? address
            : null;
    } catch {
        return null;
    }
}

export function nextPreparationStage(status: string) {
    const index = preparationStages.findIndex(
        (stage) => stage === status.toLowerCase(),
    );
    return index >= 0 && index < preparationStages.length - 1
        ? preparationStages[index + 1]
        : null;
}

export function toggleVisibleOrders(selected: string[], visible: string[]) {
    if (!visible.length) return selected;
    return visible.every((id) => selected.includes(id))
        ? selected.filter((id) => !visible.includes(id))
        : [...new Set([...selected, ...visible])];
}
