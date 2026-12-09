interface DetailRecord { id?: string; slug?: string | null }

/** Slugs keep shared links readable; old records and reserved page names retain ID links. */
export function detailPath(section: 'stores' | 'products', record?: DetailRecord | null): string {
    const slug = record?.slug?.trim();
    const reserved = section === 'stores' ? 'verification' : 'new';
    const identifier = slug && slug.toLowerCase() !== reserved ? slug : record?.id;
    return identifier ? `/${section}/${encodeURIComponent(identifier)}` : `/${section}`;
}

export function shouldOpenDetailRow(event: Pick<MouseEvent, 'button' | 'defaultPrevented' | 'target' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>): boolean {
    return event.button === 0 && !event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
        && event.target instanceof Element
        && !event.target.closest('a, button, input, select, textarea, [role="button"], [role="menuitem"]');
}
