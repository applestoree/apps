# Implementation Status — v0.4.0

## Implemented in this branch

- React + Vite + TypeScript application shell.
- Responsive home and shop screens.
- Supabase client configuration through environment variables.
- Public product catalog read path (expects the documented product fields and published status).
- LocalStorage guest identity, cart, and order ID list.
- Cart quantity management and subtotal display.
- Guest checkout contact form stored locally.
- Order history and `orders_id` route placeholders.
- No fake checkout submission or fake payment success.

## Not implemented yet

- Supabase database migrations and confirmed deployed schema.
- Secure checkout/order creation Edge Function or RPC.
- Payment submission and private proof upload.
- Admin operations, delivery fee approval, payment verification, and refunds.
- Private order detail authorization. The current order screen intentionally shows no private order data.
- Product detail data binding, automated tests, CI, and deployment.

## Configuration

Copy `.env.example` to `.env.local` and supply the Supabase project URL and publishable/anon key. Never use service-role or secret keys in Vite environment variables.

The catalog query currently expects `products(id,name,slug,description,price_minor,images,status)`. Confirm or migrate the actual database schema before enabling the live catalog.
