# Changelog

## Unreleased

- Let administrators upload custom business-type icons as the first field during create/edit, with the preview below the selector; display uploaded images in store settings and show no icon when an image is missing or cannot load.

- Open store settings from the toolbar company identity when the user can view store settings.
- Explain freelance-driver commission with percentage, fixed-fee and no-commission examples in Arabic and English.

- Replace oversized business-type cards with compact icon rows and native single-choice keyboard controls.

- Make selected business-category checkmarks visible against their badge and expose each category’s selected state.

- Place verification submission last in a single-column form, support PDF document cards and administrator review links, and validate document format/size with localized feedback.
- Restore readable contrast for rejected verification notices.

- Stack the driver hiring option below the maximum active orders field at every screen size.

- Align store-settings navigation icons and text in consistent columns, mirror the alignment in Arabic, and expose the selected section to assistive technology.

- Replace the email verification field with six numeric boxes, with automatic focus, full-code paste/autofill, Arabic digits and keyboard correction.

- Show the full home-banner portrait on mobile, placing it below the copy on narrow screens so neither hand nor the tablet is cropped.

- Center toolbar theme icons and compact account avatars within their hover backgrounds, with separators outside the button surface in both directions.

- Clarify promotional push notification terminology across subscription limits, usage, permissions, sending and history; explain that monthly allowances count sends.

- Align the home banner with the approved business-owner slogan in Arabic and English.
- Localize the Fadlos wordmark and show the store logo beside its name, with initials for unavailable images and profile refresh after saving settings.
- Restore readable Premium feature checkmarks using navy on mint.
- Update the greeting and date automatically from the local clock, including late-night, period boundaries and returning to the tab.

- Loop the auth workspace illustration smoothly after its entrance, keeping full opacity and stationary form controls.
- Pause the decorative float on story hover or form focus, disable it for reduced motion and hidden mobile artwork.

## release-2026-12-05 — 2026-12-05

### Fixed

- Center confirmation and status icons within their dialogs.
- Center the logout dialog and its contents on desktop, mobile, and landscape screens.
- Use a red logout icon and action, with explicit logout messages in English and Arabic.
- Keep Cancel focused initially, readable contrast, and 44px logout action targets.
- Reserve space for the auth panel footer so icons and labels stay inside its rounded edges on short screens.

### Changed

- Address business owners with “منصّة واحدة. رؤية أشمل.” / “One platform. A clearer view.” and supporting team, customer and operations copy.
- Replace the auth logo illustration with an optimized, transparent business-workspace illustration; keep the application logo unchanged.
- Animate its entrance once within four seconds, respecting reduced motion and hidden mobile artwork, without a pause control.

### Validation

- Sixteen browser configurations covered plan confirmation, logout centering, keyboard focus, cancellation, Escape, pending actions, and confirmed logout with isolated API fixtures.
- Twenty-eight auth language/theme/viewport configurations passed footer, illustration, motion and accessibility checks; authentication flows passed with isolated fixtures.
- TypeScript, lint and 39 Node regression tests passed. Production build passed using `--configLoader runner`; the default loader is blocked by local `.vite-temp` permissions.
