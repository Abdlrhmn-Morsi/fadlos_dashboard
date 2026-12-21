/** Old dispatch rows have no reason code or order reference; never invent either. */
const legacyReasons: Record<string, string> = {
    'No eligible driver matched this order. Check coverage, readiness and capacity.': 'availability',
    'A driver response was not received before the deadline.': 'timeout',
    'Assignment expired or driver is no longer eligible.': 'assignment',
    'Pickup cutoff reached. Review ready bags and any delayed orders.': 'pickup',
    'The pickup window has passed. Review the food before continuing.': 'pickup',
    'No driver accepted before the search ended. Search again or choose a driver.': 'searchEnded',
    'The available drivers declined this order. Search again or choose a driver.': 'declined',
    'Saved destination area must be corrected before automatic dispatch.': 'area',
    'Set a preparation time before searching for a driver.': 'preparation',
};
export function dispatchNotificationContent<T extends { message: string; data?: { type?: string; code?: string } }>(notice: T, t: (key: string) => string): T {
    const key = notice.data?.type === 'DISPATCH_EXCEPTION' && !notice.data.code ? legacyReasons[notice.message] : null;
    if (!key) return notice;
    const title = t(`common:dispatchAlerts.${key}.title`);
    const message = t(`common:dispatchAlerts.${key}.body`);
    return { ...notice, title, titleAr: title, message, messageAr: message };
}
