# Store dispatch settings and flat fields — 18 December 2026

The owner requested dispatch timing controls in Store Settings, flat normal fields
matching the category-search reference, and prefilled suggestions researched
against other delivery systems. The dispatch board now links to the owner-only
Store Settings tab at `/store-settings?tab=dispatch`. That tab has its own form,
loading/retry and save/error/success states. The general Store Save is absent
there; forms are never nested. Settings navigation stays outside either form so
keyboard focus survives tab switches. A saved dispatch preparation value synchronizes
the store form draft so switching to Management and saving cannot revert it.
Existing employee grants and server role guards remain unchanged.

The shared generic input rule previously applied a gray fill and raised shadow
with enough selector specificity to override workspace styling. Standard inputs,
selects and textareas now use a flat surface and no default shadow. Focus, error,
disabled states and native choice/search behavior remain available. Design.md
records the supplied visual reference and the settings location.

Missing timings are unsaved suggestions only: 60 seconds for freelancer offers,
store acknowledgement and additions; 15 minutes preparation; 10 minutes pickup
grace; 30 minutes ready-food hold; 5 attempts. Saved values take precedence,
including disabled dispatch. No settings write occurs on load. No live store
settings are changed by this implementation.

## Published references and interpretation

- [DoorDash driver offers](https://help.doordash.com/dashers/s/article/How-to-Accept-an-Order): 50 seconds unless the app states otherwise, including additions.
- [Uber delivery requests](https://help.uber.com/en-GB/driving-and-delivering/article/how-long-do-i-have-to-accept-a-delivery-request?nodeId=9771e8aa-a6db-438a-a1b0-8bc3dc81d0ac): commonly 15–30 seconds.
- [Wolt merchant guidance](https://merchant.wolt.com/en/nor/learning-center/manage-wolt-orders): recommends preparation around 15 minutes, adjustable for the order.
- [Deliveroo preparation estimates](https://help.deliveroo.com/en/articles/3197797-how-are-prep-times-set): site-specific seed chosen during onboarding, then adjusted using operational data.
- [Uber preparation settings](https://help.uber.com/en-GB/merchants-and-restaurants/article/upfront-pricing-faq?nodeId=f59f2b35-4bb3-4c5f-854e-d218ca4a83d8): defaults can vary by day/time.

There is no single published industry default across these systems. Sixty seconds
is a Fadlos starter choice, slightly more generous than DoorDash's published
window, not a claim about competitor behavior. Fifteen minutes is a useful
initial preparation suggestion, not a prediction for every product or kitchen.
No directly equivalent published standard was established for store-driver
acknowledgement, pickup grace, food-hold cutoff or maximum attempts. Those remain
editable Fadlos operating choices; the hold cutoff is not a food-safety guarantee.

Frontend-only release; no backend deployment or migration. Rollback means
redeploying the prior dashboard. Saved store settings are retained.

## Verification

Frontend lint, TypeScript, 53 settings/dispatch tests and production build passed
in a mirror using the identical package lock and existing dependency cache. The
pre-existing bundle-size warning remains. Tests cover employee denial, loading,
late reads, retry, failed saves, duplicate writes, canonical responses, suggested
values, disabled-policy preservation, separate forms and preparation-draft sync.

The real Store Settings component was reviewed in English desktop and Arabic
320px dark mode. Standard controls have a flat white/dark surface with no visible
default shadow, matching the supplied reference. Desktop fields align; a narrow
settings column stacks fields using its actual container width. The page fits
320px without horizontal overflow and has one form with no nested forms. Custom
hours/minutes work by keyboard and keep the cobalt focus indicator. A mocked Save
kept dispatch disabled and synchronized the Management preparation value.

Axe CLI 4.13.0 (core 4.11.0) reported zero violations for Arabic, and Pa11y 9.1.1
reported no issues for English dark mode. Screen-reader speech, actual 200% zoom,
forced colors and OS reduced-motion settings were not exercised. Local previews
use fictional data and a local API adapter; no production settings were saved.

The requested follow-up design uses a native, keyboard-operable switch with a
rounded track, logical RTL thumb positioning and a visible focus ring. The
selected state remains a draft until explicit Save. Each timing field has one
short localized explanation plus its valid range. The form introduction is one
brief line. The shared custom duration picker uses two 104px selects and an
inline neutral duration badge; it has no full-width tinted frame or loose blue
total. Quick choices,
integer minute storage and duration bounds are unchanged. English and Arabic
320px review verified the new toggle and picker, and tab focus remains on the
selected navigation button.

Settings navigation is disabled during a settings save to avoid a stale policy
reload racing the pending write. Final automated scans include the expanded
custom duration editor as well as the switch and timing inputs.

## Dispatch board and navigation

The board now uses one compact overview panel for operating state and three inline
counts, plus one work panel for trips and exception rows. Duplicate introduction
and running-state paragraphs are removed. The sidebar uses Lucide Route for
Automatic dispatch. Matching, recovery permissions, polling, versions and API
calls are unchanged. Active, history, populated and all-clear views were reviewed.
The five-issue English preview has a 143px overview and a 71px empty-trip row.
Arabic dark mode at 320px has no horizontal overflow and all counter values share
the same vertical position. The 53 tests, lint, TypeScript and build pass. Axe
reported zero violations for the Arabic board and Pa11y found no issues for the
English dark board. These checks retain the manual-testing limitations above.
