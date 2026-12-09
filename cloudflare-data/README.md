# Phase 3: Cloudflare data edge (opt-in)
The Vercel production site currently proxies the private R2 bucket. This optional Worker can serve the same public sport JSON on the existing hostname without a Vercel request. Its R2 binding does not expose credentials or require making the bucket public. It verifies every live object before caching it, and forwards failures/oversized objects to Vercel, which retains its seed/bundled fallback. The cache TTL is 60 seconds; verification and bundled-fallback query parameters bypass the cache. Other routes remain on Vercel.

## Activation (Cloudflare administrator)
1. Verify the zone and the existing DNS/TLS configuration for www.alphawagerz.com and alphawagerz.com. Do not change DNS blindly. A Worker route needs a proxied Cloudflare DNS record. If this is incompatible with Vercel's domain/TLS configuration, do not enable the route.
2. From the repository's cloudflare-data directory, use Wrangler with authorized Cloudflare account access to deploy using wrangler.jsonc. The checked-in configuration intentionally creates no production routes and disables workers.dev/preview URLs.
3. Attach only www.alphawagerz.com/data/* (and alphawagerz.com/data/* only if it actually serves the same website) as a Workers Route in the Cloudflare dashboard. Retain the existing origin. Do not use a Worker Custom Domain on the main website.
4. Run the model's R2 Sport Verification workflow. Verify HTTP 200, X-Alpha-Data-Source: r2-edge for representative requests, response hashes, edge cache behavior, fallback for an oversized or intentionally unavailable test object, and no changes to non-data routes. If any checks fail, remove the Worker route; Vercel's existing transport remains unchanged.
5. Compare Vercel requests and transfer plus Cloudflare Worker requests and R2 operations over matched traffic windows. Worker caching is data-center-local and savings must be measured.

No production route is enabled by this commit. This is public-trial data only; reconsider the route/cache policy before implementing authenticated or paid content. Never add private user data to the served sport prefixes.
