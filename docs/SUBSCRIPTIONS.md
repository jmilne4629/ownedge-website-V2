# Subscription contract (test mode)

The free offer is a four-week personalised programme and one adjustment. The app decides that; this is solely a legacy staging contract, not
a paid-plan announcement or a live checkout. The website hides all account
controls until the server explicitly confirms test billing is enabled.

A customer signs into the same Firebase identity provider as the staging app.
The server verifies the Firebase ID token (including revoked token check and
verified email), derives the UID, and selects the price from the server catalogue.
Stripe Checkout is created for a mapped customer. The browser cannot supply a UID,
price ID, amount, or destination. Returning from Checkout is not proof of payment.

Signed Stripe events are accepted via raw request body and processed under an
account lease. The handler retrieves current subscription state from Stripe rather
than trusting webhook ordering. Event IDs are deduplicated in the same transaction
as the entitlement update. Only active, non-paused, matching-price, nonexpired
test subscriptions grant a test record. Scheduled cancellation preserves the
paid period; past_due/unpaid/canceled/incomplete/paused do not grant access.
Trials are disabled. Refund and dispute policy/reconciliation is not yet implemented.
Repeated customer/checkout creation is guarded by idempotency and leases; uncertain
old attempts require manual reconciliation. No live card details touch this server.

## Proposed app-facing data contract

Server-only collection web_billing_entitlements/{firebaseUid}:
schema ownedge.web-entitlement.v1, source stripe_test, active boolean, plan
monthly/annual or null, validUntilMs, subscriptionId, cancelAtPeriodEnd, conflict,
observedAtMs, updatedAt. The raw mapping, event and account collections must not
be readable/writable by clients. A separate app callable should return only
minimal access information for the authenticated UID. The app's backend must
enforce premium checks as well as UI gating. Never grant live access from a
stripe_test record. Future Apple/Google purchases need verified server-side
purchase sources and a unified effective-entitlement resolver, not overwriting
one channel's access with another. The app consumer is not included in this repo.

## Staging setup (after approval)

1. Configure a dedicated Firebase project whose ID ends -staging, -test or
   -sandbox. Set FIREBASE_STAGING_CONFIRMED=yes and use restricted ADC for that
   project only. Enable email/password; optional Google and Apple web OAuth
   require provider setup and authorised domains. Use the same staging project
   as the app. Never link production users to this preview.
2. In Stripe test mode configure two licensed recurring GBP prices matching the
   legacy test catalogue in server/policy.mjs (not future launch plans or prices);
   enable test customer portal (cancellation,
   payment method updates; plan changes disabled until tested).
3. Configure environment variables from .env.example privately. Set SITE_ORIGIN
   to the exact deployed HTTPS origin (or exact local loopback origin).
   Enable BILLING_ENABLED=yes only after setup. Use the server-built dist site.
4. Register /api/stripe/webhook for Checkout completed/async events,
   customer.subscription lifecycle events, and invoice.paid/payment_failed/
   payment_action_required. Use the test signing secret. HTTPS required in staging.
5. Confirm signed event success, retries, duplicates, out-of-order events,
   cancellation, failed renewals, duplicate checkout, two-account isolation,
   expiry, account deletion and restore. Confirm test records cannot unlock live app.
6. Confirm actual app entitlement integration before any paid launch. Separate
   production design, rules, receipts, operational reconciliation, refunds/disputes,
   privacy/terms and Apple/Google billing policy review are mandatory.

References: https://docs.stripe.com/billing/subscriptions/webhooks
https://docs.stripe.com/webhooks
https://developer.apple.com/app-store/review/guidelines/
https://support.google.com/googleplay/android-developer/answer/9858738

No actual payment, live subscription, Firebase deployment or production credentials
are included. Test-mode readiness is also unverified until integration tests pass.
