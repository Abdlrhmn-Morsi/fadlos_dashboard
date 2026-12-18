import api from '../../../services/api';

export interface DashboardEvent { kind: 'notification.created' | 'notification.changed' | 'order.created' | 'order.changed'; id: string; notificationType?: string }
export const ORDERS_CHANGED_EVENT = 'fadlos:orders-changed';
export function notifyOrdersChanged() { window.dispatchEvent(new Event(ORDERS_CHANGED_EVENT)); }

/** One connection per mounted account provider; no polling while the stream is healthy. */
export function observeDashboardEvents(onEvent: (event: DashboardEvent) => void, onResync: () => void): () => void {
    let source: EventSource | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let fallback: ReturnType<typeof setInterval> | undefined;
    let watchdog: ReturnType<typeof setInterval> | undefined;
    let stopped = false;
    let lastMessage = 0;
    let attempt = 0;
    const visible = () => document.visibilityState === 'visible';
    const stopFallback = () => { if (fallback) clearInterval(fallback); fallback = undefined; };
    const startFallback = () => {
        if (!fallback) fallback = setInterval(() => { if (visible()) onResync(); }, 10000);
    };
    const close = () => { source?.close(); source = undefined; if (watchdog) clearInterval(watchdog); watchdog = undefined; };
    const lost = () => {
        close();
        if (stopped || !visible()) return;
        startFallback();
        if (!reconnect) reconnect = setTimeout(() => { reconnect = undefined; connect(); }, Math.min(30000, 1000 * 2 ** Math.min(attempt++, 5)));
    };
    const connect = () => {
        if (stopped || source || !visible()) return;
        startFallback();
        if (!('EventSource' in window)) { onResync(); return; }
        let connection: EventSource;
        try { connection = new EventSource(`${String(api.defaults.baseURL).replace(/\/$/, '')}/dashboard/events`, { withCredentials: true }); } catch { lost(); return; }
        source = connection;
        const current = () => !stopped && source === connection;
        connection.addEventListener('resync', () => {
            if (!current()) return;
            attempt = 0; lastMessage = Date.now(); stopFallback(); onResync();
        });
        connection.addEventListener('heartbeat', () => { if (current()) lastMessage = Date.now(); });
        connection.addEventListener('dashboard', event => {
            if (!current()) return;
            lastMessage = Date.now();
            try {
                const data = JSON.parse((event as MessageEvent<string>).data) as DashboardEvent;
                if (typeof data.id === 'string' && ['notification.created', 'notification.changed', 'order.created', 'order.changed'].includes(data.kind)) onEvent(data);
            } catch { /* The authenticated inbox is authoritative. */ }
        });
        connection.onerror = () => { if (current()) lost(); };
        lastMessage = Date.now();
        watchdog = setInterval(() => { if (Date.now() - lastMessage > 45000) lost(); }, 15000);
    };
    const resume = () => {
        if (!visible()) { close(); stopFallback(); if (reconnect) clearTimeout(reconnect); reconnect = undefined; return; }
        onResync(); connect();
    };
    const online = () => { if (reconnect) clearTimeout(reconnect); reconnect = undefined; resume(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('online', online);
    connect();
    return () => {
        stopped = true; close(); stopFallback(); if (reconnect) clearTimeout(reconnect);
        document.removeEventListener('visibilitychange', resume);
        window.removeEventListener('focus', resume); window.removeEventListener('online', online);
    };
}
