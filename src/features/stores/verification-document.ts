const DOCUMENT_TYPES = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
]);

export const VERIFICATION_DOCUMENT_ACCEPT = [...DOCUMENT_TYPES, '.pdf'].join(',');

export function validateVerificationDocument(file: Pick<File, 'size' | 'type'>) {
    if (!DOCUMENT_TYPES.has(file.type)) return 'verificationDocumentTypeError';
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
        return 'verificationDocumentSizeError';
    }
    return null;
}

export function isPdfDocument(url: string, mimeType?: string) {
    return (
        mimeType === 'application/pdf' ||
        /^data:application\/pdf[;,]/i.test(url) ||
        /\.pdf$/i.test(url.split(/[?#]/)[0])
    );
}
