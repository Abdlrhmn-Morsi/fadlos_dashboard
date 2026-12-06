/// <reference types="vite/client" />
import { useEffect, useRef, useCallback } from 'react';

declare global {
    interface Window {
        Paddle: any;
    }
}

const PADDLE_SCRIPT_URL = 'https://cdn.paddle.com/paddle/v2/paddle.js';
let initialization: Promise<any> | null = null;
const completionListeners = new Set<(transactionId: string) => void>();

export function initializePaddle(): Promise<any> {
    if (initialization) return initialization;
    initialization = (async () => {
        const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN;
        if (!token || token === 'test_token') throw new Error('Paddle client token is not configured');
        if (!window.Paddle) {
            await new Promise<void>((resolve, reject) => {
                let script = document.querySelector<HTMLScriptElement>(`script[src="${PADDLE_SCRIPT_URL}"]`);
                const isNew = !script;
                script ??= document.createElement('script');
                const element = script;
                element.addEventListener('load', () => resolve(), { once: true });
                element.addEventListener('error', () => {
                    element.remove();
                    reject(new Error('Paddle script failed to load'));
                }, { once: true });
                if (isNew) {
                    element.src = PADDLE_SCRIPT_URL;
                    element.async = true;
                    document.head.appendChild(element);
                }
            });
        }
        if (!window.Paddle) throw new Error('Paddle failed to initialize');
        const eventCallback = (event: { name: string; data?: { transaction_id?: string } }) => {
            const transactionId = event.data?.transaction_id;
            if (['checkout.completed', 'checkout.closed'].includes(event.name) && transactionId) {
                completionListeners.forEach((listener) => listener(transactionId));
            }
        };
        // The SDK survives SPA remounts and development hot reloads.
        if (window.Paddle.Initialized) {
            window.Paddle.Update({ eventCallback });
        } else {
            if (token.startsWith('test_')) window.Paddle.Environment.set('sandbox');
            window.Paddle.Initialize({ token, eventCallback });
        }
        return window.Paddle;
    })().catch((error) => {
        initialization = null;
        throw error;
    });
    return initialization;
}

export const usePaddle = (onCompleted?: (transactionId: string) => Promise<void>) => {
    const callbackRef = useRef(onCompleted);
    callbackRef.current = onCompleted;

    useEffect(() => {
        const listener = (transactionId: string) => {
            callbackRef.current?.(transactionId).catch((error) => {
                console.error('Failed to reconcile completed checkout:', error);
            });
        };
        completionListeners.add(listener);
        initializePaddle().catch((error) => console.error('Failed to initialize Paddle:', error));
        return () => { completionListeners.delete(listener); };
    }, []);

    const openCheckout = useCallback(async (transactionId: string) => {
        const paddle = await initializePaddle();
        paddle.Checkout.open({
            settings: { displayMode: 'overlay', theme: 'light', locale: 'en' },
            transactionId,
        });
    }, []);

    return { openCheckout };
};
