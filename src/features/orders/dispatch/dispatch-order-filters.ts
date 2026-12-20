export interface DispatchOrderFilters {
    page: number; status: 'active' | 'history';
    search: string; orderStatus: string; placedOn: string;
}
export function defaultOrderFilters(today = new Date()): DispatchOrderFilters {
    const placedOn = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    return { page: 1, status: 'active', search: '', orderStatus: '', placedOn };
}
export const openOrderStatuses = ['confirmed', 'preparing', 'ready', 'driver_assigned', 'out_for_delivery'];
export const historyOrderStatuses = ['delivered', 'cancelled', 'returned'];

/** Calendar boundaries use the browser's local day, including DST and month changes. */
export function orderDateRange(day: string): { createdFrom?: string; createdTo?: string } {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return {};
    const [year, month, date] = day.split('-').map(Number);
    const start = new Date(year, month - 1, date);
    if (start.getFullYear() !== year || start.getMonth() !== month - 1 || start.getDate() !== date) return {};
    return { createdFrom: start.toISOString(), createdTo: new Date(year, month - 1, date + 1).toISOString() };
}
export function timelineQuery(filters: DispatchOrderFilters) {
    return {
        page: filters.page, status: filters.status,
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
        ...(filters.orderStatus ? { orderStatus: filters.orderStatus } : {}),
        ...orderDateRange(filters.placedOn),
    };
}
