# Installable Fadlos Dashboard

The business and admin origins install independently with the same **Fadlos Dashboard** name. Account → Install app invokes the captured native browser prompt. A rejected, missing or unsupported prompt opens localized instructions; standalone mode labels the item App installed. iOS/iPadOS instructions use Safari Share → Add to Home Screen. Safari on Mac uses File → Add to Dock.

A single root module service worker (`push-worker.js`) is shared by PWA startup and Firebase notifications. Startup and push setup use a memoized registration promise. Registering it does not request notification permission or subscribe to push. Existing account binding, foreground deduplication, notification-click validation and logout handling remain in place. iPhone/iPad web push requires iOS/iPadOS 16.4+, Home Screen installation, and permission from an explicit user gesture. SSE continues to update the open dashboard; push delivery is separate.

The worker only intercepts same-origin GET navigations, leaving API and mutation traffic alone. Navigations use the network and preserve HTTP errors. A network failure returns a self-contained offline document with status 503 and Cache-Control: no-store. The offline screen reads only saved language/theme preferences; it embeds its art and has no external dependencies, polling, automatic retry, API cache or write queue. Skip-waiting/client claim is safe here because no versioned app shell is cached. Do not add a competing root worker.

## Branding and launch screens

Manifest and Apple Home Screen names are Fadlos Dashboard. App icons are the approved yellow mark (#f3c94d) on brand blue (#3155d9), padded within maskable safe bounds. Android derives its native launch screen from the manifest's background/theme/icon values. Apple receives portrait and landscape startup PNGs, selected with screen-size/pixel-ratio media queries. No artificial splash delay is added.

Regenerate icon/startup assets on macOS with `swift scripts/generate-pwa-assets.swift "$PWD"`. The script reads the existing approved logo and prints startup-image links for supported screen sizes. Keep index.html links, manifest icon paths, and the embedded offline-page image in sync if branding changes. Startup files are static CDN assets; there is no new server process or polling.

## Release verification

Use the existing Vite CSR build for both dashboard apps. Purge each Cloudways application's Cloudflare cache after deployment. Verify manifest and icon URLs, the new entry script, account-menu installation, a 320px layout, and notification-regression tests. Browser installation events are feature detected and prompts require user action. Never infer OS installation solely from an accepted prompt.

References: [Chrome install criteria](https://web.dev/articles/install-criteria), [PWA install prompt](https://web.dev/learn/pwa/installation-prompt), [Apple launch images](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html), [iPhone/iPad web push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
