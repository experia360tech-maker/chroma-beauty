# Frontend performance and validation update

Date: 30 December 2026

## Scope and safeguards

- Updated frontend code and the Vercel static asset header configuration only.
- No API route names, authentication contracts, backend files, or database files changed.
- No mock catalogue data added.
- No deployment or push performed.
- Existing page designs and workflows were retained; the customer catalogue now exposes additional API pages through a Load more control.

## Changes implemented

- Lazy-loaded product details, checkout, and customer, vendor, and admin workspace chunks.
- Changed initial public catalogue retrieval from all API pages at 50 records per request to the first 24 records. Added sequential Load more requests using the existing `per_page` and `page` query parameters. Filter calculations use `useMemo` over the records currently loaded.
- Changed admin and vendor product, order, and review lists to request 24 records at a time and show API pagination controls when metadata is returned. Admin search and status filters remain server-requested.
- Added endpoint-specific client cache lifetimes: public catalogue and latest arrivals 5 minutes, product details 3 minutes, categories and brands 30 minutes, reviews 2 minutes, and admin/vendor dashboard summaries 45 seconds. Cache times can be set with `VITE_CACHE_CATALOG_TTL_MS`, `VITE_CACHE_PRODUCT_TTL_MS`, `VITE_CACHE_TAXONOMY_TTL_MS`, `VITE_CACHE_DASHBOARD_TTL_MS`, and `VITE_CACHE_REVIEWS_TTL_MS`.
- Kept cart, wishlist, order, checkout, and inventory reads out of the response cache. Existing request deduplication remains in place. Successful mutations clear caches; authentication changes clear in-memory responses. Public session storage is bounded to 24 entries and private responses are memory-only.
- Stopped writing API-backed cart and wishlist state to local storage. Clear in-memory cart and wishlist state when an authenticated account changes or signs out.
- Added lazy product image decoding, high priority for the product detail image and homepage hero, and reduced CromaFS campaign image quality from 85 to 80. The image URL retains Unsplash `auto=format` for supported modern formats.
- Added browser cache headers for content-hashed Vercel assets and revalidation for `index.html`; added hero image preconnect/preload and font display swap.
- Added red required indicators to labels containing required controls, inline required/API field errors, `aria-invalid` and `aria-describedby` associations, whitespace-only required field prevention, and vendor password confirmation matching.

## Bundle measurements

Vite production build output before the changes was compared with the final production build output:

| Asset | Before | After | Change |
| --- | ---: | ---: | ---: |
| Main JavaScript, raw | 356.98 KB | 268.88 KB | −24.7% |
| Main JavaScript, gzip | 105.72 KB | 87.23 KB | −17.5% |
| Main CSS, raw | 111.23 KB | 113.82 KB | +2.3% |
| Main CSS, gzip | 21.98 KB | 22.44 KB | +2.1% |

The initial build now emits separate chunks for ProductDetails (16.55 KB), AdminWorkspace (28.74 KB), VendorWorkspace (19.86 KB), CustomerWorkspace (25.66 KB), and CheckoutPanel (6.09 KB). These chunks are fetched when their routes or panels are used.

## Request and cache behavior

- Code-path comparison: a 10,000-record product catalogue previously triggered up to 200 50-record requests during initial load. The new initial load makes one 24-record products request, alongside the existing categories and latest-arrivals requests. Further product requests happen only when the shopper loads more.
- Admin and vendor tables now request 24 records per page rather than accumulating every page in the browser.
- These request counts are derived from source behavior, not a live Network panel measurement; the marketplace API could not be reached from this environment.
- Cache keys retain the complete request URL, including pagination and query parameters. Public responses alone may be persisted in session storage. Authenticated dashboard summaries are memory-only and scoped to the current API session version.
- Cache invalidation remains conservative: a successful non-GET request clears cached responses, so create/update/delete actions cannot leave stale product or dashboard data in this tab.

## Forms audited

- Customer/admin/vendor sign-in, registration, password recovery, and reset forms (`AuthPanel`, `PasswordResetPanel`, `VendorApplicationForm`).
- Customer profile, address, and password forms in `CustomerWorkspace`.
- Delivery address and checkout review forms in `CheckoutPanel`.
- Vendor product creation/editing in `VendorWorkspace`.
- Admin latest-arrivals settings form in `AdminWorkspace`.
- Other admin/customer actions use existing API-backed controls and prompts rather than HTML forms.

Required indicators and field errors are added without changing which fields are required. Native form constraints remain active. Backend field errors are associated with controls by their `name` when the API provides field names.

## Verification

- `npm run build`: passed. Final main JS chunk 268.88 KB raw / 87.23 KB gzip; no Vite chunk-size warning.
- `git diff --check`: passed.
- `npm run`: confirms this project defines only `dev`, `build`, and `preview`; it has no lint, type-check, unit, integration, or end-to-end scripts.
- Browser testing could not run: the CUA browser access host reported unavailable. The local Vite process could not be reached by the follow-up local HTTP check. Lighthouse, responsive browser inspection, interaction testing, and live API request counts are therefore unverified.

## Remaining limitations

- Catalogue filtering and the vendor product/order search operate on records currently loaded in the browser. The supplied project does not include the referenced API.md, and this environment could not reach the live service, so no undocumented server-side search parameters were added. Shoppers can use Load more to bring further catalogue pages into the searchable set.
- The backend/API was unavailable for testing. Checkout, stock revalidation, authentication, account isolation against real sessions, server-side pagination metadata, mutation refresh behavior, and API validation error shapes remain to be verified against a reachable test environment.
- No Lighthouse, Core Web Vitals, image transfer-size, or before/after network trace measurements are claimed.
- Product/category images supplied by the marketplace are lazy-loaded but cannot be converted to AVIF/WebP by this frontend unless their existing URLs or image service support it.
