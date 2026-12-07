# Dashboard design verification

Checked 4 December 2026 against the Cobalt & Mint system in [Design.md](../Design.md). All final checks below passed after fixes and focused reruns.

## Coverage

| Check | Coverage | Result |
| --- | --- | --- |
| Dashboard routes, including the store overview | 69 routes × 8 combinations = 552 | Pass |
| Administrator overview | All 8 combinations | Pass |
| Open dialogs and client drawer | 44 states × 8 = 352 | Pass |
| Settings tabs, delivery tabs, selectors and variant fields | 20 states × 8 = 160 | Pass |
| Lower sections of long forms and detail pages | 21 routes × 8 = 168 | Pass |
| Dark-theme hover states | 6 control types × 4 = 24 | Pass |
| Permission selection with Enter and Space | 2 forms × 8 = 16 | Pass |
| Order filters, keyboard table scrolling and translated delivery controls | All 8 combinations | Pass |

The eight combinations cross English/Arabic, light/dark, and mobile **390 × 844** / desktop **1440 × 1000**. Tests ran in isolated Chromium contexts with store-owner and super-admin fixtures. The administrator overview was checked separately. Rendered tables use shared styling and contained, keyboard-focusable horizontal scrolling; visible fields use the shared form system. Portal dialogs were checked while open.

Final tested states had no detected unintended page overflow, uncaught page errors, raw translation keys, duplicate control IDs, or axe WCAG A/AA violations. Dialog titles were populated, focus stayed inside open dialogs, and Escape dismissed them. These automated checks complement the screenshot review; they do not establish complete WCAG conformance.

## Corrections made

- Replaced remaining square, shadowed table containers and legacy button treatments with the shared borders, corners, surfaces and action colors.
- Made lookup, user and store page headings consistent with the page-title hierarchy.
- Wrapped mobile analytics date filters and gave the main scrolling area keyboard access.
- Corrected dark status surfaces, premium-plan text and secondary hover contrast, including columns outside the mobile table viewport.
- Gave plan price fields unique IDs and named resource-limit controls. Named order-progress buttons and the delivery map.
- Reworked order-status filter cards as keyboard-operable buttons with pressed states and quiet shared surfaces.
- Made individual permissions and permission groups keyboard-operable, with checked/mixed states.
- Added real step titles to password-recovery dialogs and a meaningful verification-code label.
- Localized delivery controls and current-delivery copy, preserved Arabic typography, and mirrored directional icons.
- Improved banner-upload hover contrast and made the sticky settings header opaque so scrolling content cannot reduce label contrast.
- Provided initial chart dimensions to avoid transient chart-size console warnings.

All API writes were intercepted fixtures. No real store, user, payment or password record was changed. Third-party push and map content were isolated from the UI fixtures.

## Build checks

Production build, TypeScript and diff checks passed. Targeted TypeScript-aware lint reported **0 errors** and **63 existing hook-dependency warnings**. The existing large-bundle warning remains.

## Page-by-page record

Each route below passed every combination. The compact machine-readable record is [dashboard-design-checks.json](dashboard-design-checks.json).

