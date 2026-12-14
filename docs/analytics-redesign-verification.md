# Analytics redesign verification — 14 December 2026

Business analytics and both admin report modes now use the shared workspace
palette, compact filters and metric strips, balanced charts, and labeled
comparison bars. Arabic, English, dark mode and English digits are retained.
Each chart exposes its real rows in a native disclosure/table. Count axes use
integers; series and legends share their colors. Chart animations are disabled.

The existing APIs, route permission guards, query parameters, currency meanings
and reporting windows are unchanged. Scope labels identify fixed Cairo-month
admin cards, six-calendar-month trends, current active subscriptions, all-date
recent billings, merchant product ranking, and the customer 30-day fallback for
All time. Incomplete/invalid custom ranges withhold the previous report. Failed
requests show retry feedback rather than a successful zero-value report.

## Automated checks

- `npm run lint`: passed.
- `npx tsc --noEmit`: passed with dependencies installed from the existing lock.
- `npm run build -- --configLoader runner`: passed. Existing generated CSS
  advisory and bundle-size warning remain; limits were not changed.
- All 261 Node tests passed, including existing calendar, filter, currency,
  12-hour/digit and empty-distribution checks plus two failure/range regressions.
- Existing copy tests now locate the corrected h2/h3 heading hierarchy; their
  data, translation, timezone and geographic empty-state assertions remain.
- Axe CLI 4.13.0: zero violations on business and admin subscriptions in
  English/light and Arabic/dark at the desktop viewport.
- Pa11y 9.1.1 (WCAG2AA): zero errors on those four report combinations.

The repository's root-owned `node_modules` lacks the current Firebase dependency
and cannot be updated by this user. Type/build/full-suite checks therefore ran
against an isolated exact-source copy in `/tmp/fadlos-analytics-check-20261214`
with `npm ci` using the unchanged project lock and a writable temporary npm cache.
The normal root lint and relevant Node tests also passed. No dependency manifest
or lockfile changed.

## Browser checks

Chrome used the actual analytics components, real theme/language/cache providers
and isolated sample API fixtures. No production records or authentication
settings were touched. Local preview navigation is outside the production UI.

- Visually inspected English business/admin subscriptions and system reports,
  Arabic business, and Arabic/dark phone views.
- No page overflow measured at 320, 390, 768, 1024 and the default 1280 CSS pixels
  for the tested report states. Admin subscriptions and system were also checked
  at 390px; the billing table keeps its own scroll region.
- Custom dates accept a complete range, and a missing bound shows guidance.
  Date presets, branch selection, report switching, empty products and request
  failures remain reachable.
- Enter activated the admin System report; Space expanded its chart data table.
  The focused disclosure had a visible solid outline. Custom-range selection
  was also exercised with Enter.
- Arabic report text contained no Arabic/Persian digits. Cairo identifiers stay
  isolated LTR. Fresh admin preview logged no console errors. Deliberate fixture
  failures log their expected errors; hot-reloading the standalone preview entry
  produced fixture-only createRoot warnings, outside the production entry.
- Automated contrast checks passed in the tested light/dark views. Reduced-motion
  CSS disables transitions/animations, and the chart series disable animation
  unconditionally.

Manual VoiceOver/NVDA, OS forced colors, and OS reduced-motion switching were not
performed. Browser zoom keyboard attempts did not establish a verified 200%
zoom state, so zoom remains unverified. Automated audits are not a full WCAG
conformance claim. System-mode behavior was manually inspected; its post-toggle
state was not separately audited by the CLI tools.

## Review previews

While the local fixture server is running:

- Business: `http://127.0.0.1:5187/qa/?page=business&lang=en`
- Admin: `http://127.0.0.1:5187/qa/?page=admin&lang=en`

The temporary feature branch is integrated into `develop` after verification.
Production promotion and deployment require a fresh release approval under
AGENTS.md; this redesign has not been deployed.
