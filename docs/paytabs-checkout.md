# PayTabs EGP checkout

The business dashboard uses the backend PayTabs hosted checkout in either test or live mode. Test mode works on the production domains while approval is pending. No payment SDK, client token, server key or card data belongs in the dashboard. Remove obsolete `VITE_PADDLE_CLIENT_TOKEN` configuration from future builds.

## Prices and catalog

| Plan | Monthly EGP | Yearly EGP |
| --- | ---: | ---: |
| Free | 0 | 0 |
| Pro | 270 | 2,690 |
| Premium | 1,350 | 13,450 |

The backend catalog remains authoritative. Yearly cards retain the monthly equivalent with the full annual charge below it. Unmigrated non-EGP catalogs are rejected rather than relabelling old USD amounts as EGP. Plan editing fixes currency to EGP and sends only changed prices, features and limits. Legacy receipts preserve their recorded currency.

## Payment flow

1. A signed-in owner creates checkout with a plan and interval. The backend returns `provider: paytabs`, `environment: test|live`, a local UUID and a hosted checkout URL. The browser saves only the UUID under a store-scoped key and navigates to the HTTPS Egypt PayTabs payment path. Caller-controlled or foreign redirect URLs are rejected. Usage exposes `billingEnvironment`; test mode is announced before payment.
2. The backend verifies the signed callback and independently queries PayTabs before granting access. A browser success parameter is never accepted as confirmation.
3. Set the backend's `PAYTABS_RETURN_URL` to `https://api.fadlos.com/api/v1/subscriptions/paytabs/return` and `PAYTABS_PORTAL_RETURN_URL` to `https://business.fadlos.com/checkout`. The server issues HTTP 303 with only the validated UUID as `checkoutId`; no customer/payment details are forwarded. Without the optional portal setting the API retains its pending JSON message.
4. The public `/checkout?checkoutId=<UUID>` page offers subscription management without loading a payment SDK. On the signed-in subscription page, recovery reconciles that UUID (or the store's saved UUID). If sign-in is required, open Subscription afterward; the original browser retains its store-scoped pending UUID.
5. Success requires a confirmed backend receipt and effective PayTabs usage bound to the same checkout UUID and the same payment/configured billing environment. Finite retry handles delayed updates; unresolved checkout stays pending and blocks another charge. Sync retries verification. Another store's, unknown or old-environment UUID (HTTP 403/404/409) is rejected and cleared locally without granting access.

Production backend configuration stays `NODE_ENV=production`, `PAYTABS_MODE=test` with the test profile and server key. After approval, switch the backend to the new live profile ID/server key and `PAYTABS_MODE=live`, configure that profile's IPN with the same callback URL, and reload the environment. No dashboard code/key/domain change is required. Test access and receipts stay separate from live entitlements. See backend `docs/paytabs-billing.md` for transition and reconciliation requirements.

Paid prepaid access ends according to backend policy and is labelled “Paid until period end.” Automatic renewal is off by default; enabling Repeat Billing still requires PayTabs provisioning and real sandbox verification. Existing legacy subscriptions require operator reconciliation. Code redemption no longer promises automatic cancellation of a retired provider.

## Verification and rollout

Deploy the matching backend and public callback/return configuration before exposing this dashboard build. Initial UI checks used an isolated fixture. Actual monthly and yearly sandbox payments were subsequently verified through the real backend and PayTabs hosted page, signed callbacks, 3D Secure, redirects and receipts. The hosted-mode update adds the pre-payment test-mode announcement and matching test/live receipt checks; live charging remains unverified until merchant approval.

Repository lint, a focused TypeScript-aware source lint, TypeScript (`tsc --noEmit --types vite/client --moduleResolution bundler`), all 493 dashboard Node tests and the production build passed. The existing build chunk-size advisory remains.

Checks cover checkout binding, redirect restrictions, scoped reload recovery, pending versus confirmed behavior, currency validation, plan updates and localized receipts. Browser inspection covered English/Arabic, light/dark themes, 390px mobile and desktop layouts, billing-cycle keyboard controls, receipt disclosure and subscription-code dialog Escape/focus restoration. Scoped axe-core 4.13.0 WCAG A/AA checks reported zero violations on the tested subscription, return, editor and billing views. Native 200% zoom, forced colors, changed reduced-motion preferences, screen readers and physical devices were not verified. Existing shared reduced-motion styles remain in place.

The new test-mode notice was checked again in English/Arabic desktop and 390px dark layouts. Scoped axe checks found no WCAG A/AA violations, neither mobile layout overflowed, and ArrowDown selected the yearly billing radio with keyboard focus retained. The manual accessibility checks listed above remain unverified.
