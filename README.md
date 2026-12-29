# OwnEdge Website V2

Football-first marketing preview. Every player who joins OwnEdge gets a four-week training programme made personally for them and one adjustment to it, free. After that a subscription keeps their training adjusted. This is the standard offer, not an early access deal, and does not depend on joining the launch mailing list. The price is not published. No live sales or real charges enabled.
Public product copy and generic integration contract only; do not commit credentials.

## Preview

Use Node 22 (the CI version) and npm. From a fresh checkout:

    npm ci
    npm test
    npm run build -- --mode preview
    npm start

Open http://127.0.0.1:8080. By default this is a marketing preview; account and billing
are disabled and the entire Account section and navigation links remain hidden
unless the server confirms test billing is enabled. No API keys or AI tokens are
required to preview. The explicit preview build uses a fictional legal identity,
sets noindex and is restricted to loopback/non-production. A public build fails
unless confirmed legal settings are supplied; see [website legal pages](docs/WEBSITE_LEGAL.md). The visual product interface is illustrative, not an app
screenshot. Launch list sign-up (called `early-access` in the code) defaults to an opening-soon message. See
[Launch list](docs/EARLY_ACCESS.md) for local memory preview and the future separate
website-only Firestore project, private export and deletion tools. No live project
exists as part of this task. The privacy, website terms and contact pages are available from the footer and
through their direct URLs.

The transparent, lossless WebP logo is included in `public/ownedge-logo.webp`.
The build and development server do not download assets from the old website
repository. Dependencies are locked in `package-lock.json`; use `npm ci` rather
than regenerating the lockfile for routine builds.

## Checks

Stop the manual preview before running browser tests (they start a separate server
on ports 8080 and 8081 with billing explicitly disabled; the second uses
in-memory early access storage):

    npx playwright install chromium
    npm run test:browser
    npm audit

The browser tests exercise the preview at desktop and phone sizes and save
screenshots in `visual-checks/`; test-only account visibility and selection are also checked without contacting live payment or authentication services. CI uses a Playwright-managed browser. To use a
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

Review copy, brand, real app screenshots, legal terms and actual app capability.
Confirm the legal operator, registered company disclosures, approved privacy
wording, retention workflow and processor/hosting details before public launch.
Before a later paid plan, agree its contents, price, renewal and tax terms. Implement and test the app's server-side entitlement consumer and compliant
mobile purchase channels before enabling a paid plan. Complete end-to-end Stripe
test-mode lifecycle and security review. Review dependency audit results. Verify
deployment and monitoring. No claim of production readiness until all gates pass.

Merging the preview pull request updates the code on `main`; it does not publish
a website or enable payments. The website-to-Business-Hub integration is a later task.
