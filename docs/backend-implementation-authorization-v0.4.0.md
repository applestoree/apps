# Backend Implementation Authorization — AppleStore Apps v0.4.0

**Target repository:** `applestoree/apps`  
**Target Supabase project:** `kvqukqlyzhokwmkyntad` (`apple-trx`)  
**Implementation branch:** `feat/applestore-backend-v0.4.0`  
**Authorization:** architecture approved by the user on 2027-01-02.

## 1. Approved architecture

- Additive, isolated AppleStore Apps data model using the `as_*` namespace.
- Dedicated Edge Functions using the `applestore-*` prefix.
- Preserve all existing `trx_*`, WhatsApp, marketing, and other project objects and behavior.
- Enable RLS on every new table.
- No direct anonymous/customer table grants; customer operations must pass through reviewed server-side functions.
- The browser may use only a publishable/legacy anon key. Never expose a secret or service-role key.
- Product records imported from `trx_products` must remain draft until explicitly reviewed and published.

## 2. Work authorized on this branch

- Produce and review the concrete database contract and migration source.
- Implement safe, isolated Edge Function source code and tests where the required security contract is settled.
- Add validation and CI coverage.
- Update implementation documentation and report any unresolved decision before implementing dependent functionality.

## 3. Explicitly not authorized

This approval does not authorize:
- Applying any migration or SQL DDL/DML to the production project.
- Creating or changing Storage buckets, policies, or production data.
- Deploying or replacing Edge Functions.
- Changing project settings or secrets.
- Importing or publishing catalog records.
- Merging any pull request or deploying the frontend.

Each of these requires a separate explicit approval.

## 4. Implementation blockers retained from the audit

The following must remain unavailable until their contracts are separately resolved:
1. Admin identity and authorization for delivery fees, payment verification, refunds, tracking, and order cancellation.
2. A server-verifiable, scoped authorization mechanism for payment-proof upload and retrieval. `orders_id` and LocalStorage values are not credentials.
3. Product mapping rules for legacy `trx_products` fields that do not exist in the v0.4.0 model (slug, SKU, category, and publication state).
4. Whether the existing public `images` bucket is acceptable for public product media.

Until these are resolved, do not expose admin mutation or payment-proof operations. Do not publish legacy catalog rows automatically.

## 5. Tooling and verification constraint

The Supabase skill requires creating migration files with `supabase migration new`; the CLI was not available in the previous environment check. Do not invent migration filenames or claim local migration/test validation. Recheck CLI availability in the implementation environment. If unavailable, continue with non-migration source/specification work and report the blocker rather than applying production DDL through MCP.

## 6. Current status

- Architecture approval: **approved**.
- Implementation branch: **created** from `feat/supabase-audit-implementation-v0.4.0`.
- Production database, Storage, secrets, Edge Function deployment, merge, and frontend deployment: **blocked pending separate approval**.
- Admin and payment-proof workflows: **blocked pending security decisions**.
