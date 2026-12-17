# Preparation estimates — 17 December 2026

Store Settings → Management → Delivery settings now owns the default order
preparation duration. Automatic dispatch edits the same value. Branch forms
can optionally override it; leaving the branch picker on “Use store default”
restores inheritance. Product forms have an optional normal preparation time.

Order acceptance loads a read-only suggestion from the backend, preselects a
native 1–240 minute duration picker and shows the resulting 12-hour ready time.
The effective branch/store default is compared with the slowest product. Staff
can select another duration or use ±5 minutes. Unknown item times without a
fallback produce no suggestion. Quantity and live kitchen load are not modeled;
the interface asks staff to adjust for large orders and busy kitchens.

A late response cannot replace a manual selection. If loading fails, the picker
remains usable and offers Retry. Existing preparing orders show their saved
ready deadline and suggest the remaining duration; an expired deadline requires
a new explicit choice. No suggestion accepts an order or marks it Ready.
Recovery also uses the shared duration picker and retains its required reason.

## Deployment

Requires the matching backend preparation-estimates migration and API. Apply
migration `1798099200000-PreparationEstimates`, deploy the backend, then deploy
both dashboard applications. Do not deploy this frontend against the old API.
Production approval remains separate from develop integration.

## Verification

- Locked dependency mirror: lint, TypeScript and production build passed.
  The existing large-bundle warning remains.
- 23 targeted component tests passed across English and Arabic, including
  suggestions, manual adjustment, delayed responses, errors, duplicate submit
  guards and recovery permissions. Duration choices preserve the existing
  1–240 minute API range.
- Real shared components were inspected in Arabic/light and English/dark at
  320px, with no horizontal overflow. The fictional-order preview exercised
  selection, ±5, acceptance, the saved deadline and the error fallback. It also
  displays the same settings pickers, not complete authenticated settings forms.
- Native keyboard focus is visible. axe on Arabic/light and Pa11y on
  English/dark/error reported zero issues. Screen-reader speech, actual 200%
  zoom, forced colors and OS reduced motion were not tested. No animation was
  introduced. The 320px check covers narrow-screen reflow, not zoom itself.
- No production orders or store settings were modified. Raw reports are kept
  in ignored `output/preparation-estimates-2026-12-17`.
