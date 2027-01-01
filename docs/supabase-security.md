# Supabase Security Contract — v0.4.0

## Baseline

- Supabase PostgreSQL.
- No customer Supabase Auth.
- RLS is required on exposed tables.
- Public client uses only the publishable/anon key.
- Service-role and secret keys must never be shipped to browsers or mobile clients.
- No production database, secrets, or deployment changes are included in this repository change.

## Access policy

### Catalog
Public read access may be granted only to published catalog records and required related fields. Writes remain server/admin-only.

### Orders
Do not grant unrestricted public SELECT on orders or order_items. Do not treat LocalStorage values or `orders_id` as authorization credentials.

The current product requirement specifies an ID-only route with no separate guest token. Therefore the public order endpoint must be privacy-limited and rate-limited. It must not return customer contact details, delivery address, payment references, proof paths, or administrative fields.

If the product later requires full private order details on a guest device, add a separately reviewed server-verifiable ownership mechanism (for example, an HttpOnly same-site session or a one-time verification flow). That is a future security decision and is not silently added to v0.4.0.

### Checkout and pricing
- Validate product and variant availability/status server-side.
- Recalculate unit prices, quantities, subtotal, shipping fee, and total server-side.
- Ignore client-supplied totals.
- Validate delivery fee is operator-approved before order confirmation.
- Use integer minor units for all money.

### Payment proof storage
- Private bucket only.
- No public object URLs.
- Authorize upload and retrieval server-side.
- Validate file size, declared MIME type, file signature, and order/payment association.
- Store object path, not a public URL.

### Admin operations
Delivery fee updates, payment verification, courier tracking updates, cancellations requiring review, and refunds are privileged operations. Do not expose them through anonymous client writes. The admin authorization model must be established before implementing admin operations.

## Operational protections
- Rate-limit order lookup and payment submission.
- Use generic error responses to avoid order enumeration.
- Log administrative changes without recording secrets or payment proof contents.
- Never rely on client-side route guards as security controls.
