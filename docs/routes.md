# Route and Screen Contract — v0.4.0

## Routes

| Route | Screen | Access contract |
|---|---|---|
| `/` | Home | Public |
| `/shop` | Shop | Public |
| `/product/:slug` | Product Detail | Public |
| `/cart` | Cart | LocalStorage guest state |
| `/checkout` | Checkout | LocalStorage guest state |
| `/checkout/payment` | Payment Instructions | Checkout context |
| `/checkout/payment/submit` | Payment Submission | Checkout context |
| `/orders` | Order History | LocalStorage order ID list |
| `/orders/:orders_id` | Order Tracking | Order ID lookup |
| `/orders/:orders_id/payment` | Payment Status | Order ID lookup |
| `/orders/:orders_id/confirmation` | Order Confirmation | Order ID lookup |

## Route behavior

- `orders_id` is the route identifier. No separate guest token is embedded in the URL.
- Order history is populated from `trx_orders` in LocalStorage.
- A missing local order ID can still be entered or opened as a route, but the server must apply the public order lookup policy.
- Invalid or unknown IDs return a generic not-found response.
- Do not place customer name, phone, email, address, payment reference, or proof URL in query strings.

## Privacy and authorization

An order ID is not proof of ownership. The baseline ID-only route must not expose sensitive personal or payment data through a public lookup. Public status responses should be minimal and privacy-safe (for example, non-identifying status and fulfillment progress only). Detailed order data and private payment proof require a separate server-verifiable authorization mechanism before they can be exposed. Do not silently treat the LocalStorage guest UUID as a credential.

## Navigation

- Public navigation: Home, Shop.
- Guest actions: Cart, Checkout, Order History.
- Order detail routes are addressable by `orders_id`.
- Mobile-first layout, natural header, scrollable content, and adaptive bottom navigation.
- Use a single active overlay at a time.
