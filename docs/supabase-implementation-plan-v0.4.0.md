# Supabase Implementation Plan — AppleStore Apps v0.4.0

**Target project:** `kvqukqlyzhokwmkyntad`  
**Source of truth:** `App.json` v0.4.0  
**Implementation branch:** `feat/supabase-audit-implementation-v0.4.0`

## 1. Scope boundary

This plan implements the AppleStore Apps backend as an additive subsystem. Existing `trx_*`, WhatsApp, marketing, and other project objects are out of scope and must remain unchanged.

The current phase may add reviewed source code, SQL design documentation, tests, and CI in GitHub. It may not apply migrations, modify production rows/schema/policies/buckets, deploy Edge Functions, or change secrets/project settings.

## 2. Proposed database contract

| Logical entity | Proposed table | Core requirements |
|---|---|---|
| Categories | `as_categories` | id, name, slug |
| Products | `as_products` | id, name, slug, description, sku, category_id, price_minor, images, status |
| Variants | `as_product_variants` | id, product_id, sku, attributes, nullable price_minor override |
| Orders | `as_orders` | orders_id, guest correlation UUID, guest contact snapshot, fulfillment, address, integer totals, currency, order/payment status |
| Items | `as_order_items` | product/variant refs and immutable name/SKU/price/quantity/subtotal snapshots |
| Payments | `as_payments` | method, integer amount, status, reference, private proof object path |
| Refunds | `as_refunds` | payment ref, integer amount, method, reference, status, admin processing metadata |

All money is stored as integer sen (MYR). Server-side calculation is authoritative. Variant price overrides product price; otherwise product price applies. Inventory tracking remains disabled.

Exact SQL constraints, indexes, grants, RLS, and function contracts must be generated as reviewed migrations. Do not alter existing `trx_*` tables.

## 3. Function contract

### Catalog

- Public GET only.
- Return only products with explicit `published` status.
- Return only fields needed by the storefront.
- Never expose internal/admin metadata.
- Do not read directly from legacy `trx_products` until a reviewed mapping and publication rule are approved.

### Checkout

- Validate guest name/phone, optional email, fulfillment method, and delivery address.
- Accept product/variant identifiers and quantities only; ignore client-supplied price, subtotal, shipping fee, and total.
- Re-read active published catalog records server-side.
- Resolve variant override/default price and calculate integer-sen totals.
- Delivery fee must be authorized/operator-entered and fixed before customer confirmation.
- Use idempotency protection and rate limiting.
- Persist immutable order item snapshots.
- Return `orders_id` and only the minimum confirmation payload.

### Order lookup

- Accept `orders_id` as identifier, not credential.
- Return generic not-found/invalid responses to reduce enumeration.
- Rate-limit by IP/request fingerprint.
- Return only non-identifying status and fulfillment progress.
- Never return contact, address, payment reference, proof path, or admin metadata.

### Payment

- Cash: no proof file.
- Bank transfer/DuitNow QR: proof may be required.
- Max one file, 10 MiB, JPEG/PNG/WebP/PDF.
- Dedicated private bucket; no public URLs.
- Validate MIME, file signature, size, upload authorization, and payment/order association server-side.
- Payment verification is manual; no gateway integration.

### Admin

Admin mutations are not implementable until an admin identity/authorization model is selected. No public anonymous write path is permitted.

## 4. Frontend integration sequence

1. Replace the placeholder direct `products` query only after the new catalog endpoint and publication rules exist.
2. Add product/variant selection and a stable cart item key (product + variant).
3. Add product detail loading from the catalog endpoint.
4. Add checkout request with identifiers and quantities only.
5. Save returned `orders_id` in LocalStorage.
6. Render privacy-limited order status only.
7. Add payment submission after the scoped upload authorization is approved.
8. Keep admin screens out of scope until admin authorization is approved.

## 5. Required decisions before production migration approval

- Product data source and mapping from the existing 199 `trx_products` rows / 71 groups, including slug, SKU, category, and explicit published/draft status. No automatic import is authorized.
- Whether existing public `images` URLs are acceptable as product images, or a new media policy is required.
- Scoped payment-proof upload authorization without treating `orders_id` as authorization.
- Admin authorization model and audit actor identity.
- Whether delivery fee is set by an authorized operator before order confirmation and how that operator is authenticated.
- Confirmation of exact pickup address and delivery address schema already defined in `App.json`.

## 6. Verification gate

Before applying any production migration:
- Review SQL diffs and migration ordering.
- Run local typecheck/build and Edge Function tests.
- Verify RLS, grants, function execute privileges, Storage policy, and negative access cases.
- Run Supabase advisors and inspect all findings.
- Obtain explicit approval for production database changes.
- Deploy Edge Functions only after separate deployment approval.
