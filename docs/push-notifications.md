# Browser push notifications

The notification context retains inbox fetching, employee filtering, audio and
localized feedback. `src/features/notification/push/` owns Firebase lifecycle,
registration, account/binding validation, known destinations and the bundled
root service worker. Firebase SDK code is loaded only when registration is
needed. No provider payload is logged.

Build both portals with `VITE_PUSH_ENABLED=true` and the Firebase project's
public `VITE_FIREBASE_VAPID_KEY` only after the coordinated backend cutover.
Default-disabled source does not replace an existing legacy service worker.
The public Firebase client config belongs to `fadlos-c8bf0` / `fadlos_dashboard`;
Google OAuth business login configuration remains separate and unchanged.

The notification panel offers a named, localized enable/disable action. Login
never automatically prompts for browser permission; already-granted permission
can synchronize on login/resume. Denied permission gives a site-settings
explanation. Normal inbox use is available when browser push is unavailable.
Web Locks serialize cross-tab registration/revocation. Canonical `accountId`
and binding IDs fence stale portal cookies and delayed logouts. Sign-out starts binding cleanup and server session revocation together, then
awaits bounded SDK cleanup before clearing local state. Server token-version
revocation invalidates a binding even if its precise delete loses that race. Registration freshness is refreshed daily while
active. Private pushes carry generic previews; details are fetched through the
normal authorized APIs.

The service worker is bundled to `/push-worker.js` and registered at `/` with
cache bypass on update; serve it with revalidation, not an immutable CDN policy.
Firebase displays background notification payloads once. The click handler is
registered before the Firebase handler and never navigates to a supplied URL.
Existing-window clicks recheck account/binding then use known routes; cold
launch opens the canonical inbox behind the ordinary auth/permission gates.
Foreground events are deduplicated across visible tabs and refreshes coalesce
for 400 ms; a closed list does not fetch a page for every alert.

The legacy `public/OneSignalSDK*.js` files are retained solely for supported
legacy-browser rollout. They are not imported by the new page. Enabling FCM
replaces the scope registration; remove obsolete entry files after the supported
legacy update window. No OneSignal provider account/subscription was deleted.

See backend `docs/push-delivery.md` for Cloud Tasks, Cloud Run, private IAM,
activation, retries and rollback. Source builds/tests and browser fixture checks
do not prove live push delivery. Test each HTTPS portal, foreground/background,
blocked permission, tabs, logout/account switch and click routing with a single
authorized recipient before sending bulk campaigns.
