type InstallPrompt = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
type InstallState = { available: boolean; installed: boolean; busy: boolean };
let pending: InstallPrompt | undefined;
let state: InstallState = { available: false, installed: false, busy: false };
const listeners = new Set<() => void>();
let initialized = false;
function update(value: Partial<InstallState>) {
    state = { ...state, ...value };
    listeners.forEach((listener) => listener());
}
export const installSnapshot = () => state;
export const subscribeInstall = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};
export function initializeInstall() {
    if (initialized) return;
    initialized = true;
    const mode = window.matchMedia('(display-mode: standalone)');
    const checkMode = () => update({ installed: mode.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone) });
    checkMode();
    mode.addEventListener('change', checkMode);
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        pending = event as InstallPrompt;
        update({ available: true });
    });
    window.addEventListener('appinstalled', () => {
        pending = undefined;
        update({ installed: true, available: false, busy: false });
    });
}
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!pending || state.busy || state.installed) return 'unavailable';
    const prompt = pending;
    pending = undefined;
    update({ busy: true, available: false });
    try {
        // Keep this call in the original click gesture, before the first await.
        await prompt.prompt();
        return (await prompt.userChoice).outcome;
    } catch {
        return 'unavailable';
    } finally {
        update({ busy: false });
    }
}
export function installInstructions(agent: string, touchPoints = 0): 'ios' | 'mac' | 'browser' {
    if (/iPad|iPhone|iPod/.test(agent) || (/Macintosh/.test(agent) && touchPoints > 1)) return 'ios';
    if (/Macintosh/.test(agent) && /Safari/.test(agent) && !/Chrome|Chromium|Edg/.test(agent)) return 'mac';
    return 'browser';
}
