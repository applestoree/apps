# Admin Session Implementation — v0.4.0

## Implemented source

- `supabase/functions/applestore-admin-login/index.ts`: POST-only PIN validation, request-size validation, atomic rate-limit RPC calls, 256-bit random opaque token, SHA-256 token hash persistence, 30-minute session.
- `supabase/functions/_shared/admin-auth.ts`: server-side bearer token validation against non-revoked, unexpired `as_admin_sessions` rows.
- `supabase/functions/applestore-admin-logout/index.ts`: revokes the current session.
- `docs/sql/admin-session-contract-v0.4.0.sql`: reviewable schema/RPC source; not a migration and not applied.

## Rate-limit policy

Each login request atomically reserves an attempt before PIN comparison. Five attempts in a 15-minute window trigger a 15-minute lockout for the source key. The SQL upsert serializes updates per source key, including concurrent requests. The source key is SHA-256 hashed with the configured PIN as an additional secret input; the raw IP is not persisted. The function prefers platform-provided `cf-connecting-ip` or `x-real-ip`, with `x-forwarded-for` fallback. Confirm the trusted proxy header for the target deployment before production use; do not assume arbitrary forwarded headers are trustworthy.

## Required deployment configuration (not performed)

- Supabase Edge Function secret `PIN_LOGIN` must be configured separately by an authorized operator.
- Runtime also needs the project URL and server-only service-role credential.
- Configure `verify_jwt = false` only for these dedicated functions because the opaque admin token is validated in function code. Do not disable gateway JWT verification globally.
- Restrict CORS to the actual admin application origin before deployment. Current permissive preflight is a development placeholder, not a production policy.
- Keep the token in memory in the browser; never persist it in LocalStorage or logs.

## Important review notes

1. The schema SQL must be generated into a real migration with `supabase migration new` once CLI tooling is available.
2. The login source calls atomic RPCs defined by that SQL. It is not operational until the migration is reviewed and applied to a non-production test database.
3. Existing admin mutation endpoints are intentionally not created. Session validation is reusable but no delivery-fee, payment-verification, refund, tracking, or cancellation mutation is exposed.
4. No customer payment-proof endpoints are included.
5. PIN comparison hashes both values before a fixed-length comparison. This reduces straightforward timing leakage; it is not a substitute for rate limiting and secret rotation.

## Verification status

Source inspection only. Deno and Supabase CLI were not available in the implementation environment. No tests, local database validation, migration application, secret changes, Edge Function deployment, production DB mutation, merge, or frontend deployment were performed.