| Route | Combinations | Result |
| --- | --- | --- |
| / | 8 / 8 | Pass |
| /addons | 8 / 8 | Pass |
| /addons/edit/qa1 | 8 / 8 | Pass |
| /addons/new | 8 / 8 | Pass |
| /admin-analytics | 8 / 8 | Pass |
| /admin-employees | 8 / 8 | Pass |
| /admin-employees/edit/qa1 | 8 / 8 | Pass |
| /admin-employees/new | 8 / 8 | Pass |
| /admin-roles | 8 / 8 | Pass |
| /admin-roles/edit/qa1 | 8 / 8 | Pass |
| /admin-roles/new | 8 / 8 | Pass |
| /analytics | 8 / 8 | Pass |
| /app-updates | 8 / 8 | Pass |
| /app-version-history | 8 / 8 | Pass |
| /billing-history | 8 / 8 | Pass |
| /billing-transactions | 8 / 8 | Pass |
| /branches | 8 / 8 | Pass |
| /business-categories | 8 / 8 | Pass |
| /business-types | 8 / 8 | Pass |
| /categories | 8 / 8 | Pass |
| /cities | 8 / 8 | Pass |
| /clients | 8 / 8 | Pass |
| /clients/qa1 | 8 / 8 | Pass |
| /delivery-areas | 8 / 8 | Pass |
| /delivery-dashboard | 8 / 8 | Pass |
| /delivery-drivers | 8 / 8 | Pass |
| /delivery-drivers/edit/qa1 | 8 / 8 | Pass |
| /delivery-drivers/new | 8 / 8 | Pass |
| /delivery-drivers/qa1 | 8 / 8 | Pass |
| /drivers/verification | 8 / 8 | Pass |
| /drivers/verification/qa1 | 8 / 8 | Pass |
| /employees | 8 / 8 | Pass |
| /employees/edit/qa1 | 8 / 8 | Pass |
| /employees/new | 8 / 8 | Pass |
| /followers | 8 / 8 | Pass |
| /global-addons | 8 / 8 | Pass |
| /global-categories | 8 / 8 | Pass |
| /global-products | 8 / 8 | Pass |
| /notifications | 8 / 8 | Pass |
| /orders | 8 / 8 | Pass |
| /orders/batch-assign | 8 / 8 | Pass |
| /orders/qa1 | 8 / 8 | Pass |
| /orders/settlement | 8 / 8 | Pass |
| /plans-management | 8 / 8 | Pass |
| /products | 8 / 8 | Pass |
| /products/edit/qa1 | 8 / 8 | Pass |
| /products/new | 8 / 8 | Pass |
| /products/qa1 | 8 / 8 | Pass |
| /profile-settings | 8 / 8 | Pass |
| /promocodes | 8 / 8 | Pass |
| /promocodes/edit/qa1 | 8 / 8 | Pass |
| /promocodes/new | 8 / 8 | Pass |
| /promotions/history | 8 / 8 | Pass |
| /reported-reviews | 8 / 8 | Pass |
| /reviews | 8 / 8 | Pass |
| /roles | 8 / 8 | Pass |
| /roles/edit/qa1 | 8 / 8 | Pass |
| /roles/new | 8 / 8 | Pass |
| /send-promotion | 8 / 8 | Pass |
| /settings | 8 / 8 | Pass |
| /store-settings | 8 / 8 | Pass |
| /stores | 8 / 8 | Pass |
| /stores/qa1 | 8 / 8 | Pass |
| /stores/verification | 8 / 8 | Pass |
| /subscription | 8 / 8 | Pass |
| /subscription-codes | 8 / 8 | Pass |
| /towns | 8 / 8 | Pass |
| /usage | 8 / 8 | Pass |
| /users | 8 / 8 | Pass |

## Visual evidence

- [Desktop order filters and table](/Users/royal/.codex/visualizations/2026/12/04/01a241a1-9c08-74d0-9d0e-f914bed1b1b3/verified-dashboard-orders-desktop.png)
- [Arabic mobile product table](/Users/royal/.codex/visualizations/2026/12/04/01a241a1-9c08-74d0-9d0e-f914bed1b1b3/verified-dashboard-products-arabic-mobile.png)
- [Arabic mobile category dialog](/Users/royal/.codex/visualizations/2026/12/04/01a241a1-9c08-74d0-9d0e-f914bed1b1b3/verified-dashboard-category-arabic-modal.png)
- [Mobile settings below the fold](/Users/royal/.codex/visualizations/2026/12/04/01a241a1-9c08-74d0-9d0e-f914bed1b1b3/verified-dashboard-store-settings-mobile.png)

## Motion follow-up

The subsequent animation pass retained this layout baseline and added targeted browser checks for the animated auth illustration, store/admin overview entrances, and centered dialogs/end drawers in all eight combinations. Pause/resume and stored preference, the 1000px artwork breakpoint, 320/390px mobile, keyboard-immediate behavior, reduced motion, modal focus/Escape, contrast and overflow passed. See the Motion section in [Design.md](../Design.md) for timing and behavior.

## Sidebar alignment and scrollbar follow-up

