# Website launch list

The site calls this the launch list. `early-access` remains the name in code, settings
and storage. It is only for launch emails; it gives no access and no offer.

By default the list is disabled (including when billing is disabled). No real project
has been created. The production setup is a separate, website-only Firebase project,
never the player app or billing project. The app's database must not be used.

## Local preview

Build first, then run on loopback with fictional addresses using a reserved
`.invalid` domain only:

    npm ci
    npm run build -- --mode preview
    EARLY_ACCESS_STORAGE=memory EARLY_ACCESS_SITE_ORIGIN=http://127.0.0.1:8080 HOST=127.0.0.1 BILLING_ENABLED=no npm start

Memory is deliberately unavailable in production and resets on restart. When the
configuration is missing, invalid or the database readiness probe fails, the website
shows “Sign-up is opening soon.” instead of the form. The form links to the website-only /privacy notice. Review the notice and
confirm the operator and processor details before publication.

## Future website-only project (requires founder approval)

Create a **new** project with ID beginning `ownedge-website` (max 30 characters),
set up Firestore, and deploy the deny-all `firestore.rules` to that project. Do not
give browsers Firebase credentials or database access. The backend uses a distinct
named Firebase Admin instance with an explicitly configured project ID and
application-default credentials. The deployed server service account needs the
minimum Firestore data permissions in that project only. Never copy the app's
credentials or grant cross-project access. No service account key file is needed.

After the project and its rules are verified, configure these server environment
settings (replace placeholders only in the hosting environment):

    EARLY_ACCESS_STORAGE=firestore
    EARLY_ACCESS_SITE_ORIGIN=https://your-website.example
    EARLY_ACCESS_FIREBASE_PROJECT_ID=ownedge-website-placeholder
    EARLY_ACCESS_FIREBASE_CONFIRMED=yes

Keep `BILLING_ENABLED=no`. The origin is exact (scheme, host and optional port,
without trailing slash). Readiness checks read a fixed non-personal document path
and cache the result briefly. No actual Firestore connection is made by automated
tests; verify the approved project and permissions before launch.

## Data and protections

The collection `early_access` contains exactly the normalized email, UTC ISO
creation time, consent wording version (`2026-12-27.v1`) and affirmative over-16
confirmation. The deterministic SHA-256 document key prevents duplicate rows via
atomic create. The key is not anonymous data. Duplicate submissions return the same
response as new entries. No names, ages, IP addresses or browser identifiers are
stored. No messages are sent. Update the consent version in
`shared/early-access-policy.mjs` when consent wording changes, and keep the visible
labels synchronized. The privacy notice describes the founder-approved retention policy.

The API requires exact-origin JSON (2 KB maximum), server-side validation, a trap
field, and per-process limits of 60 attempts/minute globally and five valid
attempts per normalized address per ten minutes. The address limiter stores
short-lived, keyed hashes in bounded memory; no IP is used. These limits are not
distributed across replicas and reset on restart; review abuse prevention during
hosting setup. No app-level request logging is enabled. Hosting request logs can
collect IPs by default: before deployment, ensure platform logging/retention and
access rules meet the website's privacy commitments, including excluding
IP-bearing request logs. Avoid logging bodies and SDK error details.

## Operator export and deletion

Use your own Google login, with the required Firestore permissions in the new
website project. On your private machine, authenticate via
`gcloud auth application-default login`; do not create or download service account
keys. Set the three Firestore settings above (storage, project ID and confirmation).
The tools reject key-file credentials and the emulator override. No operator
command is exposed to browsers.

    npm run early-access:export -- "$HOME/private/ownedge-launch-list.json"
    npm run early-access:delete

Create the private destination directory beforehand. The export refuses an
existing file, a relative path, and any path inside this repository (including
symlinked parent directories). It writes mode 0600; keep it private and remove
it according to the retention policy. The delete command prompts for an email
instead of accepting it in command-line arguments. Enter the requested email
at the prompt; the outcome is deliberately identical for an absent entry.
Neither tool prints addresses or database errors. Do not run these against the
player app, commit exports, or use real addresses in tests.

## Retention (founder approved)

Delete on withdrawal, or 12 calendar months after sign-up or 90 days after
launch communications end, whichever is first. Set
`OWNEDGE_LAUNCH_EMAILS_ENDED_ON=YYYY-MM-DD` when launch communications end
(and stop collecting sign-ups). Run the owner-only cleanup daily when the list
is live. It is a dry run unless explicitly applied:

    npm run early-access:purge
    npm run early-access:purge -- --apply

The cleanup uses the existing website-only Google credentials, verifies the
stored creation time when deleting, and reports counts only. It does not
schedule itself, delete backups or erase private exports; operators must remove
those separately. Arrange a daily retention check and withdrawal-handling process
before opening sign-up. Review suppression record requirements with legal counsel
before sending any launch emails.
