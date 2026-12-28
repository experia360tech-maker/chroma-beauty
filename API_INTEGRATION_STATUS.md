# API integration status

Compared with the route table in the supplied `API.md` and screen guidance in `FRONTEND.md` on 28 December 2026.

## Reachability

The frontend environment is configured for `https://chroma-beauty-api.onrender.com`. A direct request to `/api/v1/health` could not be sent from this environment because DNS resolution failed (`Could not resolve host`). The web reader also could not load either the service root or health URL. This prevents live response and CORS verification; it does not establish whether the service is down for other networks.

For the configured GitHub Pages deployment, the browser origin to allow is `https://prernaingale501-bit.github.io` (origins do not include `/chroma-beauty/`). For local Vite, also allow `http://localhost:2323` if testing locally. CORS must allow the `Authorization` request header and the API routes.

## Endpoint coverage

| Route group | Integrated calls | Coverage |
| --- | --- | --- |
| Auth | login, register, vendor/register, logout, forgot-password, reset-password | Partial. `GET /auth/me`, email resend and signed email verification are not called. Token exists in memory and does not survive refresh. |
| Public catalog | products (all pages), product detail, categories, latest-arrivals, product recommendations | Integrated. `GET /products/{slug}/reviews` and personalized `GET /recommendations` are not called. |
| Cart and wishlist | cart read, cart merge, item add/update/delete, wishlist IDs/add/delete | Partial. Wishlist full-list and move-to-cart routes are not called. |
| Addresses and checkout | address list/create/update/delete/default, checkout quote, order create | Partial. Address detail route is not called. |
| Customer orders | orders list, cancel, invoice | Partial. Order detail route is not called. |
| Customer reviews and returns | reviews mine/eligible/create; returns list/create; recently-viewed list/add/remove/clear | Partial. Review edit/delete are not available in the UI. |
| Vendor | dashboard, products list/detail/create/update/delete, image upload, orders list/status, reviews list/reply | Partial. Order counts/detail and image delete/primary-image routes are not wired. |
| Admin | dashboard; vendors list/detail/approve/reject; products list/approve/reject; customers list/status; orders list/invoice/payment/vendor-part status; returns list/update; reviews list/status/delete; coupons list/create/delete; categories list/create/visibility; reports; latest-arrival settings | Partial. Documented resource detail/edit/delete actions are missing for vendors, products, customers, orders, categories and coupons. Coupon edit is missing. |
| Health | `/health` | Not verified because DNS resolution failed. |

## Browser error interpretation

The API client now includes the exact request URL in network errors. Browsers intentionally report DNS, TLS, network and CORS failures through a similar `Failed to fetch` result. If the page reports a fetch failure, check DevTools → Network for the request to `/api/v1/products`, then check the API origin and `Access-Control-Allow-Origin`/`Access-Control-Allow-Headers: Authorization` response on the backend.

## Build

`npm run build` passes. The old Playwright preview check is not applicable because fixtures are disabled; it also cannot launch here because `playwright-core` is not installed.
