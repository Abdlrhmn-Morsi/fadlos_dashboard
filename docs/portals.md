# Business and administrator portals

Deploy the same dashboard repository as two Cloudways applications on the
existing Starter server. This uses four application slots in total (website,
API, business and admin); it does not require a second server or database.

| Application | Domain | Public build configuration |
| --- | --- | --- |
| Website | fadlos.com, www.fadlos.com | NEXT_PUBLIC_API_URL=https://api.fadlos.com/api/v1 |
| Business dashboard | business.fadlos.com | VITE_PORTAL=business |
| Platform dashboard | admin.fadlos.com | VITE_PORTAL=admin |
| Backend | api.fadlos.com | See backend secret configuration |

Both dashboard builds need VITE_API_BASE_URL=https://api.fadlos.com/api/v1.
Only public client configuration, including Firebase client/VAPID settings,
belongs in VITE variables. PayTabs uses a hosted checkout URL returned by the
backend; it needs no browser payment key or Paddle token. Never put PayTabs server
keys, service-account credentials or APNs private keys in the browser. Rebuild
after changing public variables. Follow [PayTabs checkout](paytabs-checkout.md)
for EGP billing and test payments on the production domains. Keep the backend in
PayTabs test mode until the approved live profile is configured.

Production portals require a recognized domain or an explicit VITE_PORTAL.
Conflicting known domain/build settings fail closed. Development localhost may
retain the combined operations workspace; use VITE_PORTAL to test either portal.
The admin portal has its own sign-in/recovery copy and does not render store
registration. The business portal accepts owners and employees. Admin accepts
platform admins and super admins. Existing sessions from the wrong role family
cannot mount a protected workspace.

The backend exposes scoped login and recovery endpoints. It selects only the
portal's role family before validating credentials or sending recovery mail.
Shared identifiers within that family require a unique username or explicit
API role selection; recovery does not pick an arbitrary account.

Configure backend ADMIN_PORTAL_URL=https://admin.fadlos.com and
BUSINESS_PORTAL_URL=https://business.fadlos.com. Optional
ADMIN_PORTAL_EXTRA_ORIGINS and BUSINESS_PORTAL_EXTRA_ORIGINS allow comma-separated,
exact HTTPS temporary deployment origins during launch. These are also CORS
allowlist entries; remove temporary origins after cutover.

The API uses separate admin_auth_token/admin_refresh_token and
business_auth_token/business_refresh_token cookies. Cookies remain host-only,
Secure and HttpOnly. JWT extraction, refresh and logout select only the current
portal's cookies, without a fallback to another portal's or legacy cookies.
Authenticated requests also enforce the Origin's role family. Mobile clients
retain their existing bearer tokens and customer/delivery endpoints.

Hostnames and frontend navigation are not authorization boundaries. Every API
still validates the current database account, active membership, role,
permissions and store scope. Read-only store administration no longer grants
access to business write/team routes; explicit platform content permissions
continue to authorize their matching content routes.

Verify both HTTPS domains, deep-link fallback, Arabic/mobile auth, forbidden
cross-role login, me/refresh/logout, scoped recovery, and direct API denial before
considering the release complete. A passing build does not prove deployment.
