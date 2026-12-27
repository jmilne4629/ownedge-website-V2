# OwnEdge Website V2

Marketing and subscription-preview website. No live sales or real charges enabled.
Public product copy and generic integration contract only; do not commit credentials.

## Preview

Use Node 22 (the CI version) and npm. From a fresh checkout:

    npm ci
    npm test
    npm run build
    npm start

Open http://127.0.0.1:8080. By default this is a marketing preview; account and billing
are disabled. No API keys or AI tokens are required to preview. The visual product
interface is illustrative, not an app screenshot. Prices are proposals only and
must not be treated as launch pricing.

The transparent, lossless WebP logo is included in `public/ownedge-logo.webp`.
The build and development server do not download assets from the old website
repository. Dependencies are locked in `package-lock.json`; use `npm ci` rather
than regenerating the lockfile for routine builds.

## Checks

Stop the manual preview before running browser tests (they start a separate server
on port 8080 with billing explicitly disabled):

    npx playwright install chromium
    npm run test:browser
    npm audit

The browser tests exercise the preview at desktop and phone sizes and save
screenshots in `visual-checks/`. CI uses a Playwright-managed browser. To use a
locally installed compatible Chromium instead, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path.
See [dependency audit notes](docs/DEPENDENCY_AUDIT.md) for the current findings
and review requirements.

## Subscription integration

See docs/SUBSCRIPTIONS.md for staging configuration, lifecycle and required app
integration. Server is restricted to Stripe test keys and an explicitly confirmed
dedicated staging Firebase project. No live deployment workflow is included.
Do not turn on production charging by removing safety checks.

## Release gate

Review copy and brand, legal/renewal/tax terms, actual app capability and approved
pricing. Implement and test the app's server-side entitlement consumer and compliant
mobile purchase channels before enabling a paid plan. Complete end-to-end Stripe
test-mode lifecycle and security review. Review dependency audit results. Verify
deployment and monitoring. No claim of production readiness until all gates pass.

Merging the preview pull request updates the code on `main`; it does not publish
a website or enable payments. The website-to-Business-Hub integration is a later task.
