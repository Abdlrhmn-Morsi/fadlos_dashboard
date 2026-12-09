type Timestamp = Date | string | number | null | undefined;

function dateValue(value: Timestamp): Date | null {
    if (value == null || value === '') return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isFinite(date.getTime()) ? date : null;
}

/** Display preferences only: preserve the caller's timezone and date options. */
export function formatClock(
    value: Timestamp,
    locale: string,
    options: Intl.DateTimeFormatOptions = {},
): string {
    const date = dateValue(value);
    return date ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', ...options, hour12: true }).format(date) : '—';
}

export function formatTimestamp(
    value: Timestamp,
    locale: string,
    options?: Intl.DateTimeFormatOptions,
): string {
    const date = dateValue(value);
    const fields: Intl.DateTimeFormatOptions = options ?? {
        year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: '2-digit', second: '2-digit',
    };
    return date ? new Intl.DateTimeFormat(locale, { ...fields, hour12: true }).format(date) : '—';
}

/** These are calendar-clock values, not instants to convert to browser time. */
export function formatClockTime(value: string, locale: string): string {
    const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return '—';
    return formatClock(new Date(Date.UTC(2000, 0, 1, Number(match[1]), Number(match[2]))), locale, { timeZone: 'UTC' });
}

/** Backend hour buckets already represent their business timezone. */
export function formatHourBucket(value: number | string, locale: string): string {
    const hour = Number(value);
    if (String(value).trim() === '' || !Number.isInteger(hour) || hour < 0 || hour > 23) return '—';
    return new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 0, 1, hour)));
}
