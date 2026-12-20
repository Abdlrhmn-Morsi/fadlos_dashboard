# Dashboard HTML freshness

The Business and Admin dashboards use Cloudways **Vite → Client-Side Rendering
(CSR)**, npm, build command `npm run build`, output directory `dist`.
Keep the existing CDN and security configuration.

Route HTML previously had no explicit freshness policy. Chrome could reuse an
older entry page after deployment and load an older asset bundle. A fresh query
string loaded the current bundle, reproducing the entry-page cache issue.

In each dashboard application, Web Rules → Custom Headers sets:

- Action: Set; header: `Expires`.
- Value: `Thu, 01 Jan 1970 00:00:00 GMT`; Always Apply enabled.

Cloudways rejects a custom `Cache-Control` header for this application type.
The past expiry makes route HTML immediately stale. Fingerprinted Vite assets
retain the platform's `Cache-Control: public, max-age=31536000`, which takes
precedence over `Expires`. Verify both responses after every release; do not
assume a saved hosting rule reached the public response.

After deployment, purge the application's Cloudflare Enterprise cache. Open the
normal dashboard URL and confirm its script matches the deployed build. Existing
browser entries cached before this rule may need one hard reload. Do not clear
session data or disable caching for fingerprinted assets.

A Node static-server hosting experiment was rolled back after the normal URL
routed to the wrong service despite a successful deployment status. No Node
runtime or extra serving dependency is required by the retained static setup.

Rollback by deploying the prior dashboard commit with the same Vite CSR build
settings, then purge and verify the normal URL. This policy requires no backend
or database changes.
