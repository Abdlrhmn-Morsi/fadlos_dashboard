export const BUSINESS_TYPE_ICON_ACCEPT = 'image/png,image/jpeg,image/webp';
export function validateBusinessTypeIcon(file: Pick<File, 'type' | 'size'>) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return 'iconTypeError';
    if (file.size === 0 || file.size > 2 * 1024 * 1024) return 'iconSizeError';
    return null;
}
export function businessTypePayload(values: { en_name: string; ar_name: string; is_active: boolean }, icon: File | null) {
    if (!icon) return values;
    const body = new FormData();
    body.append('en_name', values.en_name);
    body.append('ar_name', values.ar_name);
    body.append('is_active', String(values.is_active));
    body.append('icon', icon);
    return body;
}
