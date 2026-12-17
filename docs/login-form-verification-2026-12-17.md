# Login form update — 17 December 2026

The supplied Vondera login reference informed the form hierarchy and spacing;
Fadlos retains its own palette, illustration, typography and auth components.
The desktop form follows reading direction (right in Arabic, left in English).
The yellow panel omits the duplicate logo, audience label and old footer row,
and adds three localized illustrated benefits describing existing product capabilities.
Unboxed artwork, clear titles and open spacing replace the initial colored
card treatment. The generated illustrations follow the approved brand palette.

The primary action precedes the localized Or divider and official Google
button. Google uses its supported pill shape, centered logo and responsive
width capped at 400px; registration and password confirmation keep their
existing button presentation. The implementation follows the
[Google Identity button reference](https://developers.google.com/identity/gsi/web/reference/js-reference#width).

Arabic uses the existing dashboard IBM Plex Sans Arabic font, including the
shared BrandLogo wordmark; English uses Plus Jakarta Sans. The local preview
loads the same font stylesheet as the production entry point.

## Verification

- ESLint, TypeScript (`tsc --noEmit`) and production Vite build passed. The
  existing large JavaScript chunk warning remains; no thresholds changed.
- All 23 affected authentication and startup-localization Node tests passed,
  including verification routing, portal-role rejection, Google callback
  lifecycle, disabled submissions and registration differences.
- Browser inspection covered English and Arabic, light and dark, and 320,
  390, 768, 1024 and 1440px viewports. No horizontal overflow was observed.
  The final Arabic desktop form is right of the yellow panel. The official
  Google SDK rendered the pill button; no real account sign-in was submitted.
- The local preview uses the real Login/AuthLayout components and mocked
  authentication API/context, so dummy form submission cannot authenticate
  an account. Keyboard activation, password reveal/hide and error alerts
  were exercised. No browser console errors were observed in the mocked
  preview before loading the official Google SDK.
- axe-core CLI 4.13.0: no violations on English light and Arabic dark previews.
- pa11y 9.1.1: one contrast finding on the decorative dot in the shared dark
  Fadlos wordmark. This is logo text, covered by the logotype exception to
  WCAG 1.4.3; the raw finding is retained, without suppressing a rule.
- VoiceOver/NVDA, actual 200% browser zoom, forced-colors mode and OS-level
  reduced-motion testing were not performed. The existing reduced-motion
  CSS remains in place. These checks are not claimed as verified.

Local screenshots and raw check output are retained in the ignored
`output/login-form-2026-12-17/` directory. Production deployment is pending
fresh release approval, as required by AGENTS.md.

## Background accents

The illustrated benefits sit at the bottom of the story panel, with the main
artwork centered in the flexible space between the heading and benefits.
The follow-up adds a cropped cobalt ring and mint circle at opposite panel
edges using CSS pseudo-elements. They mirror with reading direction, remain
behind the content, cannot receive pointer input, and add no image downloads
or motion. Dark mode uses quieter cobalt and teal shades. English/Arabic
desktop and 320px mobile previews were checked after this addition.

For this follow-up, lint, the production build and all 19 auth tests passed.
The repeated two-page axe audit reported zero violations; pa11y retained only
the documented shared logotype-dot contrast exception. No additional screen
reader, browser zoom or OS accessibility-mode checks were performed.
