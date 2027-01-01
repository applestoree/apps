# Architecture Contract — AppleStore Apps v0.4.0

## 1. Application

- Type: e-commerce.
- Platforms: responsive web and mobile.
- Backend: Supabase PostgreSQL.
- Customer authentication: disabled.
- Customer mode: guest-only.
- Design baseline: Apple E-commerce Design System v1.0.

## 2. Browser LocalStorage

LocalStorage is used for non-authoritative guest experience state:

| Key | Purpose | Authoritative |
|---|---|---|
| `trx_guest_user` | Guest UUID and checkout contact draft | No |
| `trx_cart` | Cart items and selected variants | No |
| `trx_orders` | Previously created `orders_id` values | No |
| `trx_user_preferences` | UI preferences | No |

Do not store payment credentials, private payment proof, privileged keys, or trusted authorization claims in LocalStorage. Browser data can be edited, copied, or deleted by the user and may be exposed by XSS.

The server recalculates prices and totals. Product, variant, shipping fee, and order totals received from the browser are untrusted.

## 3. Guest lifecycle

1. On first use, create a random guest UUID in the browser.
2. Persist guest profile drafts locally.
3. Load cart and order ID history from LocalStorage.
4. Collect required name and phone at checkout; email is optional.
5. Create the order through a server-side operation.
6. Save the returned `orders_id` in the local order history.
7. Render order pages using the `orders_id` route.

The guest UUID is a client-side correlation value only. It is not authentication and must not grant access to private order data.

## 4. Shopping and checkout

- Catalog supports categories, products, variants, and SKU.
- Inventory tracking is disabled; do not implement stock reservation or stock decrement in this baseline.
- Variant price overrides product price; otherwise product price is used.
- Order item name, SKU, unit price, quantity, and subtotal are immutable snapshots.
- Server calculates totals using integer minor currency units.
- Delivery requires an address.
- Delivery fee is manually entered by an authorized operator and must be fixed before customer confirmation.
- Courier provider integration is not included. Courier name, tracking number, and tracking URL may be entered manually.

## 5. Payment

Methods: cash, bank transfer, DuitNow QR.

- Cash does not require proof upload.
- Bank transfer and DuitNow QR may require proof.
- One proof file per submission; maximum 10 MB.
- Allowed formats: JPEG, PNG, WebP, PDF.
- Store proof in a private Supabase Storage bucket.
- Verify MIME type, file signature, size, ownership context, and upload authorization server-side.
- Payment verification is manual.
- Payment and order statuses are separate.

Payment statuses: `pending`, `awaiting_verification`, `paid`, `rejected`, `refunded`.

## 6. Refund

Refund is manual and admin-verified. Automatic gateway refunds are not part of this baseline. Partial refunds are allowed, and total refunded value must not exceed eligible captured/paid value. A refund does not automatically change the order status.

## 7. Fulfillment

Pickup:
`pending → confirmed → processing → completed`

Delivery:
`pending → confirmed → processing → shipped → completed`

Pickup does not use the `shipped` status. Cancellation rules are defined in `App.json`.
