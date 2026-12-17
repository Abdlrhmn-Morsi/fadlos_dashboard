# Preparation estimates — 17 December 2026

Store Settings → Management → Delivery settings now owns the default order
preparation duration. Automatic dispatch edits the same value. Branch forms
can optionally override it; leaving the branch picker on “Use store default”
restores inheritance. Product forms have an optional normal preparation time.

Order acceptance loads a read-only suggestion from the backend, preselects a
quick duration choice or Custom hours/minutes controls and shows the resulting
12-hour ready time. Quick choices are 10, 15, 20, 30 and 45 minutes. Custom stays
within 1–240 total minutes, preserving the API contract; choosing four hours
limits remaining minutes to zero. Opening Custom does not invent a duration.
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
- 27 targeted component tests passed across English and Arabic, including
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

## Quick and custom picker refinement

The shared control now uses a labeled fieldset, buttons with pressed states and
selected checkmarks, and an inline Custom panel with associated hour/minute
labels. Native selects avoid typing. Every button is type=button, so choosing a
duration cannot submit a parent form. The controls retain disabled states and
explicit branch/product inheritance clearing. Arbitrary saved/suggested values
such as 75 minutes open Custom as 1 hour 15 minutes. Choosing a quick duration
closes that panel. No backend change or migration is needed for this refinement.

Lint, TypeScript and build passed with the existing bundle warning. All 27
related component tests passed, including custom conversion, 1-minute/4-hour
bounds, inheritance and the existing acceptance/recovery guards. The real
component preview was inspected in English/light desktop and Arabic/light and
dark at 320px without horizontal overflow. Space activated a quick choice and
showed a visible focus ring. Screen-reader speech, actual 200% zoom, forced
colors and OS reduced motion remain untested; this control adds no animation.

axe (Arabic/light Custom) and Pa11y (English/dark Custom) reported zero issues.
A fictional preview submission converted 1 hour 30 minutes to a 90-minute saved
ready deadline. No production settings or orders were changed. Raw refinement
reports are retained under ignored `output/preparation-quick-picker-2026-12-17`.
