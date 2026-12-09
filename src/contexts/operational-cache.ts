/** Related read models must be refetched after an order/driver lifecycle mutation. */
export function invalidateOrderCycleCaches(
    invalidate: (keys: string | string[]) => void,
    orderIds: readonly string[] = [],
): void {
    invalidate([
        'delivery_drivers',
        'dashboard-stats',
        'analytics-stats',
        'clients',
        'orders',
        'order-status-counts',
        ...orderIds.map(id => `order-${id}`),
    ]);
}
