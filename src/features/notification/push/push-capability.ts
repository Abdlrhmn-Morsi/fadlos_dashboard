/** Explain the platform requirement before asking for a permission it cannot grant. */
export function pushCapability(input: {
    agent: string; touchPoints: number; standalone: boolean; secure: boolean;
    notifications: boolean; pushManager: boolean; serviceWorker: boolean; locks: boolean;
}): 'install-required' | 'unavailable' | null {
    const ios = /iPad|iPhone|iPod/.test(input.agent) || (/Macintosh/.test(input.agent) && input.touchPoints > 1);
    if (ios && !input.standalone && (!input.notifications || !input.pushManager)) return 'install-required';
    return input.secure && input.notifications && input.pushManager && input.serviceWorker && input.locks ? null : 'unavailable';
}
