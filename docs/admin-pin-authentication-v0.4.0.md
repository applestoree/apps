# Admin Authentication Decision — AppleStore Apps v0.4.0

**Decision:** Admin login uses the Supabase Edge Function secret named `PIN_LOGIN`.
**Target project:** `kvqukqlyzhokwmkyntad`
**Implementation branch:** `feat/applestore-backend-v0.4.0`
**Status:** selected by user; source implementation may proceed, but no production secret is created or changed by this decision.

## 1. Secret handling

- `PIN_LOGIN` is an Edge Function runtime secret, configured only in the Supabase project secret store.
- Never commit the PIN value to Git, place it in `.env.example`, expose it through frontend build variables, return it in an API response, or log it.
- The browser sends the PIN only over HTTPS to the dedicated admin login Edge Function.
- The function compares the submitted value against the runtime secret. Reject missing secret, malformed input, and invalid PIN with generic responses.
- Do not put the PIN in URL query parameters.

## 2. Session model

A successful PIN check must not return or persist the PIN as the session credential.

- Generate a cryptographically secure, high-entropy opaque session token server-side.
- Return the token once to the admin client; keep it in memory where practical (not LocalStorage).
- Store only a cryptographic hash of the token in a dedicated `as_admin_sessions` table.
- Session record includes created/expiry/revocation timestamps and minimal audit metadata; never store the raw token.
- Require the session token on every admin Edge Function request and validate it server-side before any privileged operation.
- Use a short configurable session lifetime and explicit logout/revocation.
- Do not treat the Supabase anon/publishable key, `orders_id`, guest UUID, or LocalStorage state as admin authentication.

## 3. Brute-force and abuse controls

- Apply server-side rate limiting to login attempts, with atomic enforcement across concurrent requests.
- Use generic failure responses to avoid revealing whether the secret is configured or which part of validation failed.
- Add progressive cooldown/temporary lockout and audit events without recording the submitted PIN.
- Validate request size and method; enforce HTTPS at the platform edge.
- Do not rely on client-side throttling or CORS as authentication.

## 4. Authorization boundary

- PIN login authenticates access to the single admin capability set; it does not provide per-user identity or role separation.
- All admin actions remain server-side and must independently validate the opaque session.
- Never grant direct browser access to `as_*` tables or Storage objects using the PIN.
- Admin actions include delivery-fee changes, payment verification, refund recording, tracking updates, and permitted cancellation transitions.
- Audit every privileged mutation with action, target record, timestamp, and session identifier (not the raw token or PIN).

## 5. Implementation impact

Add isolated admin session and login-rate-limit persistence to the `as_*` namespace, with RLS enabled and no direct anon/authenticated table access. Proposed Edge Function:
- `applestore-admin-login`: validates PIN and issues opaque session.
- Admin operation functions must validate that session before processing actions.
- `applestore-admin-logout`: revokes the current session.

Payment-proof upload/retrieval remains separately blocked until a scoped customer authorization mechanism is designed. Admin PIN authentication does not solve customer proof-upload authorization.

## 6. Remaining limitations and safeguards

A single shared PIN is a lightweight, single-admin gate, not strong individual identity management. Anyone who learns the PIN can authenticate until it is rotated and active sessions are revoked. Prefer a long, randomly generated PIN/passphrase, restrict who can access it, rotate it after suspected exposure, and keep session lifetimes short. For multiple admins or accountability by person, migrate to individual Supabase Auth identities with server-controlled roles.

## 7. Approval boundary

This decision authorizes implementation source/specification on the feature branch only. It does not authorize setting `PIN_LOGIN` in production, applying migrations, deploying functions, changing Storage, or merging/deploying. Those actions require separate explicit approval.