Collapsed icons are centered in their active/inactive buttons and the rail, with balanced native scrollbar gutters. The sidebar scrollbar uses a transparent track and a 6px rounded muted thumb. It appears during scrolling, then hides after one second of inactivity without moving the icons. Checked 16 Chromium states: EN/AR, light/dark, expanded/collapsed desktop and 320/390px mobile menus. Wheel and keyboard scrolling, idle hiding, center coordinates, stable layout, reduced motion, and runtime checks passed. Scrollbars were explicitly enabled in headless Chrome for visual verification. TypeScript, targeted lint, and the production build passed; the existing bundle-size advisory remains.

## Centered confirmation icons and logout dialog

Shared confirmation/status symbols are centered in the dialog body. Logout is centered horizontally and vertically, with centered explicit logout text, a red symbol and red action, and a neutral Cancel action that receives initial focus. Verified 32 dialog states across EN/AR, light/dark, 320×740, 390×844, 844×390 landscape and 1440×1000 desktop. Plan-confirmation icon centers and logout dialog/icon centers match the viewport or panel axis. Contrast/axe checks, 44px action targets, keyboard focus trapping, cancellation, Escape, pending disabled buttons and confirmed logout redirect passed in all 16 modes. Cancel/Escape issued no logout request; the confirmed request was intercepted by the isolated fixture. TypeScript, targeted lint and production build passed. No real plan or account state was changed.

## Hospitality home banner

The store/admin home now begins with a bilingual hospitality banner, a fictional young adult male host in a casual cobalt T-shirt, and a permission-aware link. There is no food imagery. The transparent source portrait and clothing edit were reviewed at native resolution, including face and hands. A 960×720 WebP of about 56KB is used in the app; the full-resolution PNG master remains in `output/imagegen/`.

Verified 32 Chromium fixture states: store owner/super admin × EN/AR × light/dark × 320/390/768/1440px. Image loading, localized copy, a 44px action, no photo/text overlap, no horizontal overflow, keyboard navigation, reduced motion, and WCAG A/AA axe checks passed without runtime or console warnings. Twelve employee/admin permission profiles passed, including the existing employee catalogue-read fallback and admins with/without store-view permission. TypeScript, targeted lint and production build passed.

## Brown-surface removal

Dark secondary surfaces now use cool cobalt `#23345B`. Setup, plan cards, auth, warning/confirmation symbols, and legacy amber/yellow/orange status or hover surfaces no longer use brown/olive fills. Yellow warning labels remain meaningful on cool backgrounds.

A dark-theme sweep covered all 69 dashboard routes in English at 1440px and Arabic at 390px (138 states), inspecting rendered backgrounds for the removed brown/olive range. No matching opaque backgrounds, page-wide overflow, or runtime errors were found. Four focused EN/AR × 390/1440px checks verified the incomplete setup surface and an open confirmation dialog, including contrast/accessibility checks. Tests used isolated populated fixtures and browser emulation; no real records were changed.

## Premium sidebar alignment follow-up

Premium-row follow-up: locked sidebar buttons now share start-aligned text and vertically centered grid items with regular links. Crowns stay in the trailing column and no longer shift labels or sit above the icon center. A BASIC-plan fixture verifies analytics, feedback, promo codes, clients, and followers in EN/AR, light/dark, 390px mobile and 1440px desktop; desktop checks also cover collapsed icons and hidden crowns. Locked actions still navigate to the subscription page.

## Cobalt & Yellow theme and deeper sidebar

The latest approved palette uses yellow `#F3C94D` as secondary and mint `#CDE8D5` as accent. The sidebar uses the deeper cobalt shade `#1B2C68`, with yellow selection/logo, off-white labels, blue hover states, and a mint scrolling thumb. Shared theme/Tailwind values, mobile selection, setup surfaces, subscription cards, and the auth story use the new roles. Semantic success/error colors remain meaningful.

Verified 64 populated-fixture Chromium states: overview/setup, products, add-ons, product form, category dialog, subscription, plan management, and login × EN/AR × light/dark × 390/1440px. No WCAG A/AA axe violations, page-wide overflow, or runtime errors were found. TypeScript and the production build passed. Targeted lint has no errors and two existing hook-dependency warnings in the subscription screens. The existing build bundle-size advisory remains. See [Design.md](../Design.md) for current colors; earlier screenshots above document the previous palette.

## Mobile sidebar opening and closing

