# PayTabs EGP checkout

The business dashboard uses the backend PayTabs test checkout. No payment SDK, client token, server key or card data belongs in the dashboard. Remove obsolete `VITE_PADDLE_CLIENT_TOKEN` configuration from future builds.

## Prices and catalog

| Plan | Monthly EGP | Yearly EGP |
| --- | ---: | ---: |
| Free | 0 | 0 |
| Pro | 270 | 2,690 |
| Premium | 1,350 | 13,450 |

The backend catalog remains authoritative. Yearly cards retain the monthly equivalent with the full annual charge below it. Unmigrated non-EGP catalogs are rejected rather than relabelling old USD amounts as EGP. Plan editing fixes currency to EGP and sends only changed prices, features and limits. Legacy receipts preserve their recorded currency.

## Payment flow

1. A signed-in owner creates checkout with a plan and interval. The backend returns `provider: paytabs`, `environment: test`, a local UUID and a hosted checkout URL. The browser saves only the UUID under a store-scoped key and navigates to the HTTPS Egypt PayTabs payment path. Caller-controlled or foreign redirect URLs are rejected.
2. The backend verifies the signed callback and independently queries PayTabs before granting access. A browser success parameter is never accepted as confirmation.
3. Set the backend's `PAYTABS_RETURN_URL` to its HTTPS `/api/v1/subscriptions/paytabs/return` endpoint and `PAYTABS_PORTAL_RETURN_URL` to the test business dashboard's HTTPS `/checkout` route. The server issues HTTP 303 with only the validated UUID as `checkoutId`; no customer/payment details are forwarded. Without the optional portal setting the API retains its pending JSON message.
4. The public `/checkout?checkoutId=<UUID>` page offers subscription management without loading a payment SDK. On the signed-in subscription page, recovery reconciles that UUID (or the store's saved UUID). If sign-in is required, open Subscription afterward; the original browser retains its store-scoped pending UUID.
5. Success requires a confirmed backend receipt and effective PayTabs usage bound to the same checkout UUID. Finite retry handles delayed updates; unresolved checkout stays pending and blocks another charge. Sync retries verification. Another store's or unknown UUID is rejected and cleared locally without granting access.

Paid prepaid access ends according to backend policy and is labelled “Paid until period end.” Automatic renewal is off by default; enabling Repeat Billing still requires PayTabs provisioning and real sandbox verification. Existing legacy subscriptions require operator reconciliation. Code redemption no longer promises automatic cancellation of a retired provider.

## Verification and rollout

Deploy the matching backend with its EGP catalog migration and public callback/return configuration before exposing this dashboard build. No production deployment or real PayTabs transaction was performed in this dashboard task. Hosted navigation, returns and verification were exercised using an isolated browser fixture with mocked API responses; no real customer accounts or financial records changed.

Repository lint, a focused TypeScript-aware source lint, TypeScript (`tsc --noEmit --types vite/client --moduleResolution bundler`), all 491 dashboard Node tests and the production build passed. The checkout component tests were rerun after the final callback dependency cleanup. The existing build chunk-size advisory remains.

Checks cover checkout binding, redirect restrictions, scoped reload recovery, pending versus confirmed behavior, currency validation, plan updates and localized receipts. Browser inspection covered English/Arabic, light/dark themes, 390px mobile and desktop layouts, billing-cycle keyboard controls, receipt disclosure and subscription-code dialog Escape/focus restoration. Scoped axe-core 4.13.0 WCAG A/AA checks reported zero violations on the tested subscription, return, editor and billing views. Native 200% zoom, forced colors, changed reduced-motion preferences, screen readers and physical devices were not verified. Existing shared reduced-motion styles remain in place.
