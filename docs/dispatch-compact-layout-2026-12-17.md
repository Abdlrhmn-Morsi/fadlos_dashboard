# Compact dispatch layout — 17 December 2026

The owner requested aligned, symmetric sections with less unused space and visible,
clear controls. The previous tall exceptions sidebar left an empty trips column;
the settings/guide split also narrowed form fields and produced uneven heights.

Trips, exception rows and settings now use the same full width. The empty trips
state is a compact horizontal row. Manual recovery sits with trip filters, and
single-page pagination is omitted. Trip cards use equal columns when space allows;
one card fills its row. Exceptions keep their message, timestamp, order link and
existing permission-gated recovery action together. Expanded recovery spans the
row without displacing another column.

Timing controls are always visible under a labeled heading. Response values and
pickup values use equal three-column groups on desktop and stack on mobile.
Preparation quick choices span the available width. Units, limits, native labels,
explicit enable checkbox and Save action remain clear. The optional guide is a
separate disclosure after the form. Existing APIs, permissions, save validation,
version/recovery guards, matching rules and polling behavior are unchanged.

Frontend-only release. No backend deployment or migration is required. Existing
production store settings and orders are not changed by preview verification.

## Verification

The actual shared components were reviewed in English desktop and Arabic dark
mode at 320px. Numeric controls have equal desktop widths, the narrow page has
no horizontal overflow, and expanded order recovery fits within the same row.
Keyboard Enter opens Custom and Tab reaches the labeled minutes selector.
Axe CLI 4.13.0 (bundled core 4.11.0) reported zero violations on the Arabic page;
Pa11y 9.1.1 reported no issues for English dark mode, including the now-visible
settings form. Screen-reader speech, actual 200% zoom, forced colors and the
OS reduced-motion setting were not exercised. Existing motion rules are unchanged.

Frontend lint, TypeScript, all 46 dispatch tests and the production build passed
in the locked dependency mirror. The existing bundle-size warning remains.
Tablet/desktop widths 768, 1024 and 1440px have equal numeric-control columns and
no horizontal overflow. Both populated and all-clear workspaces were reviewed.
