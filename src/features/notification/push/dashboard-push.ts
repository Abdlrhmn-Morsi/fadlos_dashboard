import pushWorkerUrl from './push-worker?worker&url';
import axios from 'axios';
import type { Messaging, MessagePayload } from 'firebase/messaging';
import api from '../../../services/api';
import firebaseConfig from '../config/firebase-config.json';
import { pushCapability } from './push-capability';
import {
    belongsToAccount,
    isUuid,
    pushDestination,
    type PushReceipt,
} from './push-policy';

export type BrowserPushState =
    | 'install-required'
    | 'unavailable'
    | 'disabled'
    | 'enabled'
    | 'blocked'
    | 'pending'
    | 'failed';
let workerRegistration: Promise<ServiceWorkerRegistration> | undefined;
export function registerDashboardWorker(): Promise<ServiceWorkerRegistration> {
    if (!workerRegistration) workerRegistration = navigator.serviceWorker.register(
        pushWorkerUrl, { type: 'module', scope: '/', updateViaCache: 'none' },
    ).catch((error) => { workerRegistration = undefined; throw error; });
    return workerRegistration;
}
const receiptKey = 'fadlos.push.receipt';
const installationKey = 'fadlos.push.installation';
const preferenceKey = 'fadlos.push.enabled';
const lockName = 'fadlos.push.registration';
let owner: { id: string; locale: string } | null = null;
let generation = 0;
let lastRegisterAttempt = 0;
let lastUploadedFid = '';
let messaging: Messaging | undefined;
let initializing: Promise<Messaging> | undefined;
let onForeground: ((payload: MessagePayload) => void) | undefined;
let onClick: ((path: string) => void) | undefined;
let onState: ((value: BrowserPushState) => void) | undefined;
const transport = axios.create({
    baseURL: api.defaults.baseURL,
    withCredentials: true,
    timeout: 6000,
});
async function bounded<T>(operation: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            operation,
            new Promise<T>((_resolve, reject) => {
                timer = setTimeout(
                    () => reject(new Error('Push operation deferred')),
                    12000,
                );
            }),
        ]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}
const configured = () =>
    import.meta.env.VITE_PUSH_ENABLED === 'true' &&
    !!import.meta.env.VITE_FIREBASE_VAPID_KEY;
