export type Portal = 'admin' | 'business' | 'legacy' | 'unconfigured';

export function resolvePortal(hostname: string, configured?: string, development = false): Portal {
    const host = hostname.toLowerCase();
    const hostPortal = host === 'admin.fadlos.com' ? 'admin'
        : host === 'business.fadlos.com' ? 'business' : undefined;
    if (configured === 'admin' || configured === 'business') {
        return hostPortal && configured !== hostPortal ? 'unconfigured' : configured;
    }
    if (hostPortal) return hostPortal;
    if (development && ['localhost', '127.0.0.1', '[::1]'].includes(host)) return 'legacy';
    return 'unconfigured';
}

export function portalAllowsRole(portal: Portal, role?: string): boolean {
    if (portal === 'admin') return role === 'admin' || role === 'super_admin';
    if (portal === 'business') return role === 'store_owner' || role === 'employee';
    return portal === 'legacy' && ['admin', 'super_admin', 'store_owner', 'employee', 'delivery'].includes(role || '');
}

export function portalAllowsRegistration(portal: Portal): boolean {
    return portal === 'business' || portal === 'legacy';
}

export function portalAuthPath(portal: Portal, action: 'login' | 'forgot-password'): string {
    if (portal === 'unconfigured') throw new Error('Portal is not configured');
    return `/auth/${action}${portal === 'legacy' ? '' : `/${portal}`}`;
}
