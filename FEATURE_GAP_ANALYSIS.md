# Marketplace integration comparison

Updated 28 December 2026. This compares repository behavior, the API contracts in the provided `API.md` and `FRONTEND.md`, and reference-site verification.

## Reference-site verification

Trendora could not be inspected: the web reader did not load it and browser access was unavailable. Public pages and protected admin/vendor workflows are marked **unverified**. No Trendora functionality was inferred.

## Feature matrix

| Area | Before this API integration | Documented API support now used | Remaining gaps |
| --- | --- | --- | --- |
| Catalog and categories | Supabase reads with a local demo catalog fallback | Product/category lists, detail by slug, latest arrivals, related products, search and pagination | The live API could not be reached here to verify its returned fields or CORS. |
| Customer auth and account | Supabase auth and preview account fixtures | Login, registration, forgot/reset password, profile and password changes | Token is intentionally held in memory; refresh asks for a new sign-in. Email verification completion UI is not built. |
| Cart, wishlist and checkout | Local Redux plus Supabase persistence; COD only | Guest cart merge, cart sync, wishlist IDs/actions, server checkout quote, COD order creation | Online payment is absent from the documented API. |
| Customer orders | Supabase workspace | Orders, cancellation, vendor-part tracking, invoice HTML, returns, reviews, recently viewed | Customer notification endpoint is absent. Review edit/delete UI and exchange workflow are not built. |
| Vendor onboarding | Supabase application and document uploads | Vendor registration API and approved-vendor login | API docs do not define bank account, business document, logo/banner, application status, or vendor profile endpoints. The frontend does not claim those fields were saved. |
| Vendor portal | Supabase products, stock, fulfillment and payouts | Dashboard ranges, paginated products/orders/reviews, product CRUD, image upload, fulfillment status and review replies | No payout, settlement, bank-management, support-ticket or bulk-upload endpoint is documented. |
| Admin operations | Supabase vendor/product moderation, payout review | Dashboard, vendor/product approval/rejection, customers/status, orders/payment/fulfillment/invoices, returns/refunds, reviews, coupons, categories and reports | No admin product create/edit route, payout/commission/settlement, CMS, shipping-partner, roles/permissions or audit-log APIs are documented. Coupon edit UI is not implemented. |
| Admin settings | Local preview settings only | Latest-arrival badge duration | Other store, payment, tax, shipping, notification and email-template settings have no documented endpoints. |
| Roles and isolation | Supabase customer/vendor/admin RLS | Bearer token with API role checks; API `super_admin` maps to the app's admin route | No separate super-admin management or granular permission editor is documented. |

## Integration changes

- Added an API client with bearer auth, error/status/field handling, JSON and file responses, and pagination.
- Added `.env.local` with the supplied API origin and updated `.env.example` and README configuration.
- Disabled local preview fixtures and removed the demo catalog fallback from the storefront.
- Connected catalog, latest arrivals, product details/recommendations, auth, cart merge/sync, wishlist, customer workspace, COD checkout, vendor portal, and documented admin modules to the API.

## Role mapping

| API role | App route | API enforcement |
| --- | --- | --- |
| `customer` | `/account` | Customer-only endpoints require customer bearer token. |
| `vendor` | `/vendor` | Vendor must be approved; endpoints scope data to authenticated vendor. |
| `super_admin` | `/admin` | Admin endpoints require super-admin bearer token. |

## Verification and configuration status

- `npm run build` passes; `git diff --check` passes.
- Live API health could not be checked because this environment could not resolve `chroma-beauty-api.onrender.com`. CORS and endpoint response shapes remain unverified here.
- The repository's old browser test depends on uninstalled `playwright-core` and tests the now-disabled preview workflow; it is not a valid production API acceptance test.
- Online payments, payout transfers, and shipping carrier connections must not be reported as working. The supplied API docs do not expose their required integrations.
- Verify the frontend origin is allowed by backend CORS, including the `Authorization` header, then run customer/vendor/super-admin workflows against a reachable staging API.
