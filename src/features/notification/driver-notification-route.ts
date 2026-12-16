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
