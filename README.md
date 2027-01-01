# AppleStore Apps

Version: **0.4.0**  
Status: **Implementation blueprint — not a deployed application**

## Source of truth

- `App.json` — canonical application configuration.
- `App.schema.json` — JSON Schema Draft 2020-12 validation contract.
- `docs/architecture.md` — application, storage, and workflow architecture.
- `docs/routes.md` — route and screen contracts.
- `docs/supabase-security.md` — backend and security boundaries.
- `validation/cross-structure-audit.md` — specification consistency audit.

## Product decisions

- Web and mobile responsive e-commerce application.
- Supabase/PostgreSQL backend.
- Guest-only customer experience; no Supabase Auth.
- Guest profile, cart, preferences, and order ID list are stored in browser LocalStorage.
- Order routes use `orders_id`; no separate guest token appears in the route.
- Manual payments: cash, bank transfer, and DuitNow QR.
- Pickup and manually priced delivery.
- Currency: MYR, represented as integer sen in storage.
- Inventory tracking is disabled in this baseline.

## Important access boundary

LocalStorage is browser-controlled and is not an authentication or authorization boundary. An `orders_id` route parameter is an identifier, not proof of ownership. The initial public order lookup contract must return only privacy-safe information. Private customer data, payment proof, and administrative operations must remain protected by server-side authorization and RLS.

## Current scope

This repository currently contains the finalized blueprint and supporting contracts. It does not yet contain a running frontend, Supabase migrations, Edge Functions, or deployed infrastructure. Those require a separate implementation phase and environment-specific configuration.
