export function checkoutTransactionFromSearch(search: string): string | null {
    const values = new URLSearchParams(search).getAll('_ptxn');
    return values.length === 1 && /^txn_[a-z0-9]{26}$/.test(values[0])
        ? values[0]
        : null;
}
