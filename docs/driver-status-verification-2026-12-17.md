# Driver verification and application direction — 17 December 2026

Incoming and sent hiring requests and My Drivers cards now show a shared,
localized verification badge. `VERIFIED` displays Verified, `UNDER_REVIEW`
and `REJECTED` display Not verified, and missing or unknown values display
Verification unavailable. Request status is never used to infer verification.
The icon is decorative; the status is visible text in Arabic and English.

Marketplace pending relationships use the additive API property
`hiringRequestSenderRole`. Driver applications show Application received and
a Review application link to Incoming Requests. Store invitations retain
Request sent and Cancel invitation. Missing sender metadata shows a neutral
Pending label without cancellation. Cancellation rechecks the current request
ID, profile, pending state and store sender both before opening and confirming
the dialog. Successful local invite/cancel updates include sender metadata.

## Verification

- ESLint, TypeScript and production Vite build passed with the unchanged
  locked dependency tree in the isolated frontend mirror. The existing large
  bundle warning remains; no thresholds or checks changed.
- All 22 targeted Node tests passed across the badge, request copy and roster
  suites. Coverage includes Arabic/English canonical and unknown verification
  states, both request response shapes, sender direction, local invitation
  feedback, and stale cancellation confirmation.
- Real components were inspected with fictional data and an in-memory Axios
  adapter in Arabic/light and English/dark. All three verification outcomes,
  received applications, sent invitations and unknown senders were inspected.
  Keyboard Enter on Review application opens the Incoming Requests tab.
- axe-core reported zero violations on Arabic incoming, English dark roster
  and Arabic marketplace previews. Pa11y reported zero issues on Arabic
  incoming. Reports are retained in ignored `output/driver-status-2026-12-17`.
- Narrow viewport overrides were attempted but the browser continued to report
  1280px width. A reliable 320/390px responsive check therefore remains
  unverified. VoiceOver/NVDA, actual 200% browser zoom, forced-colors and
  OS-level reduced motion were not tested. No new animation was added.
- No real hiring, verification, application acceptance or cancellation was
  performed during verification.

## Release order

Release the matching backend addition first, then the dashboard. No migration,
provider configuration or dependency change is required. Older API responses
remain safe: pending relationships without sender metadata show Pending and
do not offer cancellation. New production release approval is required by
AGENTS.md; the previous hiring-switch/guide release is a separate approval.
