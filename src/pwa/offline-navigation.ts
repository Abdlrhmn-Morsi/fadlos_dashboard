/// <reference lib="webworker" />
import { offlineHtml } from './offline-page';
export function setupOfflineNavigation(scope: ServiceWorkerGlobalScope) {
    // No app-shell cache: updated pages stay fresh and account data stays network-only.
    scope.addEventListener('install', (event) => event.waitUntil(scope.skipWaiting()));
    scope.addEventListener('activate', (event) => event.waitUntil(scope.clients.claim()));
    scope.addEventListener('fetch', (event) => {
        const request = event.request;
        const url = new URL(request.url);
        if (request.mode !== 'navigate' || request.method !== 'GET' || url.origin !== scope.location.origin || url.pathname.startsWith('/api/')) return;
        event.respondWith(fetch(request).catch(() => new Response(offlineHtml, {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
        })));
    });
}
