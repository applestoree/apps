# Supabase Schema Audit — AppleStore Apps v0.4.0

**Target:** `apple-trx` / `kvqukqlyzhokwmkyntad`  
**Audit mode:** read-only  
**Audit date:** 2027-01-02  
**Blueprint:** `App.json` v0.4.0

## 1. Executive result

The target project is active and healthy (PostgreSQL 17.12). It already hosts a separate TRX commerce implementation. Its existing `trx_*` schema and Edge Functions do not implement the AppleStore Apps v0.4.0 contract. Direct reuse or alteration would couple two application contracts and is not approved.

**Decision:** preserve all existing `trx_*` objects. Implement AppleStore Apps as an isolated, additive namespace using `as_*` tables in `public` (RLS enabled; no direct `anon`/customer grants) and dedicated Edge Functions. The proposed namespace is a design recommendation, not a database change.

No DDL, DML, migration, bucket, policy, secret, function deployment, or production setting was changed during this audit.

## 2. Existing project inventory

| Area | Observed state |
|---|---|
| Project | `apple-trx`, `kvqukqlyzhokwmkyntad` |
| Status | `ACTIVE_HEALTHY` |
| PostgreSQL | 17.12 |
| Project migration history | 37 applied migrations |
| Storage internal migration history | 84 records |
| `public.trx_products` | 199 rows, 71 distinct `item_group_id` groups |
| `public.trx_orders` | Exists; 0 rows at audit time |
| Related commerce tables | `trx_order_events`, `trx_order_rate_limits` exist |
| Storage buckets | `images` (public, no configured size/MIME cap); `whatsapp-media` (private, 100 MiB cap, no MIME allowlist) |
| Payment proof bucket | Not found |
| Edge Functions | Existing TRX, WhatsApp, and commerce functions; no AppleStore Apps-specific function |

Counts are point-in-time observations and may change after this audit.

## 3. Contract mismatch findings

### DB-01 — Catalog table and field contract mismatch

Blueprint expects logical entities `categories`, `products`, and `product_variants`, including `slug`, `sku`, `category_id`, `price_minor`, `images`, and publication `status`.

Existing `trx_products` is a product-feed/variant-oriented table. It contains `item_group_id`, `title`, `description`, `price` (text), `sale_price` (text), `image_link`, `additional_image_link`, `color`, `size`, `availability`, and related feed attributes. It has no `slug`, `sku`, `category_id`, `price_minor`, or explicit published/draft status. The current product RPC groups rows by `item_group_id`.

**Impact:** frontend's current direct query against `products(id,name,slug,description,price_minor,images,status)` cannot work against this project. Mapping every existing feed row to a published storefront product would be an unapproved publication decision.

### DB-02 — Orders model mismatch

Blueprint expects normalized `orders`, `order_items`, `payments`, and `refunds` with integer MYR sen fields and the v0.4.0 order/payment lifecycles.

Existing `trx_orders` stores legacy TRX order fields such as `order_id`, `pickup_code`, `customer_name`, `customer_phone`, `shipping_method`, `payment_method`, JSON `items`, numeric `subtotal`, `shipping_cost`, and `total_amount`; it also has legacy customer/token and WhatsApp flow fields. It is not the v0.4.0 normalized order model.

**Impact:** do not reuse or rename this table. Existing status enum and fields must remain untouched.

### DB-03 — Existing commerce Edge Function contract mismatch

- `trx-products` is a public GET endpoint (`verify_jwt=false`) backed by service-role access. It returns grouped feed products and variant objects. It has no explicit storefront publication filter.
- `trx-orders` supports legacy order operations and private lookup based on authenticated customer context or an order access token.
- `create-trx-order` accepts legacy shipping methods (`pickup`, `dhl`, `poslaju`) and payment methods (`bank`, `ewallet`, `card`, `cod`), unlike v0.4.0 (`pickup`/`delivery`; `cash`/`bank_transfer`/`duitnow_qr`).

**Impact:** do not silently adapt these existing endpoints or change their behavior for AppleStore Apps.

### SEC-01 — Existing RLS and grants

- RLS is enabled on `trx_products` and `trx_orders`.
- No row policies were returned for those two tables.
- Their table ACLs showed privileges for `postgres` and `service_role`, not `anon` or `authenticated`.

This is consistent with server-mediated access. Preserve this posture; do not add public table grants to the legacy tables.

### SEC-02 — Storage contract mismatch

- Existing public `images` bucket has no configured file size or MIME allowlist.
- Existing private `whatsapp-media` bucket has a 100 MiB cap and no MIME allowlist.
- No dedicated private payment-proof bucket was found.

**Impact:** neither existing bucket is an approved payment-proof destination. Create a dedicated private bucket only through a separately approved migration, with the v0.4.0 10 MiB and JPEG/PNG/WebP/PDF constraints. Server-side validation must also inspect file signatures and order/payment association.

### SEC-03 — Authorization decisions not fully specified

The v0.4.0 contract explicitly forbids treating `orders_id` or LocalStorage guest UUID as proof of ownership. It also requires privileged admin operations, payment-proof authorization, and rate-limited public order lookup.

Two operational mechanisms still need implementation-level approval:
1. Admin identity/authorization for delivery-fee setting, payment verification, refunds, tracking updates, and reviewed cancellations.
2. A scoped, server-verifiable payment-proof upload authorization mechanism that does not turn the public `orders_id` route into an authorization credential.

Until resolved, admin mutation endpoints and private proof retrieval/upload must remain unavailable. The public order lookup can return only minimal, non-identifying status/progress.

### SEC-04 — Existing privileged routines

The project contains existing TRX order routines, including `create_trx_order_atomic` and `resolve_trx_order`, marked SECURITY DEFINER and granted to `service_role` (and postgres). Do not reuse or broaden their grants for AppleStore Apps. Any new privileged routine requires a separate review of schema qualification, fixed search_path, execute grants, and RLS bypass implications.

## 4. Recommended isolated target

Use additive public-schema tables with an `as_` prefix to avoid collisions and preserve existing TRX/WhatsApp systems:

- `as_categories`
- `as_products`
- `as_product_variants`
- `as_orders`
- `as_order_items`
- `as_payments`
- `as_refunds`

All tables: RLS enabled, no direct anonymous customer table access, and service-side access only until each public operation is implemented through a reviewed Edge Function. Monetary values: integer MYR sen. Product/variant prices and order item prices: server-derived snapshots.

Dedicated function boundary (proposed):
- `applestore-catalog` — public read of published product data only.
- `applestore-checkout` — validate cart and create order with server-side prices/totals.
- `applestore-orders` — privacy-limited public status lookup by `orders_id`, with rate limiting and generic errors.
- `applestore-payments` — manual payment submission and proof handling after upload authorization is approved.
- Admin operations are intentionally excluded until the admin authorization model is approved.

This is a proposal for code/migration review, not an instruction to deploy.

## 5. Validation performed

- Read project metadata, table definitions, project and Storage migration histories, Storage buckets, relevant RLS policies and ACLs.
- Inspected current commerce Edge Function contracts and selected database routine security metadata.
- Confirmed the product and order table presence/counts.
- No write operation was issued to the target project.

## 6. Gate

**Status: audit complete; implementation design required before any production mutation.**

Production DDL/DML, Storage bucket creation, policy changes, Edge Function deployment, secrets, and project settings remain blocked until a separate explicit approval.
