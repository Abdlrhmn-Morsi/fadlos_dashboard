# Fadlos dashboard design

Updated: 20 December 2026

## Purpose and audience

The dashboard and authentication flow serve store owners and their employees managing daily operations, and administrators overseeing the Fadlos platform. It should feel professional, calm, trustworthy, and immediately useful. English and Arabic, light and dark themes, and small screens are equal parts of the design.

The supplied Vondera dashboard is the structural reference: persistent navigation, a compact utility bar, a personal greeting, clear alerts, generous work surfaces, and focused actions. The approved **Cobalt & Yellow (05)** brand reference supersedes the earlier Cobalt & Mint and terracotta explorations. Its six colors apply throughout the dashboard, every operational page, and authentication.

## Visual foundation

| Brand role | Exact color | Use                                           |
| ---------- | ----------- | --------------------------------------------- |
| Brand      | `#3155D9`   | Logo mark, navigation, charts, brand emphasis |
| Action     | `#2442B5`   | Primary buttons and accessible links          |
| Secondary  | `#F3C94D`   | Selected navigation, setup, plan, and auth surfaces |
| Accent     | `#CDE8D5`   | Small supporting highlights and mint details |
| Background | `#F7F9F5`   | Application canvas                            |
| Text       | `#202A44`   | Headings, labels, and text on yellow surfaces |

The shared source of truth is `src/styles/brand.css`, with matching Tailwind theme values in `src/index.css` and `tailwind.config.ts`. Semantic error and order-state colors remain available. Yellow is never used as small text on a light background.

| Dashboard token    | Light     | Dark      |
| ------------------ | --------- | --------- |
| `--dash-bg`        | `#F7F9F5` | `#111A2B` |
| `--dash-surface`   | `#FFFFFF` | `#1B263D` |
| `--dash-ink`       | `#202A44` | `#F1F5FF` |
| `--dash-muted`     | `#53627B` | `#B3C0D5` |
| `--dash-line`      | `#DFE5E7` | `#34415A` |
| `--dash-accent`    | `#2442B5` | `#A6BBFF` |
| `--dash-accent-bg` | `#EDF2FF` | `#25365D` |

The sidebar uses deep cobalt (`#1B2C68`, a darker navigation shade of the brand) in both themes. Its active row uses yellow (`#F3C94D`) with navy (`#202A44`) text; inactive text is off-white and hover rows use action blue (`#2442B5`). Cards use 12px corners, controls and navigation use 8–9px, and temporary overlays use 16px. Yellow differentiates helpful setup and subscription surfaces, with pale yellow in light mode and cool cobalt tints in dark mode for quieter cards. Mint is reserved for small accents and semantic success feedback. Avoid ornamental glows, excessive gradients, and heavy card shadows. The chart's area fill communicates actual revenue data.

The existing logo silhouette is preserved and recolored at render time through a CSS mask in the shared `BrandLogo` component. The wordmark follows the chosen language: “fadlos.” in English and “فضلوس.” in Arabic. The Arabic wordmark uses IBM Plex Sans Arabic, natural tracking and enough line height to preserve glyphs; collapsed navigation still displays only the unchanged mark.

## Typography and rhythm

