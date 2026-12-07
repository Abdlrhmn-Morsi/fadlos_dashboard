export type DriverVerificationAction = 'VERIFY' | 'REJECT' | 'REVOKE';

export function getDriverVerificationActions(status: string): DriverVerificationAction[] {
    if (status === 'VERIFIED') return ['REVOKE'];
    if (status === 'REJECTED') return ['VERIFY'];
    if (status === 'UNDER_REVIEW') return ['REJECT', 'VERIFY'];
    return [];
}

export function canSubmitDriverVerification(current: string, target: string, reason = ''): boolean {
    const actions = getDriverVerificationActions(current);
    if (target === 'VERIFIED') return actions.includes('VERIFY');
    if (target === 'REJECTED') {
        return (actions.includes('REJECT') || actions.includes('REVOKE')) && reason.trim().length > 0;
    }
    return false;
}
