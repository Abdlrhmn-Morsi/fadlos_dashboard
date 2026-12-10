/** Calendar identifiers describe a day/month, not an instant in the browser timezone. */
function calendarLabel(value: string, locale: string, monthOnly: boolean): string {
    const pattern = monthOnly ? /^\d{4}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
    if (!pattern.test(value)) return value;
    const dateKey = monthOnly ? `${value}-01` : value;
    const date = new Date(`${dateKey}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateKey) return value;
    const options: Intl.DateTimeFormatOptions = { timeZone: 'UTC', month: 'short' };
    if (!monthOnly) {
        options.day = 'numeric';
        options.year = 'numeric';
    }
    return new Intl.DateTimeFormat(locale, { ...options, numberingSystem: 'latn' }).format(date);
}

export function formatCalendarDate(value: string, locale: string): string {
    return calendarLabel(value, locale, false);
}

export function formatCalendarMonth(value: string, locale: string): string {
    return calendarLabel(value, locale, true);
}
