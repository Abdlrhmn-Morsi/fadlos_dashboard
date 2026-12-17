# Hiring request delivery city — 17 December 2026

Incoming and sent request cards replace generic work terms with a labeled
Delivery city row from `delivery.towns` (or the existing alternate driver
profile response shape). Arabic and English names follow the active language,
fall back to the other available name, omit blank names, and remove duplicates.
Missing cities explicitly show Not specified. Requested work type, notes,
verification, contact privacy and approval/cancellation controls are retained.

The backend loads delivery cities on store-side hiring and transition request
queries. It adds no schema, permission or provider configuration changes.
Release the backend first, then the dashboard. Older responses safely render
Not specified; the dashboard does not guess a city from the store or address.

## Verification

- ESLint, TypeScript and production Vite build passed using the unchanged
  locked dependency tree in the isolated mirror. The existing bundle-size
  warning remains; checks were not weakened.
- All 36 targeted component and hiring-page tests passed, including Arabic
  and English, incoming/sent response shapes, both work types, duplicate,
  missing and untranslated city names, plus existing action/version guards.
- Browser checks used real components with fictional data. Arabic/light,
  English/dark at 390px, Arabic/dark at 320px, and keyboard Enter navigation
  to Sent Invitations were verified. City labels wrap without horizontal
  page overflow. The focused tab retains its visible solid outline.
- axe and Pa11y scans of the Arabic request preview returned zero issues.
- Screen-reader/assistive-technology output, actual 200% browser zoom,
  forced colors and OS-level reduced motion were not tested. The static city
  row adds no focusable control or animation; its location icon is decorative.
- No production request, verification, hiring or city data was changed.

Evidence is retained in ignored `output/hiring-request-city-2026-12-17`.
