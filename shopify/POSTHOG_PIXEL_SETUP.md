# PostHog checkout tracking

A PostHog custom pixel is already installed and connected in Shopify as pixel **190152844**. It records Shopify `product_viewed`, `product_added_to_cart`, `checkout_started`, and `checkout_completed` events. Purchases stay named `checkout_completed`.

Do **not** add another custom pixel. A second pixel would duplicate checkout events.

The website already sends PostHog visitor and session IDs to Shopify as cart attributes `ph_distinct_id` and `ph_session_id`. The currently installed pixel does not read those attributes, so website visits and Shopify checkout events are not linked yet.

## Shopify pixel needs updating

Yes. Update the existing pixel if you want checkout events tied to the website visit. This repository does not change Shopify settings.

1. Open [Customer events](https://admin.shopify.com/store/ismtus-61/settings/customer_events).
2. Open the existing PostHog custom pixel (`190152844`). Do not click **Add custom pixel**.
3. Replace the pixel code with the contents of `shopify/posthog-custom-pixel.js`.
4. Save. Keep the pixel connected, with analytics permission enabled.

The updated pixel still sends no customer name, email, phone, or address. It reads the anonymous PostHog IDs and the campaign/click-ID values already stored as cart attributes, then uses those values when capturing Shopify events.

Until that existing pixel is updated, Shopify continues to record `checkout_completed` with the current pixel, and website-to-checkout linking stays incomplete.

## What this repo does not do

- It does not install, connect, or replace the Shopify pixel.
- It does not change prices, products, or other Shopify settings.
