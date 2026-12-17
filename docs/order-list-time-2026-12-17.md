# Order list time — 17 December 2026

Desktop order rows and mobile order cards retain their creation date and show
the placement time beneath it. Both views use the same timestamp markup and
the existing `formatClock` helper: 12-hour time, English digits, localized
AM/PM (ص/م in Arabic), and the same browser timezone as the date. The original
ISO creation timestamp remains in the native `time` element's `dateTime`.

Filtering, ordering, order links and API payloads are unchanged. No dependency,
backend, configuration or migration change is required.

## Verification

- ESLint, TypeScript and production build passed using the locked dependency
  tree in the isolated mirror. The existing large-bundle warning remains.
- All 12 time-format tests passed. The new component coverage checks the real
  desktop/mobile timestamp markup for midnight, noon and afternoon in Arabic
  and English, retaining both the date and original machine timestamp.
- Real component previews were inspected in Arabic/light desktop, Arabic
  390px mobile and English/dark 320px mobile. No horizontal overflow observed.
  Keyboard Tab reaches the original order link with a visible solid outline.
- axe and Pa11y reported zero issues on the Arabic preview. Assistive-technology
  speech, actual 200% zoom, forced colors and OS reduced motion were not tested.
  The static timestamp adds no control or animation.
- No production order data was modified. Raw reports are retained in ignored
  `output/order-list-time-2026-12-17`.
