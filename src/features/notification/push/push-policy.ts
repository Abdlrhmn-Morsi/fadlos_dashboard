/** Private pushes carry only routing hints. The inbox API remains authoritative. */
export interface PushReceipt {
    userId: string;
    installationId: string;
    bindingId: string;
    locale: string;
    syncedAt: number;
}
export const isUuid = (value: unknown): value is string =>
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
    );

export function belongsToAccount(
    userId: string | undefined,
    receipt: PushReceipt | null,
    data?: Record<string, string>,
): boolean {
    return (
        !!userId &&
        !!receipt &&
        isUuid(receipt.bindingId) &&
        receipt.userId === userId &&
        data?.recipientId === userId &&
        data?.bindingId === receipt.bindingId &&
        isUuid(data?.eventId)
    );
}

/** Opens a known route; no payload URL is ever used as a navigation target. */
export function pushDestination(data?: Record<string, string>): string {
    if (['DISPATCH_OFFER', 'DISPATCH_TRIP_UPDATE', 'DISPATCH_EXCEPTION'].includes(data?.type || data?.actionType || '')) return '/orders/dispatch';
    return data?.isOrder === 'true' && isUuid(data.orderId)
        ? `/orders/${data.orderId}`
        : '/notifications';
}
