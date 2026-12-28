# Website legal pages

Privacy, terms and contact cover the website only. The mobile app retains its
own terms and privacy materials. The founder confirmed the free programme
offer is independent of the launch list, and approved deletion when consent
is withdrawn, or by 12 months from sign-up or 90 days after launch communications
end, whichever comes first. No public website or email service has been activated.

## Build and preview

`npm run build -- --mode preview` produces a **fictional** legal identity for
local tests only, marks every page noindex and produces a marker that blocks the
Express server from serving it in production or on a non-loopback host. No real
operator data goes in the public repository or CI artifacts. CI uses this mode.
Do not publish this build.

A normal `npm run build` validates the following public settings from the
environment (or an ignored local .env file). It fails with a clear error if the
contact email or legal operator is absent, or if retention is not approved.
The brand stays "OwnEdge"; the legal pages identify the confirmed legal entity.
For a limited company, all three registered company details are required as well.

- OWNEDGE_PUBLIC_CONTACT_EMAIL
- OWNEDGE_PUBLIC_LEGAL_NAME
- OWNEDGE_PUBLIC_RETENTION_APPROVED=yes (only after founder approval)
- OWNEDGE_PUBLIC_COMPANY_NUMBER
- OWNEDGE_PUBLIC_REGISTERED_OFFICE
- OWNEDGE_PUBLIC_REGISTERED_IN

Use the approved public contact address and exact registered details, not
personal information or placeholders. Values are escaped before HTML rendering;
unrelated environment values never enter the public bundle. Keep credentials
and private addresses out of Git. Confirm the registered office is suitable for
public display before launch. Run the preview and tests with fictional settings.

Express serves /privacy, /terms, and /contact directly and a true 404 page
for missing website routes. The existing API routes, billing-off default and
early access form are preserved.

## Before publication

This wording is a review draft for the founder and qualified legal counsel;
the public pages are not labelled draft. Do not publish yet. Confirm:

- Exact controller identity, public contact mailbox and registered-company
  disclosures (registered office, number and jurisdiction as applicable).
- UK GDPR/PECR lawful bases, effective withdrawal and consent evidence,
  suppression requirements, complaints and response procedure, ICO registration
  or fee obligations, and age-appropriate wording.
- Google Cloud Firestore processor terms, actual hosting and storage location,
  international transfer safeguards, access controls, infrastructure request
  logs, contact mailbox provider and any future email processor.
- Retention and deletion, including the daily operator cleanup in
  [EARLY_ACCESS.md](EARLY_ACCESS.md), exports, backups, correspondence and any
  legally required records. There is no scheduled retention service yet.
- The forthcoming aggregate counts and any temporary browser storage, including
  PECR requirements, against the actual implementation in Task 6.
- Website consumer terms, ownership and rights carve-outs. The website does
  not provide app terms or promise access details, a trial, launch date or
  medical benefits.

The app development branch youth policy confirms the app is 13+, ages 13–15
require parent/guardian agreement, and under-18 training/chat/sharing limits
apply. Website mailing list age confirmation is separately 16+. The existing
app terms use legacy coach naming, promotional trial wording and incomplete
contact/registered-office fields; counsel should reconcile the app terms and
website-only scope independently. No private app code or terms were copied here.

Official guidance consulted:

- ICO, providing privacy information:
  https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/
- ICO, electronic mail marketing:
  https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/how-do-we-comply-with-the-pecr-electronic-mail-marketing-rules/
- ICO, complaints: https://ico.org.uk/make-a-complaint/
- GOV.UK, company trading disclosures:
  https://www.gov.uk/running-a-limited-company/signs-stationery-and-promotional-material
