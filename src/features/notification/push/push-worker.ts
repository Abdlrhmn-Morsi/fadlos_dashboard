/// <reference lib="webworker" />
import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';
import firebaseConfig from '../config/firebase-config.json';
import { isUuid } from './push-policy';
import { setupOfflineNavigation } from '../../../pwa/offline-navigation';

declare const self: ServiceWorkerGlobalScope;
setupOfflineNavigation(self);
// Register before Firebase's click handler. Never navigate to a payload-supplied URL.
self.addEventListener('notificationclick', (event) => {
    const data = event.notification.data?.FCM_MSG?.data;
    if (
        !data ||
        !isUuid(data.eventId) ||
        !isUuid(data.recipientId) ||
        !isUuid(data.bindingId)
    )
        return;
    event.stopImmediatePropagation();
    event.notification.close();
    event.waitUntil(
        (async () => {
            const windows = await self.clients.matchAll({
                type: 'window',
                includeUncontrolled: true,
            });
            for (const window of windows) {
                if (new URL(window.url).origin !== self.location.origin)
                    continue;
                await window.focus();
                window.postMessage({ type: 'fadlos-push-click', data });
                return;
            }
            // The signed-in application fetches the canonical inbox after authentication.
            await self.clients.openWindow('/notifications');
        })(),
    );
});
const messaging = getMessaging(initializeApp(firebaseConfig));
// Notification payloads are displayed once by Firebase. No duplicate showNotification.
onBackgroundMessage(messaging, () => {});