Verified eight transition states: EN/AR × light/dark × 320/390px. Browser measurements confirm a running `translate` transition and intermediate on-screen positions during both opening and closing, plus intermediate backdrop opacity in both directions. Close button, Escape, backdrop click, navigation selection, rapid reversal, focus restoration, closed-menu inert state, desktop resizing, and reduced motion passed. The backdrop remains mounted to support its exit fade and does not intercept input when closing. TypeScript, layout lint, and the production build passed.

## Mobile dashboard and bottom navigation follow-up

Verified locally in Chromium with isolated populated API fixtures. These are browser-emulated screens; physical iOS/Android devices were not tested. No real records were changed.

| Check | Coverage | Result |
| --- | --- | --- |
| Narrow route sweep | All 69 routes at 320×844, English/light and Arabic/dark (138 states) | No page-wide overflow, runtime errors, or WCAG A/AA axe violations; tables stay inside scroll containers |
| Bottom navigation and full menu | Store owner and super admin; EN/AR; light/dark; 320, 390, 430, 768px portrait and 844×390 landscape (40 states) | Correct destinations, active states, 44px targets, focus trapping/restoration, Escape, current-route dismissal, desktop resizing, reduced motion |
| Restricted employees | No order permission, orders.view, orders.update | Order shortcut follows permissions; product shortcut matches the existing sidebar |
| Modal and drawer | Category form and client history, EN/light and AR/dark, 320/390px portrait and 844px landscape (12 states) | Inside viewport, no horizontal overflow, trapped focus, Escape, no axe violations |
| Utility interactions | EN/AR at 320px | Logout from menu, search shortcut over menu, nested-route active states, language switching |

The bar occupies its own flex row below the main scroll region. Its top edge meets the main region's bottom edge on every route, so it does not cover table pagination or form actions. Closed mobile navigation is inert. Route changes reset the main scroll position. Store Settings now has one main landmark; focused reruns passed in both languages. Compact modal form actions stack below 381px to keep long Arabic labels readable; the category form uses this shared pattern. TypeScript, targeted lint, and the production build passed. The existing bundle-size advisory remains.

- [English mobile dashboard](/Users/royal/.codex/visualizations/2026/12/04/01a241a1-9c08-74d0-9d0e-f914bed1b1b3/mobile-dashboard-bottom-nav-en.png)
- [Arabic dark mobile dashboard](/Users/royal/.codex/visualizations/2026/12/04/01a241a1-9c08-74d0-9d0e-f914bed1b1b3/mobile-dashboard-bottom-nav-ar.png)


## Business-owner auth illustration and footer — 2026-12-05

The selected headline is “منصّة واحدة. رؤية أشمل.” / “One platform. A clearer view.” Teams, customers and operations replace food-oriented messaging. A new transparent cobalt/mint business-workspace illustration replaces the large logo tile; the application logo stays unchanged. The one-time CSS entrance settles in 3.8 seconds, without a pause control. Reduced motion and hidden mobile artwork have no illustration animation.

Verified 28 isolated Chromium configurations: EN/AR × light/dark × 320×844, 390×844, 1000×800, 1440×1000, 1000×650, 1280×720 and 1920×1080. Asset loading, exact localized headline, no page-wide overflow, copy/art/footer separation, at least 24px footer clearance, finite motion, reduced motion, WCAG A/AA axe checks and runtime checks passed. Independent EN/AR animation samples confirmed movement followed by a finished, fully opaque image at 3.8 seconds. The footer uses a reserved grid row and wrapping labels, avoiding the reported clipping.

Login errors/success, password visibility, registration, email verification with Arabic code normalization, and the complete password recovery flow passed using API fixtures. No real accounts were changed. Lint, targeted auth lint, TypeScript and 39 Node regression tests passed. The normal build hits a local `node_modules/.vite-temp` permission error; the production build passed with `npm run build -- --configLoader runner`. Browser checks use emulation, not physical devices.


## Continuous auth illustration — 2026-12-05

The illustration now repeats a seamless six-second float after its entrance. The image stays opaque, while the caption and check animate only once. Story hover or form focus pauses only the repeating float and resumes it afterward. Reduced motion and the mobile-hidden story have no illustration animation; the previously removed pause/play button remains absent.

