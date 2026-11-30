# OwnEdge Website V2

Marketing and subscription-preview website. No live sales or real charges enabled.
Public product copy and generic integration contract only; do not commit credentials.

## Preview

Node 22+. Install dependencies (generate and review the lockfile before any deployment):

    npm install
    npm test
    npm run build
    npm start

Open http://127.0.0.1:8080. By default this is a marketing preview; account and billing
are disabled. No API keys or AI tokens required to preview. The visual product
interface is illustrative, not an app screenshot. Prices are proposals only.

## Subscription integration

See docs/SUBSCRIPTIONS.md for staging configuration, lifecycle and required app
integration. Server is restricted to Stripe test keys and an explicitly confirmed
dedicated staging Firebase project. No live deployment workflow is included.
Do not turn on production charging by removing safety checks.

## Release gate

Review copy and brand, legal/renewal/tax terms, actual app capability and approved
pricing. Implement and test the app's server-side entitlement consumer and compliant
mobile purchase channels. Complete end-to-end Stripe test-mode lifecycle and security
review. Pin/audit dependencies and add a lockfile. Verify deployment and monitoring.
No claim of production readiness until all gates pass.
