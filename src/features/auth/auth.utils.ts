import { isAxiosError } from 'axios';

export function authError(error: unknown, fallback: string): string {
    if (!isAxiosError<{ message?: string | string[] }>(error)) return fallback;
    const message = error.response?.data?.message;
    if (Array.isArray(message))
        return message.find((item) => typeof item === 'string') || fallback;
    return typeof message === 'string' ? message : fallback;
}

export function normalizeCode(value: string): string {
    return value
        .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
        .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
        .replace(/\D/g, '')
        .slice(0, 6);
}
