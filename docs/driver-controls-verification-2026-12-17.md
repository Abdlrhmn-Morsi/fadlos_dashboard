# Driver hiring controls — 17 December 2026

The Drivers page now offers the store's hiring-availability switch above its
management tabs. The original switch in Store Settings is retained. Both use
the existing `isHiringDrivers` property and store-update endpoint; the new
control submits only that field. The expandable hiring/work-mode guide is
removed from this screen.

Business owners and employees can see the value. Editing requires the existing
store-update permission in both the UI and submit handler. The control loads
its value from the store API, refreshes on window focus, blocks duplicate saves
and reports loading, confirmation and failure/retry through accessible states.
Unknown or failed initial status cannot be submitted. No production hiring
setting was changed during implementation or verification.

## Verification

- ESLint, TypeScript (`tsc --noEmit`) and production Vite build passed using
  the unchanged locked dependency tree. The existing large-chunk build warning
  remains; no checks or thresholds were changed.
- All 21 targeted Node tests passed: six new control tests plus the existing
  driver-copy, roster-navigation and operational-cache tests. They cover the
  single-field payload, no save on load, focus refresh, permissions, duplicate
  submission, save/load failure and retry, and non-business accounts.
- Browser preview uses real page and roster components with fictional data
  and an in-memory Axios adapter. Arabic/light and English/dark, 390px and
  320px layouts, Space activation, focus outline, saved feedback, read-only
  access and loading failure were inspected. No horizontal overflow observed.
- axe-core CLI 4.13.0 found zero violations on Arabic light and English dark
  page previews. Pa11y 9.1.1 also found zero issues on the Arabic preview.
  Both raw reports are retained in ignored local output.
- VoiceOver/NVDA, actual 200% browser zoom, forced-colors and OS-level reduced
  motion were not tested. Existing reduced-motion rules remain unchanged.

The original Store Settings component, backend DTO and authorization policy
are unchanged. Backend source inspection confirmed the existing API accepts a
partial multipart update for the hiring field. Production release requires
fresh approval under AGENTS.md.
