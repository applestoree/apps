# Implementation Status — AppleStore Apps v0.4.0

## Implemented in the frontend foundation branch

- React + Vite + TypeScript application shell.
- Responsive home and shop screens.
- Supabase client configuration through environment variables.
- LocalStorage guest identity, cart, and order ID list.
- Cart quantity management and subtotal display.
- Guest checkout contact form stored locally.
- Order history and `orders_id` route placeholders.
- No fake checkout submission or fake payment success.

## Validation

- GitHub Actions Frontend CI run `53166641506` passed: install, typecheck, and Vite build.
- This Supabase audit branch has its own workflow run pending; do not infer its result from the earlier branch's CI.

## Supabase audit outcome

- Target project: `kvqukqlyzhokwmkyntad` (`apple-trx`), active and healthy.
- Existing `trx_products` and `trx_orders` contracts do not match AppleStore Apps v0.4.0.
- Existing TRX Edge Functions must not be reused or modified without a separately reviewed adapter contract.
- Audit report: [supabase-audit-v0.4.0.md](./supabase-audit-v0.4.0.md).
- Proposed isolated implementation: [supabase-implementation-plan-v0.4.0.md](./supabase-implementation-plan-v0.4.0.md).

## Not implemented yet

- AppleStore Apps-specific database migrations or deployed schema.
- AppleStore Apps-specific catalog, checkout, order, and payment Edge Functions.
- Payment proof upload and private Storage bucket.
- Admin authorization and privileged operations.
- Product detail data binding and end-to-end integration tests.
- Production deployment.

## Security boundaries

- Customer Supabase Auth remains disabled.
- LocalStorage guest UUID and `orders_id` are not authorization credentials.
- Public order lookup must remain privacy-limited and rate-limited.
- No public anonymous table writes.
- No service-role or secret keys in browser/mobile bundles.
- No production database, Storage, Edge Function, secret, or project setting was changed during the audit.

## Configuration

Copy `.env.example` to `.env.local` and supply only the project URL and publishable/anon key. The current frontend catalog query still expects a logical `products` schema that does not exist in the target project; do not enable it against production until the dedicated catalog API/schema is reviewed and approved.