const enabled = () => localStorage.getItem(preferenceKey) !== 'false';
const capability = () => pushCapability({
    agent: navigator.userAgent, touchPoints: navigator.maxTouchPoints,
    standalone: window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
    secure: window.isSecureContext, notifications: 'Notification' in window,
    pushManager: 'PushManager' in window, serviceWorker: 'serviceWorker' in navigator, locks: !!navigator.locks,
});
async function exclusive<T>(action: () => Promise<T>): Promise<T> {
    return await navigator.locks.request(
        lockName,
        { signal: AbortSignal.timeout(8000) },
        action,
    );
}
function receipt(): PushReceipt | null {
    try {
        const value = JSON.parse(localStorage.getItem(receiptKey) || 'null');
        return value &&
            isUuid(value.installationId) &&
            isUuid(value.bindingId) &&
            isUuid(value.userId) &&
            typeof value.syncedAt === 'number'
            ? value
            : null;
    } catch {
        return null;
    }
}
function installationId(): string {
    const existing = localStorage.getItem(installationKey);
    if (isUuid(existing)) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(installationKey, id);
    return id;
}
async function upload(fid: string) {
    const actor = owner;
    const revision = generation;
    if (!actor || !enabled() || Notification.permission !== 'granted') return;
    await exclusive(async () => {
        if (generation !== revision || !enabled()) return;
        const previous = receipt();
        if (
            lastUploadedFid === fid &&
            previous?.userId === actor.id &&
            previous.locale === actor.locale &&
            Date.now() - previous.syncedAt < 86400000
        ) {
            onState?.('enabled');
            return;
        }
        const id = installationId();
        const result = await transport.put(`/push/installations/${id}`, {
            accountId: actor.id,
            client: 'dashboard',
            platform: 'web',
            appId: firebaseConfig.appId,
            fid,
            locale: actor.locale,
            enabled: true,
        });
        const binding = result.data?.data;
        if (!isUuid(binding?.bindingId))
            throw new Error('Invalid registration response');
        // Keep the accepted receipt so a concurrently queued logout can revoke it precisely.
        localStorage.setItem(
            receiptKey,
            JSON.stringify({
                userId: actor.id,
                installationId: id,
                bindingId: binding.bindingId,
                locale: actor.locale,
                syncedAt: Date.now(),
            }),
        );
        lastUploadedFid = fid;
        if (generation === revision) onState?.('enabled');
    });
}
async function initialize(): Promise<Messaging> {
    if (messaging) return messaging;
    if (!initializing)
        initializing = (async () => {
            const [apps, fcm] = await Promise.all([
                import('firebase/app'),
                import('firebase/messaging'),
            ]);
            if (!configured() || !navigator.locks || !(await fcm.isSupported()))
                throw new Error('Push unavailable');
            const sdk = fcm.getMessaging(
                apps.initializeApp(firebaseConfig, 'fadlos-dashboard-push'),
            );
            fcm.onRegistered(sdk, (fid) => {
                const revision = generation;
                void upload(fid).catch(() => {
                    if (revision === generation) onState?.('failed');
                });
            });
            fcm.onMessage(sdk, (payload) => {
                void acceptForeground(payload).catch(() => {
                    /* Ignore malformed optional alerts; the inbox remains authoritative. */
                });
            });
            navigator.serviceWorker.addEventListener('message', (event) => {
                if (
                    event.origin !== location.origin ||
                    event.data?.type !== 'fadlos-push-click'
                )
                    return;
                const data = event.data.data as Record<string, string>;
                if (belongsToAccount(owner?.id, receipt(), data))
                    onClick?.(pushDestination(data));
            });
            messaging = sdk;
            return sdk;
        })().catch((error) => {
            initializing = undefined;
            throw error;
        });
    return initializing;
}
async function acceptForeground(payload: MessagePayload) {
    if (
        !enabled() ||
        document.visibilityState !== 'visible' ||
        !belongsToAccount(owner?.id, receipt(), payload.data)
    )
        return;
    const revision = generation;
    await navigator.locks.request('fadlos.push.events', async () => {
        if (
            revision !== generation ||
            !belongsToAccount(owner?.id, receipt(), payload.data)
        )
            return;
        const key = 'fadlos.push.events';
        let seen: string[] = [];
        try {
            const cached = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(cached))
                seen = cached.filter(
                    (value): value is string => typeof value === 'string',
                );
        } catch {
            /* Reset malformed local cache. */
        }
        const eventId = payload.data!.eventId;
        if (seen.includes(eventId)) return;
        localStorage.setItem(
            key,
            JSON.stringify([...seen.slice(-99), eventId]),
        );
        onForeground?.(payload);
    });
}
export async function synchronizeDashboardPush(): Promise<void> {
    if (!owner || !configured()) {
        onState?.('unavailable');
        return;
    }
    const unavailable = capability();
    if (unavailable) {
        onState?.(unavailable);
        return;
    }
    if (!enabled()) {
        onState?.('disabled');
        return;
    }
    if (!('Notification' in window) || !navigator.locks) {
        onState?.('unavailable');
        return;
    }
    if (Notification.permission === 'denied') {
        onState?.('blocked');
        return;
    }
    if (Notification.permission !== 'granted') {
        onState?.('disabled');
        return;
    }
    const revision = generation;
    try {
        const sdk = await initialize();
        await bounded(
            exclusive(async () => {
                if (!owner || revision !== generation) return;
                const previous = receipt();
                if (
                    lastRegisterAttempt &&
                    Date.now() - lastRegisterAttempt < 60000 &&
                    previous?.userId === owner.id &&
                    previous.locale === owner.locale &&
                    Date.now() - previous.syncedAt < 86400000
                ) {
                    onState?.('enabled');
                    return;
                }
                onState?.('pending');
                lastRegisterAttempt = Date.now();
                const worker = await registerDashboardWorker();
                const { register } = await import('firebase/messaging');
                await register(sdk, {
                    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
                    serviceWorkerRegistration: worker,
                });
            }),
        );
    } catch {
        if (revision === generation) onState?.('failed');
    }
}
/** Must be called directly from a user gesture. No permission prompt at login. */
export async function enableDashboardPush(): Promise<void> {
    if (!owner || !configured()) return;
    const unavailable = capability();
    if (unavailable) { onState?.(unavailable); return; }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
        onState?.(permission === 'denied' ? 'blocked' : 'disabled');
        return;
    }
    localStorage.setItem(preferenceKey, 'true');
    lastRegisterAttempt = 0;
    lastUploadedFid = '';
    const previous = receipt();
    if (previous)
        localStorage.setItem(
            receiptKey,
            JSON.stringify({ ...previous, syncedAt: 0 }),
        );
    await synchronizeDashboardPush();
}
/** Called before cookie logout. A stale tab cannot revoke or unregister another account. */
export async function stopDashboardPush(
    userId: string,
    disable = false,
): Promise<void> {
    if (owner?.id === userId) {
        if (!disable) owner = null;
        generation++;
    }
    const revision = generation;
    lastRegisterAttempt = 0;
    lastUploadedFid = '';
    if (!navigator.locks) return;
    try {
        // Keep the origin lock until SDK cleanup settles, even if the caller times out.
        await bounded(
            exclusive(async () => {
                const previous = receipt();
                if (previous?.userId !== userId) return;
                if (disable) localStorage.setItem(preferenceKey, 'false');
                try {
                    await transport.delete(
                        `/push/installations/${previous.installationId}`,
                        {
                            data: {
                                accountId: userId,
                                client: 'dashboard',
                                bindingId: previous.bindingId,
                            },
                        },
                    );
                } finally {
                    try {
                        if (messaging)
                            await (
                                await import('firebase/messaging')
                            ).unregister(messaging);
                    } finally {
                        localStorage.removeItem(receiptKey);
                    }
                }
            }),
        );
    } catch {
        /* Authentication cleanup remains available offline. Session version invalidates server bindings. */
    }
    if (revision === generation)
        onState?.(disable ? 'disabled' : 'unavailable');
}
export function observeDashboardPush(
    user: { id: string; locale: string } | null,
    foreground: (payload: MessagePayload) => void,
    click: (path: string) => void,
    state: (value: BrowserPushState) => void,
): () => void {
    owner = user;
    generation++;
    lastRegisterAttempt = 0;
    onForeground = foreground;
    onClick = click;
    onState = state;
    void synchronizeDashboardPush();
    const resume = () => {
        if (document.visibilityState === 'visible')
            void synchronizeDashboardPush();
    };
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
        owner = null;
        generation++;
        onForeground = undefined;
        onClick = undefined;
        onState = undefined;
        window.removeEventListener('focus', resume);
        document.removeEventListener('visibilitychange', resume);
    };
}
