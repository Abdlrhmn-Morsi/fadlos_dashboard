const UUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function checkoutIdFromSearch(search: string): string | null {
    const values = new URLSearchParams(search).getAll('checkoutId');
    return values.length === 1 && UUID.test(values[0]) ? values[0] : null;
}

export function paytabsCheckoutUrl(value: unknown): string {
    if (typeof value !== 'string') throw new Error('invalidPaytabsCheckoutUrl');
    const url = new URL(value);
    if (
        url.origin !== 'https://secure-egypt.paytabs.com' ||
        !url.pathname.startsWith('/payment/') ||
        url.username ||
        url.password
    ) {
        throw new Error('invalidPaytabsCheckoutUrl');
    }
    return url.href;
}

const pendingKey = (storeId: string) => `fadlos:paytabs:checkout:${storeId}`;
export function readPendingCheckout(storeId: string): string | null {
    try {
        const value = localStorage.getItem(pendingKey(storeId));
        return value && UUID.test(value) ? value : null;
    } catch {
        return null;
    }
}
export function rememberCheckout(storeId: string, checkoutId: string): void {
    if (!storeId || !UUID.test(checkoutId))
        throw new Error('invalidPaytabsCheckout');
    // Persist only an opaque local UUID, scoped to this store; never persist keys or card data.
    localStorage.setItem(pendingKey(storeId), checkoutId);
}
export function clearPendingCheckout(
    storeId: string,
    checkoutId: string,
): void {
    try {
        if (readPendingCheckout(storeId) === checkoutId)
            localStorage.removeItem(pendingKey(storeId));
    } catch {
        /* Payment confirmation remains authoritative if browser storage is unavailable. */
    }
}
