# Google business login and optional passwords

Verified locally on 13 December 2026. This is a release candidate; hosted Google
configuration and live OAuth validation follow explicit release approval.

## Setup and behavior

The business build uses `VITE_PORTAL=business`, `VITE_API_BASE_URL` for the existing API,
and public `VITE_GOOGLE_CLIENT_ID` for the new Google web client. Authorize the exact
business/local QA origins in that client. The ID is public; no Google client secret is
used or shipped. The admin build uses `VITE_PORTAL=admin` and exposes no Google entry.

The official Google Identity Services button handles existing-owner login and new-owner
registration. The registration ticket stays in memory, with a ten-minute server expiry;
it never enters a URL, history state or local storage. New owners complete the existing
business details without a password. Existing email owners connect Google in Security
after signing in. Password addition requires fresh Google proof. Password changes and
Google linking clear sensitive form values, revoke the old session and lead to sign-in.

## Verification

- Strict lint and TypeScript passed; the complete Node suite passed 254 tests.
- Business and admin production builds passed. Vite's runner config loader and an
  external temporary cache/output directory were used because the existing dependency
  cache directory is owned by root. No dependency permissions were changed.
- Browser checks covered Google registration's read-only email/no password, switching
  back to ordinary email registration, Arabic/English, narrow 390px layout, dark mode,
  password field autofill and visible keyboard focus. No real credentials were entered.
- Axe 4.13 and Pa11y 9.1.1 ran against local fixture-backed pages. Provider responses and
  notification delivery were isolated; normal product components were rendered.
- Manual VoiceOver and browser 200% zoom/reduced-motion verification were not completed.
  Native mobile tests separately cover 200% text and reduced animations.
- Hosted real Google consent/login remains a release validation step; current Google
  Testing-mode audience restrictions continue to apply.

## Existing dependency advisory

`npm audit` reports no high/critical findings and one moderate i18next deepExtend
advisory (GHSA-6jcc-5g8w-32mx). Localization resources are bundled static JSON; this
feature adds no untrusted resource merging or dependency. Defer its patch to a scoped
localization dependency update and review by 13 January 2027. No forced fixes were run.
