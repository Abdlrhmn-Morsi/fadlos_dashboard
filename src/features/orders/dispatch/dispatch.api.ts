import api from '../../../services/api';

export interface DispatchSettings {
    enabled: boolean; configured: boolean;
    offerTimeoutSeconds: number | null; ackTimeoutSeconds: number | null;
    additionTimeoutSeconds: number | null; defaultPrepMinutes: number | null;
    pickupGraceMinutes: number | null; maxFoodHoldMinutes: number | null;
    maxAttempts: number; searchWindowMinutes: number; capacity: number;
}
export type TimingKey = 'offerTimeoutSeconds' | 'ackTimeoutSeconds' | 'additionTimeoutSeconds' | 'defaultPrepMinutes' | 'pickupGraceMinutes' | 'maxFoodHoldMinutes' | 'searchWindowMinutes';
export type SettingsDraft = Record<TimingKey, string> & { enabled: boolean };
export interface TripOrder {
    orderId: string; orderNumber: string; status: string; ready: boolean;
    collected: boolean; excluded: boolean; townName?: string; placeName?: string;
    cashToCollect: number;
}
export interface DispatchTrip {
    id: string; version: number; state: 'reserved' | 'pickup_open' | 'delivering' | 'closed';
    driverType: 'FREELANCER' | 'STORE_DRIVER'; acknowledged: boolean;
    orderIds?: string[];
    responseDeadline: string | null; pickupCutoff: string; capacity: number;
    canPickup: boolean; canAcceptAdditions: boolean; exception: string | null;
    driver: { id: string; name: string; avatarUrl?: string };
    branch: { id: string; name: string; nameAr?: string; address?: string };
    orders: TripOrder[];
    totals: { cashToCollect: number; earnings: number; commission: number; deliveryFee: number; total: number };
}
export interface DispatchException { id: string; orderId: string | null; tripId: string | null; code: string; message: string; createdAt: string; resolvedAt: string | null; matching?: OrderDispatchStatus | null }
export interface DispatchWorkspace {
    trips: DispatchTrip[]; exceptions: DispatchException[]; settings: DispatchSettings;
    metrics: { activeTrips: number; pendingOffers: number; exceptions: number };
}
export interface DispatchPage { data: DispatchWorkspace; meta?: { totalPages?: number; page?: number } }
export interface DispatchPreparationResult { orderId: string; status: 'preparing'; estimatedReadyTime: string }
export interface PreparationEstimate { suggestedMinutes: number | null; source: 'store' | 'branch' | 'products' | 'remaining' | 'unconfigured'; currentReadyAt: string | null }
export type OrderDispatchState = 'off' | 'unconfigured' | 'waiting_preparation' | 'searching' | 'retrying' | 'awaiting_response' | 'awaiting_ack' | 'assigned' | 'picked_up' | 'needs_attention' | 'complete';
export interface OrderDispatchStatus {
    canUpdatePreparation?: boolean; canPrepareFreshFood?: boolean;
    orderId: string; orderStatus: string; state: OrderDispatchState; reason: string | null;
    enabled: boolean; configured: boolean; tripId: string | null; deliveryId: string | null;
    responseDeadline: string | null; retryAt: string | null; canChooseDriver: boolean;
    canSearchAgain: boolean; searchStartedAt: string | null; searchDeadline: string | null; attempts: number;
}
export interface DispatchOrderAssignment {
    status?: string;
    deliveryId?: string | null;
    dispatchTripId?: string | null;
    dispatch?: { assigned: boolean; pickedUp: boolean; phase: 'reserved' | 'pickup_open' | 'delivering' | 'closed' };
}
export interface DispatchDriverIdentity { id: string; name: string | null; avatarUrl: string | null; driverType: string }
export interface DispatchAttempt {
    id: string; tripId: string; kind: string; driver: DispatchDriverIdentity | null; driverType: string;
    outcome: string; offeredAt: string; deadline: string | null; respondedAt: string | null;
    current: boolean; problem: string | null; released: boolean;
}
export interface DispatchSearchActivity {
    kind: 'queued' | 'awaiting_response' | 'candidate_ready' | 'cooldown' | 'waiting_new_driver' | 'waiting_availability';
    eligibleDrivers: number; cooldownDrivers: number; exhaustedDrivers: number;
    nextEligibleAt: string | null; nextCheckAt: string | null;
}
export interface DispatchOrderTimeline {
    searchActivity?: DispatchSearchActivity | null;
    orderId: string; orderNumber: string; orderStatus: string; createdAt?: string;
    customer?: { id: string | null; name: string | null; avatarUrl: string | null } | null;
    branch: { id: string; name: string; nameAr?: string } | null;
    destination: { town: string | null; townAr: string | null; place: string | null; placeAr: string | null };
    matching: OrderDispatchStatus; attempts: DispatchAttempt[];
    currentDriver: DispatchDriverIdentity | null; nextCandidate: DispatchDriverIdentity | null;
    pickupCutoff: string | null; pickupOverdue: boolean;
    searchEndedAt: string | null;
    estimatedReadyAt: string | null; pickedUpAt: string | null;
}
export interface DispatchTimelinePage {
    data: { orders: DispatchOrderTimeline[]; settings: DispatchSettings; serverNow: string };
    meta: { page: number; limit?: number; total: number; totalPages: number };
}
export interface DispatchTimelineQuery {
    page?: number; status?: 'active' | 'history'; search?: string;
    orderStatus?: string; createdFrom?: string; createdTo?: string;
}
const payload = <T,>(body: T | { data: T }): T => body && typeof body === 'object' && 'data' in body ? body.data : body;
export const dispatchApi = {
    orderTimeline: async (query: DispatchTimelineQuery = {}, signal?: AbortSignal): Promise<DispatchTimelinePage> => {
        const body = (await api.get('/dispatch/store/orders', { params: { ...query, page: query.page ?? 1, status: query.status ?? 'active' }, signal })).data;
        return { data: payload<DispatchTimelinePage['data']>(body), meta: body.meta };
    },
    orderStatus: async (id: string, signal?: AbortSignal) => payload<OrderDispatchStatus>((await api.get(`/dispatch/store/orders/${encodeURIComponent(id)}/status`, { signal })).data),
    settings: async () => payload<DispatchSettings>((await api.get('/dispatch/store/settings')).data),
    saveSettings: async (settings: Partial<Omit<DispatchSettings, 'configured' | 'capacity'>>) => payload<DispatchSettings>((await api.patch('/dispatch/store/settings', settings)).data),
    trips: async (page = 1, status = 'active'): Promise<DispatchPage> => {
        const body = (await api.get('/dispatch/store/trips', { params: { page, limit: 20, status } })).data;
        return { data: payload<DispatchWorkspace>(body), meta: body.meta };
    },
    prepare: async (id: string, minutes: number) => payload<DispatchPreparationResult>((await api.post(`/dispatch/store/orders/${encodeURIComponent(id)}/prepare`, { minutes })).data),
    preparationEstimate: async (id: string) => payload<PreparationEstimate>((await api.get(`/dispatch/store/orders/${encodeURIComponent(id)}/preparation-estimate`)).data),
    reprepare: async (id: string, minutes: number, reason: string) => payload<DispatchPreparationResult>((await api.post(`/dispatch/store/orders/${encodeURIComponent(id)}/retry`, { minutes, reason: reason.trim() })).data),
    searchAgain: async (id: string, searchStartedAt: string | null) => payload<OrderDispatchStatus>((await api.post(`/dispatch/store/orders/${encodeURIComponent(id)}/search-again`, { searchStartedAt })).data),
    reviewProposal: async (orderIds: string[], deliveryId: string) => payload<{ declinedOrderIds: string[]; retryAt: string }>((await api.post('/dispatch/store/proposals/review', { orderIds, deliveryId })).data),
    propose: (orderIds: string[], deliveryId: string, declinedOrderIds: string[] = []) => api.post('/dispatch/store/proposals', { orderIds, deliveryId, ...(declinedOrderIds.length ? { declinedOrderIds } : {}) }),
    retry: (id: string, version: number, reason: string) => api.post(`/dispatch/store/trips/${encodeURIComponent(id)}/retry`, { version, reason }),
    match: () => api.post('/dispatch/store/match'),
};

/** Recheck server policy at the mutation boundary; an unreadable policy never falls back. */
export async function proposeStoreOrders(orderIds: string[], deliveryId: string, legacyAssign: (ids: string[], driver: string) => Promise<unknown>, declinedOrderIds: string[] = []): Promise<boolean> {
    const policy = await dispatchApi.settings();
    if (policy.enabled) await dispatchApi.propose(orderIds, deliveryId, declinedOrderIds);
    else await legacyAssign(orderIds, deliveryId);
    return policy.enabled;
}
