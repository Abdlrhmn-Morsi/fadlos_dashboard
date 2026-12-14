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
