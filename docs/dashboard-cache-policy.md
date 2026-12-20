# Dashboard HTML freshness

Cloudways Vite CSR served `index.html` without an explicit cache policy. Chrome
could reuse older route HTML and load an old asset bundle after a successful
deployment. A fresh query string loaded the current bundle, reproducing the
entry-page cache problem independently of React state.

The dashboard now has a small Node static server, using Vercel's `serve-handler`:

- `npm run build` produces the same Vite `dist` output.
- `npm start` serves only `dist`, on the platform's `PORT` (default 3000).
- HTML, route entry pages, and the push worker use
  `Cache-Control: no-cache, max-age=0, must-revalidate`.
- Vite's fingerprinted `assets/` keep a one-year immutable cache policy.
- HTML navigations fall back to `index.html`. Missing assets return 404;
  directory listing, symlink following and write methods are disabled.

For the Cloudways Business and Admin apps, select **Other → Server-Side
Rendering (SSR)**, Node v24, npm, root `./`, build `npm run build`, and
`scripts/serve-dashboard.mjs` as Entry File, with no persistent folder.
The local equivalent is `npm start`. This is static serving;
the dashboard itself remains a client-rendered React application. Keep the
platform's existing security headers, CDN and access configuration.

Verify the final HTML response on `/` and `/orders/dispatch` and its script
asset after each release. The normal URL must load the same current bundle as
a fresh request. A browser's already stored heuristic cache may require one
hard reload when this policy is introduced. Do not disable CDN caching or
clear authentication/session data to update the dashboard.

Rollback: deploy the previous dashboard commit, restore Vite CSR with
`npm run build` and output `dist`, then verify the current entry page. The
database and backend are unchanged by this hosting adjustment.
