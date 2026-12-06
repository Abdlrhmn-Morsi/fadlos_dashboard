import { resolvePortal } from './portal-policy';
export { portalAllowsRole, portalAllowsRegistration, portalAuthPath } from './portal-policy';

export function getPortal() {
    return resolvePortal(window.location.hostname, import.meta.env.VITE_PORTAL, import.meta.env.DEV);
}
