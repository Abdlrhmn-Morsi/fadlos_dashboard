# Operations redesign verification

Verified locally on 14 December 2026. Production release is pending explicit
approval under `AGENTS.md`.

## Scope

- Branch directory and grouped Add/Edit Branch dialog, including fixed actions,
  field errors, permission gates, quota checks and complete map links.
- Resource usage with actual unlimited consumption, finite progress, zero limits
  and explicit near/reached/exceeded states.
- Billing ledger with localized cycles, payment currency and code-funded records.
- Role editor with searchable permission groups and individual/group selection.
- Promotion composer with Arabic/English live preview and original audience,
  quota and send behavior.
- Client directory and dedicated `/clients/:id` profile/history screen. Clients
  remains the active navigation item on customer routes.

## Automated checks

- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build -- --configLoader runner`: passed. Existing bundle-size warning
  remains; no threshold or check was relaxed.
- `node --test $(rg --files src -g '*.test.mjs')`: 266 passed, 0 failed.
- Regression coverage checks finite/zero/unlimited usage, English digits in both
  locales, code-reference omission, translated billing cycles, paid currency,
  native customer links, directory-to-detail navigation, deep-link fetch scope
  and active Clients navigation.
- axe-core CLI 4.13.0: zero violations across seven screen states in English and
  seven in Arabic/dark (14 page checks).
- pa11y 9.1.1 WCAG2AA: zero issues across the seven Arabic/dark screen states.
  Its initial search-form submit and file-input name findings were fixed and
  their affected screens rerun successfully.

Checks used the exact application components in an isolated Vite preview with
sample API responses and writable dependencies. No production records were
created, deleted or updated, and no promotional notification was sent. Automated
accessibility checks cover loaded default states, not every interactive state.

## Browser checks

Chrome desktop and narrow 390px/320px layouts were inspected, including Arabic
and dark surfaces. Checked role keyboard expansion and checkbox selection,
promotion preview updates, native client-link activation, customer order details,
direct-link reload, and narrow customer summary/history reflow. The branch
form's empty submission exposed required-field errors; coordinate extraction
cleared its relevant validation errors. Escape closed the dialog and restored
focus to Add Branch. At 320px the Arabic branch dialog retained its fixed action
footer without horizontal page overflow.

Finite ratios remain left-to-right in Arabic. Search fields have one border and
a visible focus-within ring. Shared reduced-motion rules and new responsive
styles were reviewed.

## Limits of verification

VoiceOver/NVDA, forced-colors mode, actual 200% browser zoom and an OS-level
reduced-motion setting were not exercised. Narrow reflow inspection is not a
claim of a completed zoom or assistive-technology audit. Live authenticated
production API behavior and actual saving/sending require post-release checks;
the existing API handlers and permission model were preserved.

## Role layout follow-up — 14 December 2026

Role Details now occupies a full-width section above Permissions at every
breakpoint. Its name and description fields share a row on larger screens and
stack below 600px. The search input has a scoped reset that overrides the global
bare-input tint, border and shadow; its enclosing field retains the neutral
surface, one border and visible keyboard focus ring. Permissions and save
behavior are unchanged.

Verified with actual RoleForm, shared CSS and local sample configuration in
Chrome: English desktop and Arabic/dark 390px and 320px layouts. Role Details
remained above Permissions with no page overflow. Search filtering, Enter,
checkbox selection and the selected counter worked. Computed search styles
confirmed a transparent inner background, 0px inner border, no inner shadow and
a 2px outer focus outline.

Lint, TypeScript, production build and 12 relevant operations/navigation tests
passed. The existing bundle-size warning remains. Axe CLI 4.13.0 found zero
violations in English/light and Arabic/dark; pa11y 9.1.1 reported zero issues in
Arabic/dark. No new automated tests were added for this CSS-only adjustment.
Screen-reader, browser zoom, forced-colors and OS reduced-motion checks were not
performed. No live role was saved or permissions changed. This follow-up is
pending fresh production release approval.


## Shared search follow-up — 14 December 2026

The user added branch and all-search consistency to the active approved role
release. The shared fix covers all 39 identified search inputs. Previously plain
text searches now use native search semantics; generic bare-input styles exclude
search fields. Workspace standalone inputs retain their normal surface and border;
branch, permission and page-search wrappers own their single visual field. Page
search explicitly closes on Escape with a nonempty query.

Source inventory reviewed all 39 searches. Browser checks used actual branch,
role, client-toolbar and DashboardSearch components, plus representative
standalone/order-filter/modal markup with real shared styles and local sample
API/configuration. Desktop English/light and Arabic/dark 390px/320px views
retained one field surface without horizontal page overflow. Computed styles
confirmed transparent, borderless, shadow-free inner fields and one-border,
shadow-free standalone fields in both themes. Branch filtering and clear, page
search filtering, Escape closure and focus restoration, modal focus, role
filtering and permission selection were exercised without production writes.

Lint, TypeScript, build and all 267 Node tests pass. A new regression covers
Escape with a nonempty page-search query. Two existing tests were updated to
locate native search inputs; their permission/debounce assertions remain intact.
The existing bundle advisory remains. Axe CLI4.13.0 reports zero violations in
six English/light and Arabic/dark preview states; pa11y9.1.1 reports zero issues
in three Arabic/dark states. These are representative component audits, not a
claim that every live route or WCAG requirement was tested. VoiceOver/NVDA,
actual browser zoom, forced colors and OS reduced-motion checks were not run.
