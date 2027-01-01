# Cross-Structure Audit — AppleStore Apps v0.4.0

Status: **Specification-level pass; runtime verification pending.**

| ID | Area | Result | Evidence |
|---|---|---|---|
| AUD-01 | Product and category | Pass | App.json data entities |
| AUD-02 | Product variant and SKU | Pass | Product and variant entities |
| AUD-03 | Variant pricing and order snapshot | Pass | Pricing contract |
| AUD-04 | Cart persistence | Pass | LocalStorage contract |
| AUD-05 | Guest checkout fields | Pass | Guest profile and checkout |
| AUD-06 | Manual payment | Pass | Payment methods and statuses |
| AUD-07 | Payment proof | Pass | Private storage and constraints |
| AUD-08 | Pickup workflow | Pass | Pickup lifecycle |
| AUD-09 | Delivery address | Pass | Delivery contract |
| AUD-10 | Delivery tariff | Pass | Manual operator-entered fee |
| AUD-11 | Order/payment status separation | Pass | Separate status fields |
| AUD-12 | Cancellation | Pass | Cancellation rules |
| AUD-13 | Guest order access | Pass with limitation | ID-only privacy-limited lookup; no private details |
| AUD-14 | Screen/workflow mapping | Pass | Route contract |
| AUD-15 | Courier | Pass | Manual, provider-independent |
| AUD-16 | Refund | Pass | Manual refund contract |
| AUD-17 | Currency | Pass | MYR integer sen |
| AUD-18 | Design system | Pass | Design System v1.0 baseline |
| AUD-19 | Route contract | Pass | Route map |

## Verification limits

- JSON parsing and schema validation must be run in CI or a local implementation environment.
- No frontend runtime exists in this repository baseline.
- No Supabase migrations or Edge Functions have been implemented.
- No RLS policies have been applied to a live project.
- Order ID-only lookup is not authentication. The contract intentionally restricts public responses to privacy-safe fields.
