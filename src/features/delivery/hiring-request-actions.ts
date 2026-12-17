export function hiringWorkType(request: { requestedDriverType?: string; status?: string; type?: string }): 'FREELANCER' | 'STORE_DRIVER' | null {
    if (request.requestedDriverType !== undefined) return request.requestedDriverType === 'FREELANCER' || request.requestedDriverType === 'STORE_DRIVER' ? request.requestedDriverType : null;
    return request.status === 'TRANSITION_OFFER' && request.type === 'TO_STORE_DRIVER' ? 'STORE_DRIVER' : 'FREELANCER';
}

/** Actions follow the actual sender, not whichever tab happens to be open. */
export function storeHiringActions(request: { id?: string; status?: string; initiatedBy?: string; senderRole?: string; type?: string; requestedDriverType?: string; requestToken?: string | null }) {
    if (!hiringWorkType(request)) return { respond: false, cancel: false };
    if (request.initiatedBy != null && request.senderRole != null && request.initiatedBy !== request.senderRole) return { respond: false, cancel: false };
    if (!request.id || !['PENDING', 'TRANSITION_OFFER'].includes(request.status ?? '')) return { respond: false, cancel: false };
    if (request.status === 'TRANSITION_OFFER' && request.type !== 'TO_STORE_DRIVER' && request.type !== 'TO_FREELANCER') return { respond: false, cancel: false };
    // Historical transitions predate senderRole: exclusive offers came from stores,
    // and requests to complete a return to freelance work came from drivers.
    const sender = request.initiatedBy ?? request.senderRole ?? (request.status === 'TRANSITION_OFFER' ? (request.type === 'TO_STORE_DRIVER' ? 'STORE' : 'DRIVER') : undefined);
    const validToken = typeof request.requestToken === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(request.requestToken);
    if (request.requestToken != null && !validToken) return { respond: false, cancel: false };
    if (hiringWorkType(request) === 'STORE_DRIVER' && (request.status === 'PENDING' || sender === 'DRIVER') && !validToken) return { respond: false, cancel: false };
    return { respond: sender === 'DRIVER', cancel: sender === 'STORE' && request.type !== 'TO_FREELANCER' };
}
