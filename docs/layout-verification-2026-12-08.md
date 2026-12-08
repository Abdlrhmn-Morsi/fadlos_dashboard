# Merchant layout and verification updates — 8 December 2026

## Behavior

- Delivery cities align their names at the reading start and counts/chevrons at the end. Accordion controls expose city names and expanded state; price fields have unique labels.
- Admin analytics uses labelled date fields with responsive alignment. Store directory selects reserve space for their dropdown arrows in both directions.
- Store details use a compact branded header, a prominent status reason, readable metric cards, and grouped description, operation, owner, contact, coverage and billing sections. Existing store-filtered catalog destinations are retained.
- Store review details use compact facts and a document card with natural text wrapping. Private PDF viewing is enabled by the matching backend change; existing uploads do not need replacement.
- The merchant dashboard shows operational status and identity-verification status separately. Suspended/rejected states use warning shields, pending states use clocks, approved states use check shields, and inactive states use a pause icon. Store details are fetched again on dashboard entry so an earlier cached decision is not displayed.
- Rejected verification has a warning icon and label on the Settings tab. Direct links with `?tab=verification` open that section, and the selected mobile tab is scrolled into view. The rejection notice presents the reason and the next step without a nested decorative card.
- English and Arabic include the status-reason title and all new copy.

## Verification

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit` passed.
- Node regression tests: 78 passed, including status precedence and missing-verification handling.
- Production build: `npm run build -- --configLoader runner` passed. The runner avoids the existing permission issue in `node_modules/.vite-temp`; existing chunk-size/CSS build advisories remain.
- `npm run lint` reports 180 pre-existing errors, all in 21 vendored `.agents` script files. No rules were disabled or changed.
- Chrome tests used the actual app with isolated read-only API fixtures outside the repository. English/Arabic, light/dark, desktop and 390px mobile layouts were inspected. No production records were modified.
- Axe checks passed for the redesigned store detail, directory, analytics, verification settings, expanded delivery area controls and store-review dialog in the checked states.
- Keyboard checks confirmed Space expands a city, the review dialog traps Tab, and Escape closes it and restores focus to Review.
- A sample PDF opened in Chrome's built-in PDF viewer through the document card. Production signed-link behavior still requires the approved backend release and live verification.
- Manual screen-reader, browser 200% zoom, OS high-contrast and reduced-motion preference checks were not performed. Existing reduced-motion rules were retained.
