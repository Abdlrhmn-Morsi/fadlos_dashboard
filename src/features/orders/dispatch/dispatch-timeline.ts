/** Deadlines display remaining time, never an inferred driver response. */
export function remainingSeconds(deadline: string | null | undefined, now: number): number | null {
    const end = deadline ? Date.parse(deadline) : NaN;
    return Number.isFinite(end) ? Math.max(0, Math.ceil((end - now) / 1000)) : null;
}
export function durationClock(seconds: number | null): string {
    if (seconds === null || !Number.isFinite(seconds)) return '—';
    // Remaining time is rounded up in remainingSeconds. A duration must not
    // gain a second from subsecond database/offer creation timestamps.
    const value = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}
export function responseWindow(start: string, end: string | null): number | null {
    const value = end ? (Date.parse(end) - Date.parse(start)) / 1000 : NaN;
    return Number.isFinite(value) && value > 0 ? value : null;
}
export const searchingStates = ['searching', 'retrying', 'awaiting_response', 'awaiting_ack'];
