# Dependency audit — 27 December 2026

`npm audit` on the newly resolved dependencies initially reported 4 high and
8 moderate findings (0 critical). The high findings were one underlying gRPC
advisory chain across `@grpc/grpc-js`, `@firebase/firestore`,
`@firebase/firestore-compat` and `firebase`.

The lockfile and targeted override select `@grpc/grpc-js@1.14.7` for the older
Firestore client dependency. It is the same patched major/version already
resolved for the Admin SDK's Firestore dependency. The frontend only imports
Firebase App and Auth; no client Firestore code is used. This avoids a forced
Firebase major upgrade and does not alter the server billing code. Review and
remove the override when Firebase's normal dependency range resolves to a
patched release.

After the change, `npm audit` reports **0 high, 0 critical, 8 moderate**. The
remaining findings are the chain stemming from UUID buffer bounds checking
(v3/v5/v6 with a provided buffer):

- `uuid`
- `gaxios`
- `google-gax`
- `retry-request`
- `teeny-request`
- `@google-cloud/firestore`
- `@google-cloud/storage`
- `firebase-admin`

The audit suggests a Firebase Admin major upgrade for the full chain; that
would affect the staging billing integration. Do not run a forced major
upgrade without lifecycle regression tests. The site defaults to disabled
billing. The server initializes the billing Firebase Admin instance only when
test billing is explicitly enabled; early access has an independent website-only
instance, disabled by default. Review the remaining findings before enabling
billing or connecting live services. No live Stripe or Firebase tests were run.
