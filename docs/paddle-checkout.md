# Paddle payment links

After deploying the business portal, set the sandbox default payment link in
Paddle Checkout settings to `https://business.fadlos.com/checkout`. Keep the
notification destination at
`https://api.fadlos.com/api/v1/subscriptions/webhook`. Neither should depend on
ngrok in the hosted environment.

Paddle appends `_ptxn` to payment links, including payment-method update links.
The `/checkout` page loads Paddle.js without requiring an application session.
A single valid transaction identifier is required before loading the SDK;
Paddle opens the supplied transaction automatically. The page redirects to login
on the administrator or an unconfigured portal. An anonymous session-bootstrap
or refresh failure must reject the API request without navigating away from
`/checkout`; ordinary protected pages retain their login redirects. It never
grants store access or marks a subscription paid. The signed backend webhook remains authoritative.

Only `VITE_PADDLE_CLIENT_TOKEN` is bundled in the frontend. Store the API key and
webhook signing secret as Sensitive backend variables in Cloudways. Preserve
sandbox mode and the existing USD catalog during this release.

Validation covers invalid/duplicate transaction parameters, business-only route
access, both production builds, and real Paddle sandbox checkout opening while
signed out. Completing a purchase is separate from opening the payment form.

Paddle's contract:
https://developer.paddle.com/build/transactions/default-payment-link/
