Direct Shopify links keep inbound campaign UTMs and Google Ads click IDs when those values are present, and otherwise receive site-source referral UTMs. Variant IDs, quantities, and existing campaign values stay intact. Product pages load the existing PostHog project and record `product_viewed`. Outbound Shopify clicks still record `shopify_click`. Checkout starts and purchases are recorded only after the Shopify custom pixel in `shopify/posthog-custom-pixel.js` is connected; see `shopify/POSTHOG_PIXEL_SETUP.md`.

Google Ads conversion tracking uses tag `AW-17813054995` on every public page, including generated product detail pages. Each tag config enables cross-domain linking for `whiteeaglenutrition.com`, `www.whiteeaglenutrition.com`, and `whiteeaglenutrition.myshopify.com` so Google click attribution can continue into Shopify checkout.

When a visitor arrives with Google Ads click IDs (`gclid`, `gbraid`, or `wbraid`), outbound Shopify links copy those IDs if the destination does not already have them. The same IDs are kept in `sessionStorage` for the current tab so later product-page clicks still carry the original ad click. Existing Shopify UTM referral values stay in place, and unrelated inbound query values such as email addresses are not copied.

The single `shopify_click` listener honors GPC, DNT and PostHog opt-out. In those privacy modes the script does not rewrite Shopify URLs, persist click IDs, or record the outbound click. No cookies or customer IDs are copied. This does not alter existing SDK collection settings or embedded Shopify iframe behavior.

Verify: `node --test tests/shopify-attribution.test.cjs tests/google-ads-tag.test.cjs`. A passing test does not establish received purchases, Google Ads conversion import, or PostHog ingestion.
