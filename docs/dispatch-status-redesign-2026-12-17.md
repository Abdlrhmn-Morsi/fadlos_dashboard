# Dispatch status and workspace redesign — 17 December 2026

## Investigation and authorized activation

The affected store had automatic dispatch disabled and its response, pickup and
food-hold rules unset. F1 was verified, Ready, linked to the store, covered Aswan
City and showed zero active deliveries; the other store driver was Paused.
The owner explicitly approved enabling dispatch with 60 seconds for each driver
response, 10 minutes pickup grace, 30 minutes maximum food hold, the existing
15-minute preparation baseline and 5 attempts. Those values were saved through
the production UI. No default was silently enabled for other stores.

The background matcher created an initial offer for F1 for an older READY order.
The newer preparing order received a no-driver exception while the sole ready
driver had that reservation. Oldest eligible work is prioritized; one initial
reservation per driver and pickup-window compatibility remain enforced. An offer
is not acceptance, and acceptance is not physical pickup. The agent did not
accept an offer on the driver's behalf or mark food ready.

## Product behavior

- Order logistics now reads its own server matching status rather than inferring
  searching from a missing driver. Searching/retrying has a decorative pulse;
  awaiting a response, paused/configuration, blockers and errors remain distinct.
  Reduced motion disables the pulse. Manual choice remains secondary and uses
  the existing guarded batch/proposal route; a reserved order cannot choose a
  second driver. Links respect assignment permission.
- Visible pages refresh status every ten seconds and on foreground/reconnect.
  Requests are aborted on unmount/order changes, do not overlap, and never perform
  matching writes. Changed order/trip/driver identities trigger a quiet canonical
  order refresh. A failed read stops the search animation and offers Retry.
- The board leads with its operating state, compact metrics, trip progress and
  an exception sidebar. Settings and the guide are collapsed below active work.
  Response rules and preparation/pickup rules are separate labeled groups.
  Role checks, exact trip versions, required recovery reasons, cash labels,
  salary/commission distinctions and individual order links are preserved.
- A preparing order's saved ready time no longer drifts with the local clock.
  Update is disabled until staff explicitly change the duration. The ready-time
  preview stays in 12-hour format and physical Ready remains a separate action.

## Reference systems

[DoorDash item preparation times](https://help.doordash.com/en-us/merchants/article/item-level-prep-times)
uses preparation estimates to coordinate pickup; its
[tablet order workflow](https://help.doordash.com/en-us/merchants/article/tablet-order-manager-overview)
keeps confirmation and readiness separate.
[Uber's courier delay guidance](https://help.uber.com/en-GB/merchants-and-restaurants/article/delivery-person-is-delayed-or-unavailable?nodeId=48e82034-e025-4ec2-a14b-fe2b003dcb7c)
distinguishes waiting for a courier from an already assigned courier. Fadlos
uses those distinctions with its own saved-area matching and explicit acceptance
rules. It does not claim DoorDash/Uber's location or arrival-time capabilities.

## Deployment

Deploy the new backend order-status read endpoint before Business and Admin.
No database migration or provider configuration change is required. Existing
approved store settings and live trips remain in place. Roll back dashboards
before the backend if necessary; do not undo offers, financial records or store
settings as an application rollback.

## Verification

Frontend lint, types and production build passed in the locked dependency
mirror; the pre-existing bundle-size warning remains. All 46 dispatch component
and policy tests passed, including visible polling, cancellation, permission
links, response/error states, existing recovery/concurrency guards and fixed
ready deadlines. The complete backend gate passed with 976 unit/security tests,
208 HTTP tests, API/worker builds and 18 worker tests. New coverage verifies
state precedence, expired windows, absence of customer fields, store/branch
scope and order-view permission without assignment grants.

Real shared-component previews were inspected in English desktop and Arabic
light/dark at 390px and 320px with no horizontal overflow. Keyboard Enter opened
the settings disclosure. Response/error states stopped the searching visual and
withheld manual selection where applicable. Screen-reader speech, actual 200%
zoom, forced colors and OS reduced-motion settings were not exercised; the CSS
has an explicit reduced-motion media condition. Backend database behavior and
push delivery are not certified by the local fake-provider previews.

The empty workspace and completed-trip history were also verified. Axe 4.13.0
reported zero violations for the Arabic preview; Pa11y 9.1.1 reported no issues
for the English dark preview. Automated scans used the collapsed settings view;
expanded settings were checked manually with the keyboard. These scans do not
replace the unperformed assistive-technology checks above.
