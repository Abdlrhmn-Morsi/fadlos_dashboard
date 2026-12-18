const memory = new Map<string, Set<string>>();
/** Transport-independent, per-account claim: SSE, FCM and fallback share notification IDs. */
export async function claimNotificationAlert(userId: string, eventId: string): Promise<boolean> {
    const key = `fadlos.notification-alerts.${userId}`;
    const claim = () => {
        const seen = memory.get(userId) || new Set<string>();
        try {
            const saved: unknown = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(saved)) for (const id of saved) if (typeof id === 'string') seen.add(id);
        } catch { /* Per-tab memory still deduplicates when storage is unavailable. */ }
        if (seen.has(eventId)) return false;
        seen.add(eventId);
        const bounded = [...seen].slice(-500);
        memory.set(userId, new Set(bounded));
        try { localStorage.setItem(key, JSON.stringify(bounded)); } catch { /* Optional storage. */ }
        return true;
    };
    if (navigator.locks) {
        try { return await navigator.locks.request('fadlos.notification-alerts', claim); } catch { /* Retain per-tab deduplication if Web Locks is unavailable. */ }
    }
    return claim();
}