Twelve Chromium fixture configurations (EN/AR × light/dark × 390×844, 1000×650 and 1440×1000) passed. Checks sampled multiple loop iterations and both sides of the loop boundary, verified full opacity, changing transforms, hover/focus pause and resume, reduced motion, mobile inactivity, footer clearance and no horizontal overflow or runtime errors. One desktop profile also ran for an additional real-time loop. Lint and the production build with `--configLoader runner` passed; the default loader still encounters the existing local `.vite-temp` permissions issue. No authentication logic changed.


## Dashboard identity and plan checks — 2026-12-05

The home banner now uses the approved business-owner slogan in EN/AR. The shared wordmark reads “فضلوس.” in Arabic and “fadlos.” in English, including authentication and expanded navigation. Desktop store identity pairs the logo with its localized name, with initials for missing/broken images. Saving settings refreshes the shared profile. The collapsed rail retains its mark; admins retain platform identity.

Eight dashboard configurations (EN/AR × light/dark × 390/1440px) passed home slogan, localized wordmark, logo loading, mobile-menu, contained layout, and subscription check visibility tests. All Premium checks render navy `#202A44` on mint `#CDE8D5`, fixing the generic panel background override that made white checks invisible. Subscription WCAG A/AA axe checks passed in all eight configurations; no runtime errors occurred. Two auth configurations verified the localized wordmark. Separate EN/AR fixtures passed missing/broken logo fallbacks, updated profile identity after a single mocked settings save, and collapsed-rail behavior; an admin fixture verified merchant identity is omitted. No real settings or subscriptions were changed.

## Live greeting checks — 2026-12-05

Sixteen controlled-clock browser cases covered EN/AR and merchant/admin home views at the 05:00, 12:00, 18:00 and midnight boundaries. The greeting changed while the same page remained mounted; midnight updated the localized date. Focus after a clock change refreshed the greeting immediately. The heading uses the browser's local timezone, a minute refresh and visibility/focus listeners with cleanup. Late night remains an evening greeting until 05:00.

TypeScript, repository lint, production build with `--configLoader runner`, and 22 affected Node regression tests passed. Targeted TypeScript-aware lint has no errors and three existing hook-dependency warnings in store/subscription settings. The default build loader still hits the existing local `.vite-temp` permission issue.


## Promotional notification wording — 2026-12-05

Subscription limits, usage, permissions, compose and history copy now use “إشعارات ترويجية” / “Promotional notifications”. Compose help explains that the monthly allowance counts sends and one send may reach multiple recipients. Internal resource/API keys and quota behavior remain unchanged.

Eight Chromium fixture configurations (EN/AR × light/dark × 390/1440px) passed across subscription, send, history and usage views (32 page states). Checks verified the new wording, monthly limit label, visible send-count explanation, no old advertising labels, no page-wide overflow, and no runtime errors. Compose WCAG A/AA axe checks passed in all eight configurations. Lint and production build with `--configLoader runner` passed; targeted lint reports one existing hook-dependency warning. The default build loader retains its existing local `.vite-temp` permission issue. No notifications were sent.


## Toolbar hover alignment — 2026-12-06

Theme icons, language contents and compact account avatars are centered inside rounded hover surfaces. Directional separators sit outside the button background; account-label margins no longer offset the wider account group. Changes are scoped to the dashboard toolbar.

Sixteen isolated Chromium fixtures passed: EN/AR × light/dark × 320/390/1200/1440px, including account labels both hidden and visible. Measurements confirmed balanced padding, centered contents (within 0.6px), unchanged button positions on hover, matching notification-icon alignment, and no page-wide overflow or runtime errors. One font-loading-stalled case was rerun with a bounded font wait and passed. Lint and the production build with `--configLoader runner` passed; the default loader still encounters the existing local `.vite-temp` permission issue. No live accounts or profile data were changed.

## Full banner portrait — 2026-12-06

Mobile image sizing now contains the original portrait instead of cropping it. Below 600px, copy and artwork stack, with the portrait at its natural 4:3 ratio and a 320px width cap. Wider layouts retain columns. The existing asset, copy, permissions and destinations are unchanged.

