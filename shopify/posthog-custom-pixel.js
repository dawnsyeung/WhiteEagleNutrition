// Shopify custom pixel: send checkout and purchase events to PostHog.
// Paste this entire file into Shopify Admin → Settings → Customer events → Add custom pixel.
// Do not send email, phone, name, or address fields.

const POSTHOG_KEY = 'phc_mWecd5gQP9g3xt2yI4VbfuDQg9rCcTNhBZnNPmr09x6';
const POSTHOG_HOST = 'https://us.i.posthog.com';
const seen = {};

function moneyAmount(value) {
  if (value == null) return null;
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value !== '') return Number(value);
  if (typeof value.amount === 'number') return value.amount;
  if (typeof value.amount === 'string' && value.amount !== '') return Number(value.amount);
  return null;
}

function checkoutAttributes(checkout) {
  const raw = checkout && checkout.attributes;
  const map = {};
  if (Array.isArray(raw)) {
    raw.forEach((entry) => {
      if (entry && entry.key) map[entry.key] = entry.value;
    });
  } else if (raw && typeof raw === 'object') {
    Object.keys(raw).forEach((key) => {
      map[key] = raw[key];
    });
  }
  return map;
}

function searchParam(url, key) {
  try {
    return new URL(url).searchParams.get(key);
  } catch (_) {
    return null;
  }
}

function distinctId(event, checkout) {
  const attrs = checkoutAttributes(checkout);
  const href = event && event.context && event.context.document && event.context.document.location
    ? event.context.document.location.href
    : '';
  return (
    attrs.ph_distinct_id ||
    searchParam(href, 'ph_distinct_id') ||
    (event && event.clientId) ||
    'shopify-anonymous'
  );
}

function sessionId(event, checkout) {
  const attrs = checkoutAttributes(checkout);
  const href = event && event.context && event.context.document && event.context.document.location
    ? event.context.document.location.href
    : '';
  return attrs.ph_session_id || searchParam(href, 'ph_session_id') || undefined;
}

function lineItems(checkout) {
  return ((checkout && checkout.lineItems) || []).map((item) => ({
    product_id: item.variant && item.variant.product && item.variant.product.id,
    variant_id: item.variant && item.variant.id,
    title: item.title,
    variant_title: item.variant && item.variant.title,
    quantity: item.quantity,
    price: moneyAmount(item.variant && item.variant.price),
  }));
}

function campaignProps(event, checkout) {
  const href = event && event.context && event.context.document && event.context.document.location
    ? event.context.document.location.href
    : '';
  const attrs = checkoutAttributes(checkout);
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid'];
  const props = {};
  keys.forEach((key) => {
    const value = attrs[key] || searchParam(href, key);
    if (value) props[key] = value;
  });
  return props;
}

function capture(eventName, event, checkout, extra) {
  const token = (checkout && (checkout.token || checkout.order && checkout.order.id)) || event.id;
  const insertId = eventName + ':' + token;
  if (seen[insertId]) return;
  seen[insertId] = true;

  const total = moneyAmount(checkout && checkout.totalPrice);
  const currency =
    (checkout && checkout.currencyCode) ||
    (checkout && checkout.totalPrice && checkout.totalPrice.currencyCode) ||
    'USD';
  const payload = {
    api_key: POSTHOG_KEY,
    event: eventName,
    distinct_id: distinctId(event, checkout),
    timestamp: event.timestamp,
    properties: Object.assign(
      {
        $insert_id: insertId,
        $current_url: event.context && event.context.document && event.context.document.location
          ? event.context.document.location.href
          : undefined,
        source: 'shopify_custom_pixel',
        checkout_token: checkout && checkout.token,
        order_id: checkout && checkout.order && checkout.order.id,
        value: total,
        revenue: total,
        currency: currency,
        item_count: ((checkout && checkout.lineItems) || []).reduce((sum, item) => sum + (item.quantity || 0), 0),
        items: lineItems(checkout),
        $session_id: sessionId(event, checkout),
      },
      campaignProps(event, checkout),
      extra || {}
    ),
  };

  fetch(POSTHOG_HOST + '/i/v0/e/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  });
}

analytics.subscribe('checkout_started', (event) => {
  capture('checkout_started', event, event.data && event.data.checkout);
});

analytics.subscribe('checkout_completed', (event) => {
  capture('purchase', event, event.data && event.data.checkout, {
    conversion_stage: 'purchase',
  });
});
