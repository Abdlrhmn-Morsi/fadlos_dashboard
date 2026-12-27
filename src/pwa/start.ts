import { getPortal } from '../portal';
import { registerDashboardWorker } from '../features/notification/push/dashboard-push';
import { initializeInstall } from './install';
export function startPwa() {
    if (getPortal() === 'unconfigured') return;
    initializeInstall();
    if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
    const register = () => { void registerDashboardWorker().catch(() => { /* Installation still works; retry on next visit. */ }); };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
}
