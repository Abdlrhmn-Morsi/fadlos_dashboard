export interface GoogleRegistration {
    registrationToken: string;
    googleProfile: { name: string; email: string };
}
let pending: { draft: GoogleRegistration; expires: number } | undefined;
export function rememberGoogleRegistration(draft: GoogleRegistration) {
    pending = { draft, expires: Date.now() + 9 * 60 * 1000 };
}
export function pendingGoogleRegistration() {
    if (pending && pending.expires > Date.now()) return pending.draft;
    pending = undefined;
    return undefined;
}
export function clearGoogleRegistration() {
    pending = undefined;
}
export function googleStorePayload(
    form: {
        name: string;
        username: string;
        phone: string;
        storeName: string;
        storeNameAr: string;
    },
    registrationToken: string,
) {
    return {
        name: form.name,
        username: form.username,
        phone: form.phone,
        storeName: form.storeName,
        storeNameAr: form.storeNameAr,
        registrationToken,
    };
}