Thirty-two isolated Chromium administrator-home fixtures passed: EN/AR × light/dark × 320/403/599/600/767/768/1024/1440px. Checks verified the image fits inside the banner, copy/art separation, RTL, loaded image dimensions, the existing stores destination, 44px action height, and no horizontal overflow or runtime errors. English and Arabic 403px screenshots were visually reviewed for complete hands and tablet. Four focused axe WCAG A/AA/2.1 AA/2.2 AA checks passed; keyboard Tab reached the banner action with a visible focus outline. Reduced motion was enabled throughout. Lint passed. Production build passed with `--configLoader runner`; the default loader remains blocked by local `.vite-temp` permissions, and the existing bundle-size advisory remains.

This focused audit does not establish full WCAG conformance. Manual screen-reader testing, physical-device testing, native browser zoom, forced colors and pa11y were not performed for this change. No live data was modified.

## Six-box email verification — 2026-12-07

The email-verification screen now has six individually named numeric inputs in a labeled fieldset. The visual order stays LTR in both languages. Typing advances focus; Backspace/Delete and arrows support correction; full-code paste or autofill fills all six fields. Arabic/Persian digits normalize through the existing helper. Verification still requires an explicit submit and sends the same six-digit payload. Pending operations disable editing, and each field references the visible verification error.

Five new Node regression tests cover typing/replacement, full-code paste from a middle field, Arabic/Persian input, autofill/truncation, correction and bounded arrows. All 61 repository Node tests, TypeScript and source lint passed. The full `npm run lint` remains blocked by 180 pre-existing errors in the unchanged vendored `.agents/scripts` files; lint configuration was not relaxed. The production build passed with `--configLoader runner`; the default loader retains its local `.vite-temp` permission failure. Existing CSS/bundle advisories remain.

Eight live local-browser states passed EN/AR × light/dark × 320/1440px layout checks, including ordered, non-overlapping boxes and no page overflow. Keyboard input, auto-advance, correction, full Arabic-code paste, incomplete-code submit disabling and API error feedback were exercised against an isolated local auth fixture. Two submissions reached that fixture with the exact `123456` payload; no production verification request was used for these tests. Four component renders using actual auth CSS/localizations passed axe WCAG A/AA/2.1 AA/2.2 AA; pa11y WCAG2AA passed on the Arabic light component. These are focused component audits, not complete page or WCAG conformance claims. Manual screen-reader, physical-device, native browser zoom and forced-color checks were not performed.

## Store settings navigation alignment — 2026-12-07

The settings section buttons previously inherited centered justification from the shared button class, so icons and labels moved horizontally with description length. A scoped desktop grid now reserves a consistent 24px icon column and start-aligned text column. Arabic mirrors the columns. Descriptions can wrap; mobile retains its horizontal icon navigation. Each button exposes the selected section with `aria-pressed` and the navigation has a localized name.

Eight isolated owner fixtures passed EN/AR × light/dark × 390/1440px. Desktop icon centers and text starts align within 1px; mobile/desktop have no page overflow. All six sections switched correctly with one pressed button. Space activation and visible keyboard focus passed. Four scoped axe WCAG A/AA/2.1 AA/2.2 AA audits passed; reduced motion was enabled. Screenshots were reviewed in EN/light and AR/dark. No API writes were made. Manual screen-reader, native zoom, physical-device and forced-color checks were not performed.

TypeScript, source lint, all 61 Node regression tests and production build with `--configLoader runner` passed. Full repository lint still reports the same 180 errors in unchanged vendored `.agents` scripts; checks were not relaxed. Existing build-loader permission and CSS/bundle advisories remain.


## Driver settings vertical layout — 7 December 2026

The maximum active orders field, driver hiring card and commission settings now share one column at every viewport width. Removed the commission row's two-column span to prevent an implicit second grid column. No values, validation, permissions or save behavior changed.

Sixteen isolated Chromium fixtures passed EN/AR × light/dark × 320/768/1024/1440px. The three rows align and stack with at least 24px separation and no page overflow. Tab reaches the hiring checkbox after the maximum-orders input; Space toggles it both ways. Four scoped axe WCAG A/AA/2.1 AA/2.2 AA checks passed; reduced motion was enabled. EN/light and AR/dark screenshots were reviewed, including visible checkbox focus. No real API writes or runtime errors occurred. Manual screen-reader, native zoom, forced-color and physical-device checks were not performed.

