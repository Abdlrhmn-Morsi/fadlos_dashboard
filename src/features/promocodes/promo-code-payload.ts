interface PromoCodePayloadInput {
    value: string | number;
    minOrderAmount: string | number | null;
    maxDiscountAmount: string | number | null;
    maxUses: string | number | null;
    startsAt: string;
    expiresAt: string;
    [key: string]: unknown;
}

const optionalAmount = (value: string | number | null, field: string): number | null => {
    if (value === null || (typeof value === 'string' && value.trim() === '')) return null;
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) {
        throw new Error(`${field}Invalid`);
    }
    return amount === 0 ? null : amount;
};

export const buildPromoCodePayload = (formData: PromoCodePayloadInput) => ({
    ...formData,
    value: Number(formData.value),
    // Explicit null clears an existing threshold on update; undefined would retain it.
    minOrderAmount: optionalAmount(formData.minOrderAmount, 'minOrderAmount'),
    maxDiscountAmount: optionalAmount(formData.maxDiscountAmount, 'maxDiscountAmount'),
    maxUses: formData.maxUses ? Number(formData.maxUses) : undefined,
    startsAt: formData.startsAt ? new Date(formData.startsAt).toISOString() : undefined,
    expiresAt: formData.expiresAt ? new Date(formData.expiresAt).toISOString() : undefined,
});
