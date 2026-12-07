# Custom business-type icons

Administrators can upload an optional PNG, JPG or WebP image of up to 2 MB when creating or updating a business type. The icon selector is the first form field, before both names; its preview appears below the upload control. The form uses the same order in Arabic and English. Store settings and the administrator list display the uploaded image; missing or failed images display no icon or placeholder.

Uploads use the existing create/update endpoints with multipart `icon`, localized names and `is_active`. Edits without a new file retain JSON requests. Controls are disabled during saving; upload failures keep the form available for retry. This frontend requires the companion backend custom-icon upload change and its nullable `business_types.icon` migration before production deployment.

## Verification — 7 December 2026

- Eight isolated Chromium fixtures passed: English/Arabic, light/dark, 390/1440px. Both Create and Edit forms place the icon input before name inputs, and the preview follows the selector.
- Keyboard file selection and visible focus, invalid format/size feedback, upload failure/retry, multipart create/edit, and missing/broken image handling passed. Requests were intercepted fixtures; no production records changed.
- Axe WCAG A/AA checks passed for the complete modal and store picker. The forms had no horizontal overflow or runtime page errors; screenshots were reviewed in English light and Arabic dark themes. Reduced motion was enabled.
- TypeScript, source lint, six affected Node tests and the production build passed. Full repository lint retains the existing 180 errors in vendored tooling; no lint rules were weakened.
- Native zoom, forced colors and manual screen-reader checks were not performed. This record does not claim complete assistive-technology conformance.