- English: Plus Jakarta Sans. Arabic: [IBM Plex Sans Arabic](https://www.ibm.com/design/language/typography/typeface/), loaded at weights 400, 500, 600, and 700. Arabic uses natural tracking and a generous line height. The English Fadlos wordmark retains Plus Jakarta Sans; its Arabic counterpart uses IBM Plex Sans Arabic.
- Page heading: 24–32px, weight 650. One `h1` per dashboard.
- Section and panel headings: 14px, weight 650, sentence case.
- Primary metrics: 23–32px, weight 650, tabular numerals; currency is secondary.
- Body: 12–13px. Supporting labels: 10–11px, with deliberate contrast.
- Only the small workspace eyebrow and navigation groups use uppercase. Arabic has no artificial letter spacing.
- Use a 4px spacing rhythm. Desktop page padding is 32px; panel gaps are 24px; metric gaps are 16px. Cards use 20–24px padding.

## Shared application shell

The browser tab title is “فضلوس”, without diacritics or an English prefix, across both dashboard portals and authentication routes.

The 256px sidebar contains the Fadlos wordmark, grouped navigation, permission/plan indicators, and a separated sign-out action. It can collapse to an 80px rail. Current navigation uses a yellow row with a navy label and an `aria-current` state. Page icons use Lucide outlines at stroke weight 1.7; navigation uses 20px icons at 1.8. Route-specific symbols distinguish products, receipts, people, branches, delivery, geography, approvals, and financial tools. Navigation labels remain mounted while opacity and translation animate. The sidebar width and main-content offset share a 240ms cubic-bezier(.22, 1, .36, 1) transition. In the collapsed rail, the 38px Fadlos mark stays visible while the wordmark fades and contracts. A named expand/collapse button stays at the rail boundary. Reduced-motion preferences remove these transitions; mobile navigation always opens at full width.

Toolbar buttons center their content inside rounded hover/focus surfaces. Theme icons and compact account avatars use balanced inline padding; separators sit in the gap outside the hover background, mirrored in RTL.

The desktop utility bar is 76px high. It contains store identity, page search, language and theme controls, account access, and notifications. At desktop widths, a 36px store logo sits next to its localized name. Missing or broken images show initials from that name. The company logo/name links to `/store-settings` for business users with store-view permission, with a visible focus outline and a 44px target. Administrator identity remains static. Saving store settings refreshes the shared profile so the logo/name update immediately; administrator identity stays separate. Search supports Command/Ctrl+K, filters the routes already present in the user's authorized navigation, and uses a native modal dialog for keyboard focus, Escape, and focus restoration. Locked features remain subscription actions in the sidebar.

Collapsed navigation icons are centered in their buttons and aligned with the rail's center. The sidebar reserves balanced scrollbar gutters so icons and labels do not move when scrolling starts. Its native scrollbar has a transparent track and a 6px rounded mint thumb, shown during scrolling and hidden after one second of inactivity. It supports wheel, touch, keyboard, and native thumb dragging; Firefox uses its thin native scrollbar fallback. Sidebar scroll visibility is scoped to navigation and does not change table or main-content scrollbars.

Premium/locked buttons share the same start-aligned label column and vertical centering as ordinary navigation links. Their crown sits in the trailing grid column, centered vertically; RTL mirrors this arrangement. In the collapsed rail, the crown and label are hidden while the main icon remains centered. Locked actions continue to open the subscription page.

Notifications use the same neutral surfaces and accent language. Sound and browser alerts use compact labeled switches with explicit On/Off states. A small test-sound action sits next to the sound switch. Turning sound off pauses playback and remembers the choice for that account in this browser. Off, blocked or unavailable alert states appear beside the bell as a slim, single-line status chip that opens the panel. When both are off, use “Alerts off” with the detailed states in its accessible label and tooltip; below 360px retain the crossed-out icon and accessible label. Avoid stacked labels and an enclosing warning box; opening the panel does not enable alerts. Blocked browser permission points to site settings. The dropdown has a visible close action, an unread count, a meaningful empty state, and Escape/outside-click dismissal. On small screens it spans the available viewport width. The sign-out dialog uses a concise explanation and clear cancel/confirm choices.

Confirmation/status symbols are horizontally centered in the shared dialog body. Logout uses a native dialog centered on both viewport axes, with a centered red logout symbol, centered “Log out?” title and explicit account-logout message, a neutral Cancel action, and a red Log out action. Arabic carries the same meaning. The cancel action receives initial focus; native focus trapping and Escape dismissal remain available. Portrait/landscape layouts retain viewport margins and 44px action targets. Layout changes do not submit plan updates or change the logout endpoint.

## Business home banner

Both dashboard home views begin with a compact business banner, before the personal greeting. It uses the approved headline “منصّة واحدة. رؤية أشمل.” / “One platform. A clearer view.” and supporting copy about teams, customers and daily operations. The visual is a generated fictional young adult male host in a casual cobalt T-shirt, holding a tablet and making a welcoming gesture. It contains no food imagery. His identity, youthful age, pose and natural photo texture are preserved through the clothing edit; the portrait was reviewed at native resolution, including face and hands.

The full-resolution transparent PNG master is retained in `output/imagegen/hospitality-host-casual-master.png`. The application imports the optimized 960×720 transparent WebP in `src/assets/dashboard/hospitality-host.webp` (about 56KB). Deep cobalt, yellow type/action, and a mint arch frame the portrait. Every viewport contains the full waist-up composition, including both hands and the tablet. Below 600px, the portrait sits below the copy at its natural 4:3 ratio, capped at 320px wide; wider layouts keep separate columns. Readable copy and a 44px action remain available. RTL mirrors the layout. There is no carousel, invented testimonial, service metric, or new API request.

The action respects existing permissions: store settings for authorized business managers, orders or catalogue for employees, and stores for authorized admins. Omit the action when no relevant destination is allowed. Semantic links support keyboard navigation and a visible mint focus outline. The existing restrained overview entrance and reduced-motion behavior also apply to the banner.

Dark secondary surfaces use cool cobalt `#23345B`; warning surfaces use the shared cool blue token. Do not introduce brown/olive surfaces for setup, plans, warnings, dialogs, or auth in dark mode. Yellow remains a readable accent and semantic warning cue.

## Store dashboard

Content follows the order in which a store operator needs it:

1. **Greeting and action.** Personal greeting based on the browser's local clock: morning from 05:00–11:59, afternoon from 12:00–17:59, evening from 18:00–04:59. Greeting and date update every minute and on window focus or returning to a visible tab, without reloading. A short introduction, current date, and an Add product action follow permission rules.
2. **Operational notices.** Store status, a subscription grace-period warning, and employee branch context appear only when applicable.
3. **Setup guide.** For owners with incomplete setup, three real milestones track the store logo, first category, and first product. Progress is derived from fetched store data; the next action goes to the existing setup destination. The guide disappears when complete.
4. **Business metrics.** Total revenue, total orders, average order value, and pending orders. Supporting values identify today's activity or the relevant scope. Permission checks determine the visible metrics.
5. **Performance workspace.** A wide revenue chart sits beside a narrower order summary. A 7/30-day selector filters the actual returned chart data and updates the period total. No synthetic sales are displayed. Empty revenue has an explanatory state.
6. **Store in numbers.** A quiet strip of catalogue, audience, employee, and delivery counts, respecting existing data availability and permissions.
7. **Products and plan.** Ranked best sellers with useful product actions, alongside current subscription status, period end, subscription management, and store settings. Empty products offer an appropriate creation action.
8. **Role-specific detail.** Top clients appear when available and permitted. Employees without financial/order permissions retain their product/category/add-on overview.

The order summary includes every known status. Confirmed, preparing, ready, and driver-assigned orders are grouped as **In progress**. Delivered and delivered-confirmed are grouped as **Delivered**. Pending, on the way, cancelled, and returned remain separate. Each group has an explicit label and count; color is supplementary. Hover text identifies the source statuses.

## Admin dashboard

The admin uses the same components, geometry, icon style, and spacing as the store view.

- **Needs attention:** actionable counts for pending stores, store verifications, driver verifications, and reported reviews. Zero counts show a calm all-clear state.
- **Platform overview:** revenue, orders, stores, and active subscriptions, followed by quieter user/driver/product totals.
- **Review and ranking:** pending store/driver approvals and top-performing stores. Whole rows are keyboard-accessible links to the permitted destination.
- **Recent subscriptions:** a horizontally scrollable semantic table with store, plan, status, and date. Missing rows show a useful empty state.
- **Infrastructure:** a compact metrics strip for customers, employees, cities, towns, business types, and categories.

Admin permissions control actions and sections. A staff account must not see financial sections just because it can open the dashboard. The redesign does not introduce API endpoints or change backend authorization.

## Operational pages and shared components

The same system covers products, categories and add-ons; orders and clients; stores and branches; employees and permissions; drivers and verification; cities, towns and delivery areas; subscriptions, plans and codes; settlements, wallets and payments; notifications, promotions, followers, settings and profile. List, detail, create, edit and review pages all use the same geometry, typography, controls, and status palette.

- **Tables:** quiet canvas headers, 11px semibold labels, 12px rows, consistent 20px horizontal padding, subtle separators, and restrained hover. `WorkspaceTableScroll` contains wide tables in a labeled, keyboard-focusable region. Pagination has named controls and `aria-current`.
- **Forms:** visible labels, accessible field names, 8–9px control corners, flat white surfaces in light mode and matching dark surfaces, a single neutral border, cobalt focus indicators, readable placeholders, clear required fields, and grouped actions separated by a thin rule. Standard inputs, textareas and selects follow the supplied plain category-search field: no gray default fill, raised/inset shadow, bevel or decorative glow. Focus must stay visible; existing error and disabled states remain clear. Native selects, date, file, checkbox and radio controls retain their behavior. Toggle buttons expose switch state. Individual permission controls expose checked states and support Space/Enter; group buttons expose pressed or mixed states. Plan fields have IDs unique to their plan.
- **Cards and details:** white or dark surface, 12px corners, one quiet border, consistent heading hierarchy, and semantic status chips. Responsive identity panels keep long store/client names inside the viewport. Empty states offer the relevant permitted next step.
- **Actions and icons:** primary actions use action blue and white text; secondary actions use neutral surfaces and borders. Destructive and success actions keep accessible semantic colors. `WorkspaceIconButton` and `WorkspaceIconLink` provide localized names and matching focus targets. Color is supplementary to status text.
- **Dialogs and drawers:** `WorkspaceDialog` supplies title, close control, backdrop, scrollable body, optional footer, focus management, and pending state. Forms, confirmations, review flows, subscription-code dialogs and client history share it. Confirmation messages and their footer actions are centered; form labels remain start-aligned. Dialog headings and action groups do not introduce page landmarks. The end drawer mirrors in RTL. On phones, content fits the viewport and the body scrolls within the panel.
- **Feedback:** all fetched page, section, table and lookup content uses `LoadingSkeleton` / `LoadingTableRows`, with one localized status and decorative shimmer hidden from assistive technology. Shimmer uses shared neutral tokens, mirrors in RTL and stops under reduced motion. Saving/uploading buttons retain compact action progress. Empty/loading/error states share the same surfaces. Long tables scroll locally; page headers and action groups wrap on phones. Dark theme uses lighter text and semantic colors against navy surfaces.

`src/styles/workspace.css` owns `--work-*` surface, text, border, action, secondary, mint, and danger tokens plus shared component states. Feature classes identify panels, page/section headings, fields, labels, tables, and form actions. Avoid per-page ornamental gradients, arbitrary accent palettes, heavy shadows, tiny uppercase text, and duplicated custom overlay implementations.

The business-type picker uses compact start-aligned rows with administrator-uploaded images and native single-choice radios. Rows use one column in narrow containers and two above 440px, a quiet cobalt selected surface, and one visible focus outline. Missing or failed images render no icon and no placeholder; the name remains visible. Administrators upload optional PNG/JPG/WebP images up to 2 MB as the first field in both business-type Create and Edit forms, before the name fields. The upload control precedes its preview. There is no icon mapping based on the business type name or code. No icon rotation or selection scaling.

Selected business categories use a cobalt check on a white circular badge. Indicators are decorative; buttons expose their selected state with `aria-pressed`, and read-only controls are natively disabled.

Store settings navigation uses a fixed 24px icon column and a start-aligned title/description column on desktop, mirrored in RTL. Descriptions wrap inside the row. The selected section exposes its pressed state; phones retain horizontally scrollable icon navigation.

Delivery settings keep maximum active orders per driver, driver hiring, and commission settings in one vertical column at every viewport width.

Store verification uses a single-column form: register number, document picker, acknowledgment and the final submit action. PDF uploads display a compact document row with its name/type; View and Change share the card footer. Images retain a contained preview. Both owner submission and administrator review offer a named document link. Accepted formats and the existing 10 MB limit are visible, and invalid files receive localized feedback.

## Authentication flow

All public account screens share `AuthLayout`, `AuthField`, `AuthMessage`, `AuthSubmit`, and the same Cobalt & Yellow tokens. They support Arabic/English, dark/light, mobile layouts, keyboard focus, browser autofill, and password visibility toggles with accessible names.

### Shared layout

At desktop widths, a yellow brand panel addresses business owners with “منصّة واحدة. رؤية أشمل.” / “One platform. A clearer view.” Supporting copy brings teams, customers and daily operations together without food/drink positioning. A new dimensional cobalt laptop illustration connects customer and checklist panels, with mint accents and a plant. The application logo appears above the sign-in form. The yellow panel omits its duplicate logo and “For business owners” label; the old oversized logo arch is removed. There are no invented business metrics or testimonials. The form occupies a quiet adjacent column, with language/theme controls above and a concise security footer below.

The bottom of the story panel contains three unboxed illustrated benefits, each with a bold localized title, transparent miniature artwork and concise description of existing catalogue/order tools, team/branch/delivery organization and sales/customer insights. Platform administrators receive separate benefits about stores, team access and platform activity. These are capability descriptions, without invented metrics or pricing claims. The three miniature 3D illustrations are generated in cobalt, mint and yellow, then encoded as transparent 256px WebP assets (under 40KiB combined). Original PNGs remain in ignored local output.

The decorative illustration is generated using the built-in image tool and imported from `src/assets/auth/business-workspace.webp` (960×640, approximately 85KiB, transparent). Its full-resolution PNG master and generation brief are retained under `output/imagegen/`. Localized caption text is rendered in HTML, rather than baked into the image.

The story panel uses explicit rows for the heading/copy, flexible centered illustration and bottom benefits. The main artwork is centered horizontally and vertically in the space between the introduction and benefits. A cropped cobalt ring at the top outer edge and mint circle at the bottom inner edge add background color. These static CSS decorations mirror in RTL, sit behind all content, ignore pointer events and use quieter tones in dark mode. The Team, Customers and Operations footer row and its divider are removed.

Below 1000px, the story panel is replaced by a compact brand header. Form content stays fully available. At small phone widths the registration fields become one column. Inputs are 48px high; primary buttons use action blue and a visible pending label. Errors appear inline with `role="alert"`; success feedback uses `role="status"`.

### Sign in

The sign-in desktop columns follow reading direction: the form is on the right in Arabic and on the left in English, with the story panel opposite. The sign-in form follows the supplied Vondera reference with a compact brand header, a restrained welcome and short introduction, plain labeled fields without leading icons, and a pill-shaped primary action in Fadlos blue. Business sign-in places the official responsive pill-shaped Google button with centered branding below the primary action, separated by a localized “Or” divider. Google remains unavailable on the platform admin portal.

A personal welcome, identifier field with `autocomplete="username"`, password with `autocomplete="current-password"`, recovery link, primary Sign in action, and store-registration link. The existing API and cookie authentication remain in place. Verification-required responses pass the temporary verification token through router state. The previous nonfunctional remember-me checkbox is omitted. Optional push-notification registration runs separately so it cannot hold up a successful sign-in.

### Registration

A single form contains two clear fieldsets: account details and store identity. It preserves name, username, phone, email, password, Arabic store name, and English store name. Registration requires at least eight password characters to match the backend DTO. Optional Arabic-to-English transliteration never overwrites a manually entered name or a newer Arabic value. Success follows the existing verification/login destination. Business registration reuses the sign-in Google alternative below the form: a localized “Or” divider and the official responsive pill button, centered at a maximum width of 400px. The alternative is hidden while completing a Google registration draft.

### Email verification

Email verification uses six individually named numeric boxes inside one labeled group. Digits retain left-to-right order in both languages. Typing advances focus; arrows and Backspace/Delete support correction. Pasting or autofilling a complete code fills all boxes, including Arabic and Persian numerals normalized for the existing endpoint. Focus is visible, errors are associated with each box, and pending verification/resend disables editing. The resend action retains its 60-second cooldown, pending feedback, errors, and confirmation. Missing verification context returns the user to login. Temporary tokens remain in memory/router state.

### Password recovery

The same layout shows three explicit steps: email, code verification, and new password. Each step preserves the existing endpoint and bearer-token handoff. Step transitions move keyboard focus to the new content. Password confirmation is checked before submitting, and the eight-character reset minimum matches sign-in validation, so the new password can be used immediately. Success shows a clear confirmation and a return-to-login action. Returning to an earlier step clears later sensitive values and invalidated session state.

## Responsive behavior

| Width            | Behavior                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| 1280px and above | Full sidebar, store identity, search field, account details, wide revenue column                 |
| 1024–1279px      | Full sidebar; compact account controls and hidden duplicate store identity                       |
| 768–1023px       | Overlay menu, persistent bottom navigation, and 24px page padding                               |
| Below 768px      | 64px utility bar; bottom navigation; icon search; stacked content; two metric columns; 16px horizontal page padding |

Panels have `min-width: 0`. Tables scroll within their own container. Long names truncate within the available row width. The main content has an independent vertical scroll area. The navigation closes after route changes and on Escape. The sidebar's collapsed brand and toggle remain accessible.

Below 1024px, a bottom bar sits outside the main scroll area and reserves its own height, including safe-area padding. Store teams see Home, Orders, Products, and More; platform admins see Home, Stores, Users, and More. Shortcuts follow the same role and permission checks as the sidebar. More opens the full navigation for all remaining pages. Primary destinations include their detail/form routes; secondary routes highlight More. Labels and ordering mirror in Arabic. Each target is at least 44px, with a yellow active surface and navy text and reduced-motion support. The bar is hidden on desktop and in print.

The mobile menu is a named modal dialog: focus stays inside it, the background is inert, Escape/outside click dismisses it, and focus returns to the trigger. The closed sidebar is removed from keyboard and assistive-technology navigation. Selecting a menu link dismisses it even when it points to the current page. Route changes reset the main scroll position. Resizing to desktop dismisses the mobile overlay and restores the desktop sidebar. Compact modal form actions stack below 381px to keep long Arabic labels readable.

Mobile opening and closing both slide the persistent sidebar over 280ms using `cubic-bezier(.22, 1, .36, 1)`. Animate Tailwind's individual `translate` property, alongside the existing desktop width/transform transitions. The persistent backdrop fades in and out over 220ms; it stops intercepting input as soon as closing starts. RTL slides from the right. Rapid reversals continue from the current position, and focus is set without scrolling. Reduced-motion preferences make both slide and fade immediate.

## Interaction, accessibility, and states

- Semantic buttons and links, visible keyboard focus, labeled icon controls, one page heading, and a skip-to-content link.
- Shared Headless UI dialogs and the client drawer trap focus, restore it on dismissal, and support Escape and outside dismissal. Their busy state disables dismissal for protected pending operations. The page-search dialog uses the native dialog element.
- Skeletons preserve the dashboard hierarchy while data loads. Fetch failures show an explanatory message and retry action.
- Empty states explain what will appear and offer a permitted next action where useful.
- Numbers and dates use the active locale. RTL mirrors structural direction and directional arrows.
- Reduced-motion preferences disable motion. Print styles remove navigation and interactive chrome.
- Shadows are reserved for temporary overlays. Hover states use borders, text, and restrained surface changes.
- Overview styling uses dedicated dashboard components. All other authenticated pages live under `.workspace-pages`; shared portal dialogs use `.workspace-modal`. Public authentication uses its dedicated auth components. All three share brand tokens and typography.

## Implementation map

| Responsibility                                  | Source                                                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Navigation, utility bar, sign-out               | `src/layouts/DashboardLayout.tsx`                                                                                        |
| Page search                                     | `src/components/common/DashboardSearch.tsx`                                                                              |
| Data loading, skeleton, retry                   | `src/features/dashboard/Dashboard.tsx`                                                                                   |
| Heading, metric, panel-heading primitives       | `src/features/dashboard/components/DashboardUI.tsx`                                                                      |
| Store overview                                  | `src/features/dashboard/components/StoreDashboard.tsx`                                                                   |
| Revenue chart and period selection              | `src/features/dashboard/components/RevenueChart.tsx`                                                                     |
| Admin overview                                  | `src/features/dashboard/components/AdminDashboard.tsx`                                                                   |
| All operational page tokens and components      | `src/styles/workspace.css`                                                                                               |
| Shared modal, drawer, icon and table primitives | `src/components/ui/WorkspaceDialog.tsx`, `WorkspaceIconButton.tsx`, `WorkspaceIconLink.tsx`, `WorkspaceTableScroll.tsx`  |
| Pagination and loading feedback                 | `src/components/common/Pagination.tsx`, `LoadingSkeleton.tsx`                                                             |
| Design tokens, component styling, breakpoints   | `src/features/dashboard/dashboard.css`                                                                                   |
| Notification controls                           | `src/features/notification/components/NotificationBadge.tsx`, `NotificationList.tsx`                                     |
| Shared auth layout and controls                 | `src/features/auth/AuthLayout.tsx`, `AuthUI.tsx`, `auth.css`                                                             |
| Auth routes and validation                      | `src/features/auth/Login.tsx`, `Register.tsx`, `VerifyEmail.tsx`, `ForgotPassword.tsx`, `auth.utils.ts`                  |
| Brand tokens and logo                           | `src/styles/brand.css`, `src/components/common/BrandLogo.tsx`                                                            |
| English and Arabic copy                         | `src/locales/en/dashboard.json`, `src/locales/ar/dashboard.json`, `src/locales/en/auth.json`, `src/locales/ar/auth.json` |

## Verification expectations

Use isolated browser fixtures for store owners, administrators, limited employees, empty stores, and error states. Check populated and empty data, 320/390/768/1024/1440px layouts, English and Arabic, both themes, search, chart period changes, navigation, notifications, sign-out cancellation, and error retry. Fixtures must stay outside the production source and must never create a production authentication bypass.

Run a production build, a targeted TypeScript-aware lint pass, automated accessibility checks, and the repository type check. Report unrelated baseline failures separately.

## Verification record — 4 December 2026

- Production build passed using `npm run build -- --configLoader runner`. The alternate config loader avoids a pre-existing write-permission problem in the local Vite cache.
- The TypeScript-aware ESLint pass completed with zero errors and 63 existing hook-dependency warnings; `git diff --check` passed.
- Isolated Chromium fixtures covered 14 dashboard and 18 auth screen/theme/role combinations, including 320–1440px widths, English/Arabic, populated/empty content, light/dark themes, limited employees, and mobile admin tables. The final tested screens had no page errors, unintended viewport overflow, or WCAG A/AA violations from axe.
- Interaction checks covered page search and focus restoration, chart-period changes, navigation, notification display/dismissal, sign-out cancellation, loading, retry recovery, sign-in failure/success, registration and verification, resend cooldown, Arabic numerals, password mismatch/length validation, reset-token handoff, recovery back navigation, and sensitive-field clearing.
- Authentication tests used intercepted fixture endpoints in isolated browser contexts. No real account was created, password changed, or production authentication bypass added.
- The repository type check passes after restoring the missing permission references in the global product and category pages.
- The full dashboard verification covers **69 routes × 8 combinations (552 page checks)**: English/Arabic, light/dark, 390 × 844 mobile and 1440 × 1000 desktop. The administrator overview was also checked in all eight combinations. Final checks and focused reruns found no uncaught page errors, unintended page overflow, raw translation keys, duplicate control IDs, or WCAG A/AA axe violations.
- Sidebar checks verified new icons, the persistent collapsed logo, expansion/collapse, RTL/mobile navigation, and loaded IBM Plex Sans Arabic font weights. Reduced-motion behavior is implemented through the shared media query.
- Populated-content interaction checks passed for product pagination, category creation, branch form dismissal, client drawer keyboard focus and close, yearly billing, store/driver verification dialogs, subscription codes, plan management, and Arabic mobile dialogs/drawers. These tested surfaces had zero page errors or WCAG A/AA axe violations. All writes were intercepted fixtures; no real records changed.

## Complete dashboard verification

The page-by-page evidence and exact coverage are recorded in [docs/dashboard-design-check.md](docs/dashboard-design-check.md), with a [machine-readable matrix](docs/dashboard-design-checks.json). In addition to the route matrix, checks covered **44 open dialog states across eight combinations (352)**, **20 alternate tab/selector states (160)**, and **21 long-form/detail pages scrolled to their lower content (168)**. Dark hover states, keyboard table scrolling, order-status filters, permission selection, Arabic delivery controls and both role-specific overviews were verified separately.

The shared workspace system also owns the legacy `.table-container` and `.btn` entry points, so older management lists use the same corners, surfaces and actions. Order status filters use a compact, horizontally scrollable row of 44px controls with inline count badges, neutral surfaces and clear pressed states. The row stays a single line on mobile so it does not push the order table down. Status tints remain readable in dark mode; secondary hover surfaces stay quiet. The settings header is opaque to preserve contrast over scrolling content. Operational tables and forms appear immediately. The dashboard overview uses a short, restrained entrance, and the auth brand illustration has a finite entrance followed by a gentle continuous float.

## Motion

The dashboard uses restrained, fast motion; the auth brand illustration is the expressive moment. Shared timings and easing live in `src/styles/motion.css`, with illustration animation beside the auth styles. All motion is progressive enhancement and uses transform/opacity, without adding an animation dependency.

- **Auth illustration:** after the existing 3.8-second entrance, the workspace image floats continuously on a seamless six-second loop, rising 6px and rotating at most 0.6 degrees. Opacity stays fully visible during the loop. The caption and check retain their one-time entrances. Hovering the story panel or focusing the auth form pauses only the float; it resumes from the same position afterward. The previously removed pause/play button stays absent. The application logo and form remain steady.
- **Visibility:** the decorative sequence runs only at desktop widths of at least 1000px, where the story panel is visible. It uses CSS transform/opacity and adds no animation dependency or background timer.
- **Overview:** headings, metrics and major sections rise by 6px over 220–240ms, with at most a 100ms stagger. Text remains fully opaque, and values are never counted up or replaced with transitional numbers. Normal data updates do not restart a mounted section's entrance.
- **Dialogs:** shared Headless UI transitions introduce the backdrop over 180ms and centered panels over 200ms. End drawers move by 24px over 220ms, mirrored in RTL. Exits are shorter where the containing component remains mounted. Keyboard opening and Escape dismissal remain immediate.
- **Reduced motion:** `prefers-reduced-motion: reduce` disables the illustration, overview entrances and modal transitions. Keyboard-focused dashboard content skips entrance motion. Tables, fields and work surfaces have no continuous motion.

Motion verification covered five auth layouts (including 320px Arabic mobile and the 1000px story-panel breakpoint), both overview roles, and centered dialogs/drawers in all eight language/theme/size combinations. The original ambient-motion checks covered pause persistence and resume. The current hover/focus pause behavior supersedes that control; its updated checks are recorded in `docs/dashboard-design-check.md`. Reduced motion, keyboard dismissal, focus trapping, contrast and overflow checks passed.

Subscription feature checks use a dedicated circular icon style, independent of panel backgrounds. Premium checks use navy `#202A44` on mint `#CDE8D5`, preserving visibility in both themes and languages. Upgrade buttons retain their existing subscription semantics; a check on a current-plan action still denotes the current plan.

Promotional push notifications are named “إشعارات ترويجية” / “Promotional notifications” across plan limits, usage, permissions, compose and history views. Monthly allowances count sends; each send may reach multiple recipients. The compose page/modal explains that distinction. Internal API/resource keys such as `promotion_ads_per_month` remain unchanged.

## Business and platform portal separation — 6 December 2026

The dashboard is deployed for `business.fadlos.com` and `admin.fadlos.com` from
the same source, with explicit business/admin build configuration. The admin
login and recovery screens address the Fadlos platform team and omit store
registration, including direct registration navigation. The business portal
retains owner and employee sign-in, store registration and verification. Both
preserve the existing brand, illustration, Arabic/English copy, themes and mobile
layout. Account recovery accepts a unique username when an email is shared.
Backend role-family validation and separate portal cookies enforce the split;
frontend navigation alone does not grant access. Deployment details are in
[docs/portals.md](docs/portals.md).

## Driver verification decisions — 8 December 2026

Driver profile photos use a fixed 80px circular frame that cannot shrink beside
long names. Names and bidirectional usernames wrap within the card. The driver
type comes from the administrator delivery profile. Verification actions reflect
the saved status: pending applications offer Verify/Reject, verified profiles
offer Revoke verification, and rejected profiles offer Verify. Rejection and
revocation require a nonblank reason. The dialogs omit Admin Notes. Actions wrap
to full-width rows on narrow screens, including Arabic, and loading indicators
stay inline instead of inheriting the page loader's minimum height.

## Successful store states — 8 December 2026

Active stores use a small check-circle indicator beside the store identity in the
utility bar; the existing verified badge remains on the store avatar. The dashboard
omits active and approved-verification success banners. Pending, inactive,
suspended, rejected and not-submitted notices remain visible independently.

## Product browsing and details — 8 December 2026

Product table rows open the existing detail route, with a native product-name
link for keyboard navigation and independent menu actions. The detail view puts
an image gallery beside a compact pricing and inventory summary in equal-width,
top- and bottom-aligned columns. Lower sections share equal columns and height. Thumbnails
select the main image; duplicate image URLs are omitted. Stock, orders and units
sold share a quiet fact row, followed by SKU and description. Variants and
add-ons use separate sections. Mobile stacks the gallery and summary; Arabic
mirrors the layout. Missing media uses a clear placeholder instead of a logo.

## Client tools and driver service areas — 8 December 2026

Client search and compact sort controls share a neutral toolbar below the page
heading and aligned actions. Sort buttons show pressed state and direction,
retain the existing descending/ascending/reset cycle, and scroll within their
row on narrow screens. Driver town/place fields use equal columns on desktop
and stack on mobile; selected chips align to the reading start and chevrons to
the opposite edge. Both layouts mirror in Arabic and use shared workspace tokens.

## Batch assignment — 8 December 2026

Batch assignment uses two equal-width neutral panels for orders and the driver
queue. Compact selection controls, filters and one selection summary replace
the large tinted container and progress meter. Order cards keep customer,
delivery address and totals visible; item lists expand on demand. A compact
status track and one permission-gated next-step action replace oversized
step buttons. Explicit driver dispatch buttons retain confirmation dialogs and
existing eligibility rules. Panels stack on mobile and mirror in Arabic.
Visible-order selection preserves selections on other pages or under filters.
Geography filters use keyboard-operable listboxes anchored to the field width;
portaled options remain visible outside panel boundaries and mirror in Arabic.

## Order list and detail — 8 December 2026

Orders use a compact status filter strip and a labeled filter toolbar below the
page heading. Native date inputs retain their behavior; branch listboxes follow
the compact anchored pattern. Wide result areas use a semantic table; narrow
containers show linked order cards with status, customer, branch, date and total.
Each order number remains a native route link.

Order list timestamps show the creation date with a separate 12-hour time line
on both desktop tables and phone cards. Reuse the shared clock formatter with
English digits, localized AM/PM periods and the browser's existing timezone.

Order details place a compact, noninteractive progress track and one permitted
next-status action above items and delivery information. Item and logistics
columns stack on phones, with history following both. Long identifiers, names
and contact details wrap; monetary totals remain visible. Existing confirmation,
role restrictions, delivery actions and print invoice content remain in place.

## Preparation duration suggestions — 17 December 2026

Preparation offers 10, 15, 20, 30 and 45-minute quick choices plus Custom.
Custom expands separate native hour (0–4) and minute selectors, bounded to
1–240 total minutes; four hours permits zero remaining minutes only. Keep the
automatic suggestion selected, including nonstandard durations in Custom.
Use labeled fieldsets, visible selected checkmarks, pressed states, keyboard
focus and 44px targets. Branch/product inheritance stays an explicit choice.
Order actions retain quick ±5-minute adjustments and the derived 12-hour
“Ready around” time.
Do not require staff to type a duration or guess a clock deadline. A suggestion
never accepts an order or marks food ready. Keep existing permissions, duplicate
submission protection and explicit physical Ready confirmation.

The store has one default order duration, optionally replaced by a branch
setting. Products may have a normal preparation duration. Suggest the greater
of the effective default and the slowest product; do not sum items that can be
prepared together or invent a kitchen-load multiplier. Staff can adjust for
large orders or a busy kitchen. An item with no time needs a configured default
before the system suggests a duration. Existing preparing orders show their
saved deadline and remaining duration until an explicit update.

## Order detail balance — 9 December 2026

The Orders sidebar entry remains active on order detail routes, while batch
assignment and settlement retain their own active entries. Item totals form a
compact summary row. Notes follow the full-width items panel; branch, customer
and settlement facts share a compact row, followed by paired delivery and
logistics panels. Each shared row has equal-width, equal-height cards, with
aligned tops and bottoms. Actions and history follow in reading order. Phone layouts
stack these sections without retaining a tall, empty parallel column.


## Dashboard mobile spacing (9 December 2026)

The dashboard shell owns outer page padding: 16px on each side below 768px,
24px on tablets, and 32px on desktop. Page-level forms and directory lists
must not add another outer inset. Keep card padding separate from page gutters.
On phones, the main scroll area uses the full width without a reserved scrollbar
track, keeping long and short pages aligned in both Arabic and English; local
scrolling tables and tab strips retain their own scrolling affordances.

Analytics period filters form three equal columns on phones; custom dates stack
at full width and branch selects shrink within their row. Store settings use the
same page gutters, a wrapping header and full-width Save action on phones, with
16px card-body padding. User/store directory filters and dialog fields fill the
available phone width. Driver view controls wrap within their own panel.


## Default dashboard language (9 December 2026)

New dashboard sessions start in Arabic with RTL document direction, including
the initial HTML. Only the saved dashboard language choice (`language`, Arabic
or English) overrides this default. Browser language and the old automatic
detector cache do not select the dashboard language. The language switch and
persistence of an explicit English choice remain available in both portals.


## Mobile branding and detail URLs

The phone top bar shows the Fadlos brand beside the menu button. At 380px and below the mark stays visible while the wordmark is hidden to preserve access to every header control; larger phones show both. The store-active indicator is hidden on mobile to avoid competing with the brand.

Store and product detail links prefer URL-encoded slugs and fall back to IDs when missing or reserved by a static route. Existing ID bookmarks resolve and replace the URL with the current slug. Entities without slugs retain IDs. Mutation requests always use the resolved record ID. Store directory row backgrounds open details, while native name links support keyboard and modified clicks and action controls remain independent.


## Refresh and billing feedback

During session verification, `DashboardLoadingLayout` preserves the desktop sidebar and utility-bar geometry with the existing navy brand and neutral shimmer. Only decorative navigation placeholders appear until the session is verified; protected links and page data remain behind the existing guard. Phones retain the branded top bar and equal page gutters. The main content exposes one localized loading status.

Billing entries funded by subscription codes show a localized Free amount and “Activated with a subscription code” beneath the date. The internal code UUID embedded in the transaction reference is not a customer-facing promo code and is not rendered there. This label wraps within the date cell in both languages.


## Subscription tier identity and plan editing

Free uses mint with a leaf mark, Pro uses cobalt with a lightning mark, and Premium uses gold with a crown. These identities apply consistently to merchant offers, comparison headers, admin plan selectors and the active editor. Tier names and current-plan/selected states remain explicit; color is supplementary. Use quiet tier-tinted offer and selector cards, a tier-colored top edge, and neutral comparison/editor surfaces. Premium action buttons use gold with navy text.

The merchant subscription page begins with a compact current-plan summary and billing-cycle radios. Equal pricing cards show the monthly equivalent and explicit annual charge when yearly billing is selected. Resource limits and included tools share one semantic comparison table below, rather than repeating long feature lists inside every card. The table scrolls locally on phones; hidden accessibility labels are contained by its positioned scroll region. Existing checkout, cancellation, redemption and eligibility policies remain authoritative. Period-end copy describes the current period without implying that code-funded access auto-renews.

Plan management uses three tier-colored native radio selectors and one editor. All draft data stays in the page state when changing the selected tier. Pricing, features and resource limits are separate fieldsets; PayTabs uses the saved EGP amounts, currency is read-only, and retired Paddle bindings are omitted. Resource fields use two columns on phones and three in wider containers. Features stack on phones. Numeric fields and their currency/infinity suffixes share a left-to-right wrapper, including within Arabic layouts. Updates retain the existing confirmation and partial-update API contract.


## Order-cycle feedback and analytics — 9 December 2026

Assignment-only dispatchers can enter batch assignment while preparation and cash
collection retain their separate permission checks. Successful driver lifecycle,
order, settlement and client-sync actions invalidate their dependent read models;
navigation must show updated roles and totals without a full browser reload.
Dashboard caches include the current user, store and branch scope.

Analytics presets ignore custom dates. The business timezone appears with its
identifier isolated left-to-right in both locales, including beside peak hours.
Quantity rankings say Best-selling products. Empty system distributions have a
localized status message and never derive a percentage from a substituted total.
Invitation feedback says the invitation was sent and acceptance is still required.


## Campaign browsing and add-on images — 10 December 2026

Promo codes use campaign cards with a quiet cobalt discount strip, one readable code, localized eligibility labels, explicit start/end dates, and actual usage. Currency is secondary to the amount. A semantic definition list and native labeled progress indicator explain usage; unlimited campaigns omit percentage progress. Text actions respect existing permissions. Cards stack on phones with equal 16px page gutters and no table scrolling. Search, pagination, shared shimmer and existing confirmation behavior remain available. Light/dark and Arabic/English share the same hierarchy.

Add-on images use a labeled native file picker that remains available when a preview is shown, allowing direct replacement. The localized remove action is visible on touch screens and reachable by keyboard. The selected file previews immediately; saving persists the image. Explicit removal is sent to the API.


Customer feedback uses a separate heading and a compact toolbar for store/product filters and search. Selected filters expose their pressed state. Neutral review cards group customer identity, localized date, an accessible rating, comment, product link and existing moderation controls. Search has a clear-results action; empty store, product and search states explain their scope. Loading uses the shared shimmer, and failed requests show a retry message instead of an empty list.


## English digits in every dashboard language — 10 December 2026

All application-generated numbers use English digits (`0–9`) in both Arabic and English. Set `numberingSystem: 'latn'` explicitly on every number and date/time formatter, including chart ticks/tooltips, counters, financial values, billing dates, notifications and printed invoices. Retain localized Arabic month names, AM/PM words, text, RTL layout, calendars, timezones and the existing 12-hour display preference. Static translation copy uses English digits too. Stored values, date keys, and support for entering Arabic/Persian verification digits stay unchanged.


## Optional password settings

Security settings show Add password for a verified Google-only account and
Change password when a password exists. First-password forms omit Current
password, explain that Google remains connected, use the official Google
confirmation button, and require a fresh Google proof before saving. Password
and confirmation fields use new-password autofill and the eight-character
backend minimum. Unavailable account status fails closed. On success clear
all sensitive values and show an accessible confirmation with a Sign in again
action because existing sessions have been revoked. Preserve Arabic/English,
keyboard navigation, mobile layout, and the shared workspace controls.


## Google business entry

Only the business portal shows the official Google Identity Services button on
both Sign in and Register. Returning owners enter their existing store. New
owners continue into the same business-details form with Google name/email
prefilled, email read-only, and no password field. The short-lived registration
credential stays in memory; it never enters URLs, history state or local storage.
Use email registration instead clears the Google draft. Existing email owners
connect Google explicitly from Security after authenticating their local account.
Google proves identity only; backend roles and store memberships determine access.
The administrator portal retains its existing administrator-only login.

## Analytics workspace — 14 December 2026

Business and admin analytics use a compact header, a separate filter toolbar and
one divided metric strip. Currency stays secondary to the value. The revenue
chart is wider than the supporting chart; admin plan and billing-cycle
comparisons use labeled distribution bars with distinct cobalt, mint and gold
identities. System growth uses matching series and legend colors. Charts use
straight segments, integer count axes and no entrance animation. Each chart has
a keyboard-accessible data disclosure with a semantic table.

Date scope remains explicit: current Cairo-month admin figures and six-calendar-
month charts retain their fixed scope; active subscriptions reflect current
state; recent billing lists all dates. Merchant product ranking identifies its
all-time or custom-date scope, while customer analytics identifies the 30-day
fallback when All time is selected. Existing endpoints, currencies and route
permissions remain authoritative. Invalid custom ranges withhold the previous
report until valid dates are entered. Request failures show a retry action
instead of a zero-value report.

Phones use two metric columns, three columns of period choices, stacked dates
and full-width branch controls. Charts and detail panels stack without losing
information. Billing tables scroll locally. English digits, localized month and
hour labels, RTL reading order, dark surfaces and visible keyboard focus follow
the shared system.

## Operational workspaces — 14 December 2026

Branches use full-width location rows with explicit status, address, telephone
and complete map actions. Creation and editing use one labeled, grouped form
with a persistent Cancel/Save footer. Decorative icons stay outside field text.
Arabic addresses retain RTL input; phone, coordinates, map URLs and usage ratios
are isolated left-to-right. Existing branch permissions and subscription limits
continue to control available actions.

Plan usage is a compact resource ledger. Show actual consumption for every
resource, including unlimited resources. Only finite positive limits receive a
progress bar. Zero limits say Not included; near, reached and exceeded limits
have explicit text. Billing history uses readable transaction records, translated
billing cycles and real payment currency. Subscription-code activations show
Free with an activation explanation; internal code/user identifiers are omitted.

Role editing places full-width role details above searchable, collapsible permission groups.
Name and description share a row on larger screens and stack on phones. The
permission search uses one neutral surface, border and outer focus ring without
an inset input tint or shadow.
Native checkboxes expose individual choices; an explicit group action selects or
clears the entire group. Promotion composition groups audience, imagery and
bilingual content beside a live language-selectable preview. The monthly usage
counter represents sends; the existing quota and submission rules remain in force.

Client names are native links to `/clients/:id`. Customer summary and order
history occupy a full workspace page with a Back to clients link; inline order
details remain within that customer context. Clients stays active on both list
and detail routes. Phone layouts stack summary and history content; directory
tables retain local scrolling for their comparative columns. All screens inherit
the shared light/dark tokens, English digits, Arabic typography and focus styles.


## Consistent search fields — 14 December 2026

Use native `type="search"` inputs for dashboard search and selection filters.
Each field has one neutral surface and border; generic text-input tint and shadow
rules exclude searches. Standalone searches use workspace input styling. When
a labeled wrapper contains an icon, the wrapper owns the surface and focus ring
and its inner input stays transparent and borderless. Page search follows the
same treatment and Escape closes its dialog even with a nonempty query. Retain
visible focus, Arabic/English layout and the shared dark surface tokens.

## Closed driver identity in order history — 15 December 2026

Order history displays the original driver name, telephone and avatar from the
order snapshot. A closed account has an explicit Deleted driver account label;
availability and work-verification badges are omitted. Historical contact is
read-only and the telephone is isolated left-to-right in Arabic. Empty snapshot
fields after retention expiry must not fall back to newer profile information.
Closure review Refresh updates both the list and the selected request, clearing
old errors. Rejected actions show the public operational reason; server failures
retain the generic safe message.

## Driver account ownership

Drivers register in the Driver app. The dashboard has no driver account creation or personal-profile editing form; legacy create/edit URLs return to the driver list. Stores retain employment, delivery assignment, availability and settlement actions. Removing a driver from a store ends only that work relationship and preserves the platform account and order history.

The account-request approval queue is retired from both portals. Store drivers and freelancers manage their own profiles and close their own accounts after verified email and work/cash checks. Retained personal records remain restricted; closing an account preserves order and financial history.

## Driver hiring and work modes — 15 December 2026

The driver workspace separates Active, legacy Resignations and durable History. History shows each completed relationship period, its role and departure reason; rehiring must not replace that period or reuse current assignment totals as historical totals. Active order totals are explicitly scoped to the current page.

Driver cards and incoming/sent hiring requests show a visible localized verification badge. Verified and known non-verified states are explicit; missing or unknown status says verification unavailable. Hiring status never substitutes for verification.

Hiring request cards show the driver's saved delivery city in place of generic freelance/exclusive work terms. Use localized city names, fall back to the other available language, and explicitly show Not specified when no city is available. Preserve the requested work type, notes, verification and action controls.

Marketplace invitations and applications are pending until accepted. The marketplace uses the request sender supplied by the API: driver applications link to Incoming Requests and cannot be cancelled as store invitations; store-sent invitations retain cancellation. Unknown sender metadata remains neutral and offers no cancellation. Show neutral identity cards, a clear action and confirmation, real pending/cancelled feedback, request errors and retry. Preserve withheld pending usernames without inventing a handle. Both parties choose freelance or exclusive work when sending a hiring request. Incoming Requests contains driver-origin requests; Sent Invitations contains store-origin offers. Show the requested type and unchanged notes through confirmation. Existing accepted freelancers can also request or receive an exclusive upgrade through the transition flow. Preserve the real initiator, exact request ID and version token; never allow a sender to approve their own offer or let an old confirmation affect a reissued request. Staff mutation controls follow the endpoint permissions. Exclusive activation must pass store limit, other membership, delivery, cash and resignation checks. Ordinary freelancers leave after clearing deliveries/cash. Dedicated drivers request resignation with a 72-hour immutable notice; stores can approve early. Approval/deadline stops new assignments, and cleared deliveries/cash completes conversion to freelance. Never offer rejection or deadline extension.

The driver list replaces the expandable hiring/work-mode guide with the store hiring-availability switch. Both this switch and the original Store Settings switch edit the same persisted `isHiringDrivers` value. The driver-page control fetches the current value, refreshes on window focus, saves only that field through the existing store-update API, and requires store-update permission; view-only employees retain a disabled control. Loading, save progress, errors/retry and confirmation remain accessible. Admin Settings → Driver Work Settings edits the persisted freelancer limit with version checking, validation and confirmation. Existing memberships survive a lower limit. Dedicated drivers remain exclusive to one store. Native labels, focus, keyboard dismissal, logical RTL spacing, Latin numeric runs and shared light/dark tokens are required.

## Driver resignation workspace — 16 December 2026

Use compact neutral driver roster cards and a responsive identity/detail page. Show the pay model, actual delivery activity and separate store shift/driver readiness. Busy is read-only and derived from orders. The notice/handover panel explains the current phase, original request and deadline or actual approval time, outstanding deliveries/collection records and unchanged history. Early approval has a focused confirmation explaining that handover must still finish. Never call approval completed departure. Keep durable relationship History distinct from current counts. Identity documents stay under existing permissions in a native expandable disclosure; do not show large document previews by default.

Use shared `--work-*` tokens, logical spacing, Latin numeric runs, 44px controls, visible focus and neutral skeleton/error/empty states. Cards may enter over 180ms and the shift control may transition over 160ms; disable both under reduced motion. Refresh deadlines in the foreground without replacing populated cards with skeletons. Preserve search/tab/page history, permission checks, cache invalidation and duplicate-action guards. Store resignation notifications open only known internal driver routes with driver-view permission.

### Automatic dispatch workspace — 16 December 2026

`/orders/dispatch` is a compact operational workspace under the assignment permission. Reuse neutral workspace panels, semantic buttons, logical spacing, dark tokens and the existing search/sidebar system. Show saved-area matching without GPS claims; actual preparation, assignment/response, physical pickup and individual delivery are separate events. Active/history filters, capacity, branch, response/pickup deadlines, per-order links and cash collections must remain visible. Salaried store-driver assignment requires acknowledgement; freelancer initial offers and additions require acceptance. Never imply that collections are salary.

The dispatch board uses a short page header, one compact overview panel combining
the operating state and three inline metrics, and one work panel containing trips
and compact exception rows. Counters use equal columns with dividers, without
separate metric cards. Omit duplicate running headings and introductory paragraphs.
Use a Route icon for automatic dispatch in the sidebar; keep the driver and batch
assignment icons distinct. Keep full-width sections on the same aligned edges.
Avoid unequal-height sidebars and tall empty placeholders. Manual recovery stays
with the trip controls. Driver reply, pickup and delivery remain distinct steps.
Timing controls live in Store Settings → Dispatch timing and controls, accessible
to the store owner through `/store-settings?tab=dispatch`. The dispatch board links
to that tab instead of embedding the form. Keep the controls visible within their
settings tab, using equal-width numeric groups and an explicit independent Save
action. The operating guide is always visible on the dispatch board, with a plain
heading and three compact numbered steps. Use one short hint per step; omit extra
footer explanations and disclosure controls. Group response
times separately from preparation/pickup rules. Pending-offer and history counts are explicitly scoped
to the displayed page when the API returns page-scoped counts.

Order logistics shows a server-backed matching status: off, setup incomplete,
waiting for preparation, searching/retrying, awaiting acceptance/acknowledgement,
assigned, collected, complete or needs attention. Animate only searching/retrying
with a subtle decorative signal pulse; honor reduced motion and never imply GPS,
nearest-driver distance or a live arrival estimate. A missing/error response is
neutral with Retry. Reserved offers hide manual selection. Eligible unreserved
orders retain a secondary permission-gated Choose a driver action through the
existing controlled proposal flow. Refresh while visible every ten seconds and
on focus/reconnect; cancel stale reads and quietly refresh changed assignments.

Missing timing values are prefilled as unsaved suggestions: 60 seconds for each
response, 15 minutes preparation, 10 minutes pickup grace, 30 minutes maximum
food hold and a 10-minute search round. Preserve every saved value, including a saved disabled
policy; never persist suggestions or enable dispatch simply by opening settings.
Saving dispatch synchronizes the store preparation draft so a later Store Save
cannot restore a stale preparation value. The dispatch tab uses its own form
and Save button, with no nested form or unrelated Store Save. Keep navigation
mounted when switching settings tabs so keyboard focus is retained.

Store owners explicitly save required timing fields before enabling the policy. Employees can operate the workspace with assignment permission but cannot change store-wide settings. Automatic dispatch starts disabled. A stopped policy retains accepted trips and history. Manual recovery rechecks canonical policy, uses role-aware proposals when enabled and cannot bypass server capacity/trip guards. Pre-pickup release requires a reason and exact trip version; collected work has no release control. Conflicts refresh canonical state before another attempt.

Preparation uses the shared quick-choice/custom duration picker under order-update permission in detail and batch views. Saved ready deadlines remain fixed until an explicit duration change; an unchanged estimate cannot be re-saved merely to slide its deadline. Food readiness does not start delivery. Native labels, keyboard access, visible focus, 44px targets, translated Arabic/English content, Latin digits and reduced-motion-safe color transitions are required. Refresh only on visible intervals and foreground, retaining actionable retry states. Dispatch notifications use the fixed internal workspace route. Verification uses component/API-policy tests plus runtime accessibility review; browser/assistive-technology checks must be recorded separately.

Cash labels distinguish customer payment from settlement: dispatch `cashToCollect` retains existing collectionAmount semantics and must read “Cash to hand over to store” (المبلغ المطلوب تسليمه للمتجر), not an amount to collect from the customer. Customer payment remains the individual order total.

Unassigned exception orders expose “Prepare again” only to the store owner or staff with both order-update and driver-assignment permissions. Recovery requires a trimmed reason and 1–240 preparation minutes, clearly requests fresh food and a new Ready confirmation, and never merely extends an expired pickup cutoff. Keep the original creation time, money and history. Server conflicts refresh canonical state; disable duplicate submissions and retain the reason after failures. Reserved/assigned orders use trip recovery instead.

A dispatch-reserved order without a committed deliveryId is waiting for an offer response, including Add to Route. Both progress and logistics show the localized waiting message and permission-gated dispatch workspace link instead of legacy assignment controls. An ordinary unreserved order retains manual assignment, and accepted assignments retain the driver identity.

For any managed dispatch trip, logistics keeps the accepted driver identity but routes operational review to the dispatch workspace. Do not show legacy reassign/unassign buttons or customer delivery PINs there. Ordinary unmanaged order controls remain unchanged.

Exclusive-work offers require the driver-update permission in both the visible action and the submit handler. Hide any open transition dialog if that permission is lost. Driver busy/active-order counts indicate “Has active work”, never physical “Delivering” without a pickup-specific state. Readiness and store shift stay separate.

### Dispatch controls and duration picker — 18 December 2026

Use a labeled native switch for automatic dispatch, styled like the other rounded
settings toggles with logical RTL positioning and a visible keyboard focus ring.
Switching changes only the draft until Save. Keep the top hint to one short line.
Every timing value has one brief explanation and its allowed range, associated
with the field. The custom duration editor is a compact pair of hours/minutes
selects, with the formatted duration in a small neutral bordered badge beside
them when space allows. Avoid an uncontained blue total. No full-width
tinted container or stretched dropdowns. Preserve minute values, keyboard access,
quick choices and the 1–240 minute bounds across all shared picker uses.

### Dispatch history wording — 18 December 2026

Closed is an inactive dispatch record, not proof of delivery. Show “Not accepted”
for closed freelancer offers without acknowledgement or pickup, and “Not
acknowledged” for equivalent store-driver assignments. Only show “Delivered”
when the complete original order roster is present, the trip has acknowledgement,
and every order has recorded pickup and delivered status. Otherwise use neutral “Closed” and individual order
statuses. Do not guess expiry versus rejection without a recorded reason.
Hide current capacity in history, and omit cash/fee hints and empty order lists
for offers without committed orders. History cash is a recorded order amount,
not a statement of outstanding settlement. Keep the English and Arabic wording
short and equivalent.

### Live orders and notification sound — 18 December 2026

The shared authenticated event connection updates the notification badge, orders
and status counts without a page reload. Quiet refreshes retain populated rows,
filters, pagination and keyboard focus; stale account/filter reads cannot replace
the current view. Initial snapshots do not play old alerts. SSE, push and fallback
reads share one per-notification sound/toast claim across tabs. Browser push remains
an independent option for background alerts.

The notification panel offers Enable sound, changing to Test sound after successful
playback. Keep the same button mounted so keyboard focus survives activation. Show
one brief blocked-sound hint only after a failed attempt. The bell's blocked-sound
hint activates audio directly on click. Use the existing 44px button, English/Arabic
copy, neutral surfaces, and light/dark tokens. A persistent polite status exposes
the unread count to assistive technology; the visual badge is decorative to avoid
duplicate announcements. System volume and browser security settings are untouched.

### Driver search recovery — 19 December 2026

A search round tries eligible, available drivers within the saved search time (1–30
minutes, default 10), capped by the existing food/pickup deadline. Replace the
maximum-attempts input with Search time per round. Offer count is informational;
there is no five-driver cap. Declines exclude that driver for the order across
rounds. Timeouts allow one further offer per driver per round after a one-minute
cooldown; try unoffered available drivers first. A stopped round stays stopped
until the store explicitly requests another search.

For an ended search, show No driver accepted, a primary Search again button with
a refresh icon and a secondary Choose driver button with a delivery icon. Keep
both labels visible, with equal 44px minimum heights, compact spacing and wrapping
on phones. Use the same controls in order logistics and order exception rows;
list each order once. Permission-gate both actions with driver-assignment access.
Searching again preserves preparation/Ready status, original ready time, food
deadline, money and history. Only expired food exposes separate Prepare again
recovery. Do not show a search pulse on an ended round.

Choose driver reviews previous offers for the exact selected orders. When the
driver previously declined, show a short warning and explicit Send offer again
confirmation; a manual proposal never claims freelancer acceptance. Recheck
server state when submitting. Keep English/Arabic copy equivalent, keyboard
focus visible, errors announced, and shared light/dark/RTL styles.

### Dispatch duration fields — 19 December 2026

Store dispatch timings display elapsed `MM:SS` with a short localized minutes/seconds
label, such as `00:30`, `02:00` or `10:00`. Each flat bordered field opens the shared
accessible dialog with labeled minute/second selectors and Apply/Cancel actions.
No clock time, AM/PM or required typing. Response timings retain second precision;
minute-based rules keep seconds fixed to `00`. Existing limits, saved values and API
units are preserved. Default preparation retains compact quick choices in the same
format; other preparation pickers keep their existing hours/minutes controls.
Keyboard focus is trapped in the dialog and restored on dismissal. Keep descriptions
to one short sentence and show allowed ranges in the same duration format.


### Order dispatch timeline — 20 December 2026

The default dispatch view is order-first. Each compact, full-width order card shows
its branch, destination area, food state and authoritative matching state. A driver
stepper preserves sent offers in chronological order: awaiting reply, accepted,
confirmed store assignment, declined, no response, withdrawn or unknown legacy
response. Show the latest four attempts initially with an explicit Show all action;
older searches remain in the returned history. Keep named next candidates visually
dashed and label them non-binding: availability is checked again before sending.
Never attribute a withdrawn system offer to a driver declining or cancelling.

The response timer and the whole search-round timer are separate, displayed as
MM:SS with their actual recorded windows. Zero means waiting for server confirmation,
not a locally inferred timeout. Server time anchors the clock. Search Again and
Choose driver keep the existing permission and safe-recovery rules. Assigned orders
show pickup and delivery separately; a closed or cancelled order is never assumed
delivered. Trip-level pickup/release controls remain under Trips & pickup controls.
Accepted orders keep their pickup deadline visible. A passed pickup cutoff adds an explicit review warning and a per-order Pickup & reassignment control, without implying that the driver collected the food or caused the delay.
Remove the undifferentiated historical alert pile from the default view; explain
current blockers on their orders instead. Counters identify page-scoped values.

Use compact horizontal steps with contained scrolling on phones.
New steps enter with small transform transitions; reduced motion removes motion.
One visible-page poll refreshes twenty orders every five seconds; one local timer
ticks the page without making network calls. Shared order-change events also refresh
the page. Hidden tabs stop refresh/ticks, and errors retain content with a visible
stale-state warning. Keyboard focus stays stable during background refreshes.

### Compact driver rail and customer context — 20 December 2026

Keep the order reference physically left-aligned in English and Arabic. Align the
customer snapshot name/avatar in the middle and status/search clock at the trailing
edge of a three-column equal-width header grid. Align the reference, customer
name and status to the same top row; align the status and clock to the right edge. Customer identity follows the existing order-view
permission; assignment-only staff see a restricted indication. Use snapshot data,
with a minimal batched public-avatar lookup; never expose customer phone/email/PIN.

Each driver is a compact connected node, not a tall nested card. Use a 28px avatar
(photo or initials), a name/type line, a semantic outcome chip and one short time
line. The current driver keeps MM:SS remaining / actual maximum beneath the name.
Show detailed sent/recorded timestamps in an explicit Offer details section. Keep
previous responses and the non-binding next candidate. On narrow screens the rail
scrolls horizontally with visible keyboard focus; new active offers align at the
logical start within the rail without scrolling the page. Group equal 180px driver
slots at the row start (right in Arabic, left in English), with start-aligned
contents, 48px gaps (32px on phones) and longer connecting bars. Do not stretch a few drivers across the row.
Header geometry and equal driver slots create symmetry without large empty surfaces.

Use green/mint for acceptance, soft red for decline, amber for missed responses,
and cobalt for the active offer; text/icons always carry the same meaning. Keep
illustration to the empty state. Compact inline metrics replace the tall overview.
Use 220–260ms transform transitions for new nodes, outcome changes and details,
with one decorative active-driver beacon. Connecting bars retain completed
attempts and fill with elapsed response time for the current offer; a full bar
never infers acceptance or timeout without a server result. Countdown bars animate
scaleX without changing layout. Reduced motion removes the motion and smooth scrolling; local
clock updates still make no network requests.


### Dispatch detail navigation — 20 December 2026

Customer summary shows only an avatar and snapshot name as one compact identity.
Use the real public avatar when available, with initials after missing/broken images.
Customer identities link to the existing client detail page only with CLIENTS_VIEW;
driver avatar/name rows link to the existing driver page only with
DELIVERY_DRIVERS_VIEW. Store owners retain access. Unknown identities or missing
IDs stay plain text; view restrictions never become misleading clickable controls.
Driver detail links preserve the dispatch workspace as the return location.

Open order uses a compact 36px secondary button with a receipt icon and directional
arrow, consistent rounded corners, subtle hover and a 2px keyboard focus outline.
Keep the action in the footer without changing the three equal header columns or
the start-aligned driver rail.


### Dispatch filters and pagination — 20 December 2026

Label the operational tab Open orders: it includes every unfinished dispatch order,
including older orders that still need attention. History contains delivered,
cancelled and returned orders with dispatch provenance. Old driver responses remain
inside either order's timeline and do not move an unfinished order into History.
Keep one short explanation of the selected view beside the filters.

Use three equal filter columns for order/customer search, order status and local
order date. On narrow screens, search spans the row above status and date.
Default the date to today in the browser’s local time; it can be changed or cleared.
The backend owns the page size (20); do not show a page-size control. Customer-name
search follows the same order-view permission as customer identity. Filter/count
on the server before pagination, preserving authenticated store/employee branch.
Show a compact placed-on date in each order header. Dates select the browser's local calendar day using inclusive start/exclusive end.
Allow filters to be cleared directly in their fields; omit a separate clear button.
Search text and placeholder start at the right in Arabic and left in English.
Changing a filter
or view resets to page one. Debounce typing; keep one existing visible-page
poll and never query on countdown ticks. Hide stale results immediately when the
query or account scope changes. If the last page disappears, return to the last
available page.

Show matching result range, page count and page controls only below the orders,
even for a single page or zero results (page one of one, navigation disabled).
Use the shared pager with an opt-in always-visible mode; other screens retain their
existing behavior. History has its own status options and empty message. A filtered
empty result explains that filters can be cleared rather than claiming no history.


### Compact store driver cards — 21 December 2026

Roster cards use a 56px nonshrinking avatar, a name/username identity row, and
compact work-mode/verification badges. This roster-specific avatar size supersedes
the older 80px card guidance; full profile photos retain their existing size.
Keep active-order count and explicit Ready/Paused state together in one quiet row.
Long pay explanations belong in driver details. Use equal card padding and footer
alignment in the two-column desktop grid, stacking on narrow screens.

One native name link extends across the card, including the photo and blank space.
Its accessible name identifies both the driver and destination; keyboard focus
outlines the whole card. Preserve route return state. Removal stays an independent
44px action above the link, with existing permissions, confirmation and pending
states. Resignation controls remain independently operable. No nested interactive
elements or JavaScript-only navigation. Mirror identity order and the footer arrow
in Arabic. Retain theme tokens, initials on missing/broken photos, and reduced motion.


### Notification sound preference — 21 December 2026

Restore each account's sound On/Off preference on the first dashboard render.
The existing per-account muted key remains compatible; unmuted accounts keep On
after refresh, language changes and transport reconnects. Reloading never replays
the existing inbox. Pausing/unmounting audio must not overwrite the preference.

Browser playback readiness is separate from the sound switch. A rejected playback
keeps the switch On and shows a localized Activate sound action and concise test
sound help. Activating that action retries through the user's click without
changing browser notification permissions. Only explicitly switching sound off
marks it Off and stops playback. Account changes dispose the old audio session
and restore the new account's own preference.


### Notification panel and offer-detail alignment — 21 December 2026

Notification rows use a start-aligned 36px icon and a flexible text column. Keep
titles at 13px semibold, body text at 12px normal weight, and compact 10px date/time
metadata. The entire row remains a keyboard-accessible button; preserve read-state,
routing, sound and browser-push controls. Use dashboard light/dark tokens and
logical spacing in Arabic. Keep the panel within the mobile viewport.

Offer-detail headers and cells share the same inherited table direction and
logical start alignment. Wrap numeric durations and clock times inside isolated
LTR text, rather than making the grid cell itself LTR. This keeps Arabic values
aligned under their headers without mixing columns.


### Dispatch footer actions — 21 December 2026

Order dispatch and trip exception views omit Update preparation time and Prepare
fresh food buttons and forms. Keep Search again and Choose driver under the existing
server eligibility and assignment permissions. Retain Open order and relevant
trip pickup/reassignment navigation. Preparation remains in the normal order workflow.


### Driver profile detail — 21 December 2026

Use a compact start-aligned identity header: fixed 80px photo or initials, wrapping
name and isolated LTR username, and separate verification, work-mode and membership
badges. Use the shared verification badge; hiring acceptance never implies identity
verification. Align permitted work actions at the opposite edge on desktop and on
a full-width row on phones. Join date and clickable phone form one metadata group;
keep the pay explanation quiet and distinct.

Use one divided statistics strip, followed by paired equal-width work/readiness and
contact sections, then vehicle and service-area sections. Stack in reading order on
phones. Readiness, store shift and active work retain their separate meaning and
permissions. Identity documents stay in a full-width native disclosure and load
only when opened. Keep headings, label/value rows, whitespace and section edges
consistent in Arabic/English and both themes. No decorative metric watermarks or
moving informational rows. Preserve existing confirmations, action guards and back
navigation.


## PayTabs subscription checkout — 27 December 2026

Subscriptions use PayTabs hosted checkout and EGP prices. The browser retains a store-scoped opaque checkout UUID to recover after reload. Return pages describe verification as pending; only authenticated backend reconciliation can show payment success. Test receipts are explicitly labelled, prepaid access is described as paid until period end, and automatic renewal remains off by default. English and Arabic retain the approved tier cards, monthly equivalents with explicit annual totals, billing-cycle radios and shared dialog behavior. Plan editing keeps EGP read-only and omits provider price IDs. Existing receipts retain their recorded currencies.

While the hosted backend uses the test profile, subscription settings announce test mode before payment in a shared help-text status paragraph. It asks for test cards and explains that test access does not carry into live billing. The same checkout layout supports an approved live profile without showing the test-mode notice.


### Store plan in the app bar — 27 December 2026

Show the store's current effective plan beside its identity in the app bar, using
the subscription metadata already on the authenticated profile. Reuse the short
localized plan names and Leaf / Zap / Crown tier marks. Do not add a request or
poll for this badge, infer a paid plan from a purchase/status, or flash a Free
label while metadata is absent. Profile refreshes update the badge directly.

Store owners can open My Plan from the badge. Employees see the same plan as a
read-only label; administrators and accounts without a store do not show it. Keep
the icon and name visible on desktop in both languages and themes. Hide the badge
on phones to keep the toolbar simple; My Plan remains available in navigation.
Keep every app-bar control on one line, using compact branding at small widths.
Use only the icon and text, with no border, box, background fill, or hover underline. Preserve
visible focus and a 44px owner-link target on desktop.


### Installable dashboard — 27 December 2026

Both dashboard origins install as Fadlos Dashboard, including the iPhone Home
Screen name. Icons use the brand yellow logo on the brand blue background, with
safe padding for maskable launchers. Both origins use a standalone manifest.
The account avatar opens an accessible menu containing Profile settings and Install
app. Installation is user initiated; native browser prompts are used only when
available. iPhone/iPad, Safari Mac and other browsers get localized instructions
in the shared dialog. Standalone mode shows App installed. No extra app-bar icon.

One root module service worker is shared with Firebase notifications. Register once
on page load, independently of notification permission. Keep notification consent
separate and never prompt automatically. The worker adds only a bilingual offline
navigation response; no private responses, HTML, API results or mutations are
cached or queued. Network navigations retain HTTP error responses. No periodic
requests or new backend service. Updates claim clients immediately because no
versioned app-shell cache or asset replacement is involved.

Native launch screens use blue with the yellow mark and Fadlos Dashboard name.
Android derives the splash from the manifest; iPhone/iPad receive size-matched
portrait/landscape PNG startup images. No artificial loading delay or overlay.
The offline response is a centered branded screen with saved language/theme,
Arabic/English switching, a clear retry action and embedded art. It needs no
external assets, live API calls, or automatic retry loop.

### Phone dashboard spacing and push guidance — 27 December 2026

Below 1024px keep the menu, compact brand, search, account and notification bell
on one app-bar row. Language and theme move into the account menu. Notification
status remains available in the panel and the bell's accessible description;
use a small attention indicator instead of a second status chip on phones.
The panel must fit above bottom navigation and scroll when space is limited.
Product identity columns retain space for the photo and wrapping name inside the
existing horizontally scrollable table; text must never cross into adjacent cells.

An ordinary iPhone/iPad browser tab explains the Home Screen requirement and offers
installation instructions instead of a disabled notification toggle. In the
installed app, capability detection and an explicit enable gesture retain the
existing permission and account-binding flow. Never present in-app inbox/SSE
updates as unavailable just because background OS push needs installation.
