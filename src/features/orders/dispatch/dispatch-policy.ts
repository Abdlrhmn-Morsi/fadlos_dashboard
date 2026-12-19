import type { DispatchOrderAssignment, DispatchSettings, DispatchTrip, SettingsDraft, TimingKey } from './dispatch.api';

export function isDispatchReservation(order: DispatchOrderAssignment | null | undefined): boolean {
    return !!order && !['delivered', 'returned', 'cancelled'].includes(order.status || '') && order.dispatch?.phase !== 'closed' && !order.deliveryId && !!(order.dispatchTripId || order.dispatch?.phase === 'reserved');
}

export const timingFields: { key: TimingKey; min: number; max: number }[] = [
    { key: 'offerTimeoutSeconds', min: 15, max: 300 },
    { key: 'ackTimeoutSeconds', min: 15, max: 300 },
    { key: 'additionTimeoutSeconds', min: 15, max: 300 },
    { key: 'defaultPrepMinutes', min: 1, max: 240 },
    { key: 'pickupGraceMinutes', min: 1, max: 60 },
    { key: 'maxFoodHoldMinutes', min: 1, max: 60 },
    { key: 'searchWindowMinutes', min: 1, max: 30 },
];
export function settingsDraft(value: DispatchSettings): SettingsDraft {
    return Object.fromEntries([['enabled', value.enabled], ...timingFields.map(({ key }) => [key, value[key] == null ? '' : String(value[key])])]) as SettingsDraft;
}
export function validSettings(draft: SettingsDraft): boolean {
    return timingFields.every(({ key, min, max }) => draft[key].trim() !== '' && Number.isInteger(Number(draft[key])) && Number(draft[key]) >= min && Number(draft[key]) <= max);
}
export function retryAllowed(trip: DispatchTrip): boolean {
    return (trip.state === 'reserved' || trip.state === 'pickup_open') && !trip.orders.some(order => order.collected);
}

/** Closed means inactive, not necessarily accepted, collected or delivered. */
export function closedTripOutcome(trip: DispatchTrip): 'notAccepted' | 'notAcknowledged' | 'delivered' | 'closed' {
    if (trip.state !== 'closed') return 'closed';
    const collected = trip.orders.some(order => order.collected);
    if (!trip.acknowledged && !collected) return trip.driverType === 'STORE_DRIVER' ? 'notAcknowledged' : 'notAccepted';
    const completeRoster = !!trip.orderIds?.length && trip.orderIds.length === trip.orders.length && trip.orderIds.every(id => trip.orders.some(order => order.orderId === id));
    if (trip.acknowledged && completeRoster && trip.orders.every(order => order.collected && order.status === 'delivered')) return 'delivered';
    return 'closed';
}
