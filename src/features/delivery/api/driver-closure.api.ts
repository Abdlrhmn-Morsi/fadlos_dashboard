import apiService from '../../../services/api.service';
import api from '../../../services/api';

export interface DriverClosureCase {
    id: string; kind: 'CLOSURE' | 'CONTROL' | 'REGISTRATION';
    status: 'OPEN' | 'ACTION_REQUIRED' | 'READY' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED' | 'DECLINED';
    version: number; reason: string; ownershipVerified: boolean;
    responseDueAt: string; reviewDueAt: string; respondedAt: string | null; reviewedAt: string | null;
    completedAt: string | null; createdAt: string; deliveryId: string; userId?: string;
}
export interface ClosureBlockers {
    activeOrders: number; unsettledCollections: number; pendingSettlements: number;
    ownershipRequired: boolean; policyRequired: boolean;
}
export interface DriverClosureDetail extends DriverClosureCase {
    creationOrigin: string; identityVersion: string; blockers: ClosureBlockers;
    responses: { storeId: string; reason: string; updatedAt: string }[];
    evidence: { id: string; category: string; expiresAt: string; purgedAt: string | null }[];
}
export type ReviewAction = 'respond' | 'ready' | 'decline' | 'approveControl' | 'clearRegistration';
export interface EvidenceHold { id: string; createdBy: string; approvedBy: string | null; releasedAt: string | null; reviewAt: string; reason: string }
export interface EvidenceView { id: string; category: string; expiresAt: string; payload: Record<string, unknown>; holds?: EvidenceHold[] }
const root = '/driver-closure';
export const listClosureCases = (platform: boolean, page = 1) => apiService.get<DriverClosureCase[]>(`${root}/${platform ? 'admin' : 'store'}/cases?page=${page}`);
export const closureCaseDetail = (id: string) => apiService.get<DriverClosureDetail>(`${root}/admin/cases/${id}`);
export const respondToClosure = (id: string, reason: string) => apiService.post(`${root}/store/cases/${id}/response`, { reason });
export const reviewClosure = (id: string, body: { version: number; action: ReviewAction; reason: string; currentPassword: string; verificationReference?: string; identityVersion?: string }) =>
    apiService.post<DriverClosureCase>(`${root}/admin/cases/${id}/review`, body);
export const finalizeClosure = (id: string, body: { version: number; currentPassword: string; reason: string }) =>
    apiService.post(`${root}/admin/cases/${id}/finalize`, body);
export const viewClosureEvidence = (id: string, body: { reason: string; currentPassword: string }) =>
    apiService.post<EvidenceView>(`${root}/admin/evidence/${id}/view`, body);
export const viewClosureAsset = async (id: string, body: { reason: string; currentPassword: string }) => {
    const response = await api.post<Blob>(`${root}/admin/assets/${id}/view`, body, { responseType: 'blob' });
    const contentType = response.headers['content-type'];
    if (typeof contentType !== 'string' || !contentType.startsWith('image/')) throw new Error('Invalid evidence image');
    return response.data;
};
export const createEvidenceHold = (id: string, body: { reason: string; currentPassword: string; caseReference: string; reviewAt: string }) =>
    apiService.post<{ id: string }>(`${root}/admin/evidence/${id}/holds`, body);
export const reviewEvidenceHold = (id: string, body: { reason: string; currentPassword: string; action: 'approve' | 'release' }) =>
    apiService.post(`${root}/admin/holds/${id}/review`, body);

export const closureTerminal = (status: DriverClosureCase['status']) => ['COMPLETED', 'CANCELLED', 'DECLINED'].includes(status);
export function closureObligationsClear(blockers: ClosureBlockers): boolean {
    return blockers.activeOrders === 0 && blockers.unsettledCollections === 0 && blockers.pendingSettlements === 0 &&
        !blockers.ownershipRequired && !blockers.policyRequired;
}

export const assistedDriverControl = (id: string, body: { personalEmail: string; reason: string; verificationReference: string; currentPassword: string }) =>
    apiService.post<{ deletionSessionToken: string }>(`${root}/admin/drivers/${id}/control-proof`, body);

export interface SecurityDecision { id: string; reason: string; caseReference: string; createdBy: string; approvedBy: string | null; reviewAt?: string; expiresAt?: string }
export const closureSecurityQueue = (page = 1) => apiService.get<{ holds: SecurityDecision[]; missing: SecurityDecision[] }>(`${root}/admin/security-queue?page=${page}`);
export const requestMissingEvidence = (userId: string, body: { field: string; reason: string; caseReference: string; currentPassword: string }) => apiService.post<{ id: string }>(`${root}/admin/drivers/${userId}/missing-evidence`, body);
export const approveMissingEvidence = (id: string, body: { reason: string; currentPassword: string }) => apiService.post(`${root}/admin/missing-evidence/${id}/approve`, body);
