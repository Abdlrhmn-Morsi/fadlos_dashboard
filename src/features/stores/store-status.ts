export type NoticeTone = 'success' | 'warning' | 'danger' | 'neutral';

export function storeStatusTone(status?: string): NoticeTone {
    switch (status?.toUpperCase()) {
        case 'ACTIVE':
            return 'success';
        case 'PENDING':
            return 'warning';
        case 'SUSPENDED':
            return 'danger';
        default:
            return 'neutral';
    }
}

export function verificationPresentation(status?: string, isVerified = false) {
    switch (status?.toUpperCase()) {
        case 'APPROVED':
            return { status: 'APPROVED', tone: 'success' as const };
        case 'REJECTED':
            return { status: 'REJECTED', tone: 'danger' as const };
        case 'PENDING':
            return { status: 'PENDING', tone: 'warning' as const };
        default:
            return isVerified
                ? { status: 'APPROVED', tone: 'success' as const }
                : { status: 'NOT_SUBMITTED', tone: 'neutral' as const };
    }
}
