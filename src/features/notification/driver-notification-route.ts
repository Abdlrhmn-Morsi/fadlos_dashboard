import { isUuid } from './push/push-policy';
export function driverNotificationRoute(
    notification: { type?: string; data?: Record<string, unknown> },
    canViewDrivers: boolean,
): string | null {
    if (
        !canViewDrivers ||
        notification.type !== 'hiring' ||
        notification.data?.type !== 'driver_resignation'
    )
        return null;
    return isUuid(notification.data.deliveryId)
        ? `/delivery-drivers/${notification.data.deliveryId}`
        : '/delivery-drivers?mainTab=my-drivers&tab=resignations';
}

/** Dispatch events always open a fixed internal workspace, with the existing assignment grant. */
export function dispatchNotificationRoute(notification: { type?: string; data?: Record<string, unknown> }, canAssign: boolean): string | null {
    const type = notification.data?.type || notification.data?.actionType || notification.type;
    return canAssign && ['DISPATCH_OFFER', 'DISPATCH_TRIP_UPDATE', 'DISPATCH_EXCEPTION'].includes(String(type)) ? '/orders/dispatch' : null;
}
