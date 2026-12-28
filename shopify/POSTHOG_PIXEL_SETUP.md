# PostHog checkout and purchase tracking

Product views and Shopify buy-button clicks are tracked on whiteeaglenutrition.com after this change is deployed. Checkout starts and purchases happen on Shopify (`whiteeaglenutrition.myshopify.com` / checkout), so they need a Shopify custom pixel.

The pixel code is in `shopify/posthog-custom-pixel.js`. It sends:

- `checkout_started` with cart value
- `purchase` with the actual order total

It does **not** send customer name, email, phone, or address. Duplicate checkout or purchase events for the same checkout token are ignored in the pixel.

## Remaining Shopify admin steps

1. Open [Customer events](https://admin.shopify.com/store/ismtus-61/settings/customer_events).
2. Click **Add custom pixel**.
3. Name it `PostHog checkout`.
4. Paste the contents of `shopify/posthog-custom-pixel.js`.
5. Keep analytics permission enabled. This pixel is for analytics, not ads.
6. Save and connect the pixel.
7. Place a test checkout and confirm `checkout_started` and `purchase` arrive in PostHog project 265151.

Until those steps are done, PostHog will not receive checkout or purchase events.

## Abandoned checkout follow-up

Shopify already sends abandoned checkout recovery emails for this store. In the current Admin snapshot, 46 abandoned checkouts had a recovery email sent, and 6 open unrecovered checkouts had no recovery email sent. Review those remaining checkouts in [Abandoned checkouts](https://admin.shopify.com/store/ismtus-61/orders/checkouts) and confirm the automated recovery email is enabled in checkout settings.

Do not add customer emails or other personal data to PostHog as part of that follow-up.
