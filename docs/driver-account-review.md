# Driver account case review

The platform route is `/drivers/closure`; merchant handover is `/delivery-drivers/closure`. The authenticated role/store controls every backend scope. Page links alone confer no access.

Platform case view/manage and evidence view/manage are separate permissions. They are defined in both the frontend enum and backend permission groups, with no automatic grant to ordinary administrators. Cases show deadlines, independent ownership, obligations and relevant store responses. Document payloads are fetched only after an authorized reviewer supplies a purpose and current password. The viewer uses private, no-store POST responses and revocable in-memory blob URLs, with no ordinary bulk-export endpoint.

A store records its own handover/settlement facts and can remove its relationship. It cannot close the global account, waive another store's debt or see archived documents. The remove action explicitly says “Remove from this store.” Platform finalization is offered only for READY cases with clear obligations; the server rechecks every condition and version.

Independent account recovery supplies a short-lived session to the verified driver through the approved support channel. The driver enters their own email code; staff must never collect it. Approval alone changes no credentials. Missing-document exceptions and legal holds require another authorized reviewer. Their pending/review dates are visible in a paginated security queue; no self-approval or financial override is available.

Forms use the existing workspace input/select/textarea/panel styles and shared dialog. Passwords and private image URLs are cleared after their use. Actions guard duplicate requests and handle failures without claiming a successful deletion.

Verification: existing lint/build commands plus focused component, route and permission Node tests. Browser checks use an explicitly isolated loopback fixture API and real page components, including Arabic/RTL at 360 pixels, English, dark/light layout and keyboard focus. Fixture data performs no real review or account mutation. Full screen-reader speech and live provider acceptance remain release checks.