TypeScript, source lint, 61 Node tests and production build with `--configLoader runner` passed. Full repository lint retains the same 180 errors in unchanged vendored `.agents` scripts; no checks were weakened. Existing build advisories remain.


## Verification documents and layout — 7 December 2026

Verification is a single-column flow with the commercial register number above the document. PDF previews use a compact name/type row and a shared View/Change footer; images remain contained. The acknowledgment precedes the final submit button. Owner and administrator views share the PDF-aware document preview. The existing multipart field name and endpoint remain unchanged; the backend already accepts PDF and checks its signature on the private R2 upload path. No backend changes were needed.

Five new Node tests cover PDF/image types, empty/oversized documents, unsupported MIME types, PDF data/signed URLs and image URL detection. All 66 Node tests passed. TypeScript, source lint and the production build with `--configLoader runner` passed. Full repository lint retains the same 180 errors in unchanged vendored `.agents` scripts; no checks were weakened. Existing build advisories remain.

Thirteen isolated Chromium scenarios passed: EN/AR × light/dark × 320/1440px, rejected/pending/approved owner states, and EN/light + AR/dark administrator review. Tests covered keyboard file selection, PDF/image replacement, localized invalid-type/size feedback, keeping the prior valid file, the final action position, no page overflow, multipart PDF payload, upload failure/retry and pending confirmation. All writes were intercepted; no real verification records changed. Five scoped axe WCAG A/AA/2.1 AA/2.2 AA audits passed, including the rejected state. An existing rejected-notice contrast failure was corrected using the semantic rose surface. The final owner card was visually reviewed in EN/light and AR/dark. Reduced motion was enabled. Manual screen-reader, native zoom, forced-color and physical-device checks were not performed.


## Business-category checkmarks — 7 December 2026

Removed the shared panel styling from the category indicator, which forced a white surface under a white icon. Selected categories now show a cobalt check on a white circular badge. Buttons expose `aria-pressed`; read-only buttons use native `disabled`. Eight isolated Chromium fixtures passed EN/AR × light/dark × 390/1440px, including computed icon/background separation, check/plus states, Space toggling and no page overflow. Four scoped axe checks passed. TypeScript, source lint, all 66 Node tests and production build passed; the existing 180 full-lint errors remain unchanged. Reduced motion was enabled; native zoom, forced colors, screen-reader and physical-device checks were not performed. No real API writes occurred.


## Compact business-type picker — 7 December 2026

Replaced large nested clickable cards with a labeled native radio fieldset. Seven known business types have distinct Lucide icons; unknown types fall back to a store icon. Container-based one/two-column rows keep a stable 68px minimum height, start alignment and a selected/focus state without rotation or scaling. Changing a type retains the existing dependent-category reset behavior. Four new Node behavior tests passed; all 70 Node tests, TypeScript, source lint and production build passed. Twelve isolated Chromium fixtures passed EN/AR × light/dark × 320/768/1440px, including unique icons, one checked value, ArrowDown selection, cleared category selection, visible focus, no page overflow and scoped axe audits. Native zoom, screen-reader, forced-color and physical-device checks were not performed. Full-lint baseline errors and existing build advisories remain.


## Store identity link and commission explanation — 7 December 2026

The toolbar company logo/name is one `/store-settings` link for business users who can view store settings. Administrator identity and identities without the view permission remain static. The link has a 44px minimum target, current-page state and visible keyboard focus. Freelance commission copy explains that deductions apply to delivery fees, with percentage (20 EGP, 10%, driver 18), fixed (20 EGP, 5 EGP, driver 15) and no-commission examples in both languages. No commission calculation, saved value or permission changed.

Eight isolated Chromium fixtures passed EN/AR × light/dark × 390/1440px. Checks covered link destination/Enter activation, visible focus and target size, three example rows with correct numbers, readable normal text, no page overflow and scoped axe checks. TypeScript, source lint, all 70 Node tests and production build passed. Known full-lint errors/build advisories remain. Reduced motion was enabled; native zoom, forced-color, screen-reader and physical-device checks were not performed. No real API writes occurred.
