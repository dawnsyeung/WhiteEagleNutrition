// PostHog custom pixel already installed in Shopify as pixel 190152844.
// Update that existing pixel. Do not add a second PostHog custom pixel.
// No customer personal data is sent (no email, name, phone, or address).
// Session recording is disabled because the pixel runs in a sandbox.
// Website visits are linked through cart attributes ph_distinct_id and ph_session_id.

!(function (t, e) {
  var o, n, p, r;
  e.__SV ||
    ((window.posthog = e),
    (e._i = []),
    (e.init = function (i, s, a) {
      function g(t, e) {
        var o = e.split(".");
        2 == o.length && ((t = t[o[0]]), (e = o[1])),
          (t[e] = function () {
            t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
          });
      }
      ((p = t.createElement("script")).type = "text/javascript"),
        (p.crossOrigin = "anonymous"),
        (p.async = !0),
        (p.src = s.api_host + "/static/array.js"),
        (r = t.getElementsByTagName("script")[0]),
        r.parentNode.insertBefore(p, r);
      var u = e;
      void 0 !== a ? (u = e[a] = []) : (a = "posthog"),
        u.people = u.people || [],
        Object.defineProperty(u, "toString", {
          configurable: !0,
          enumerable: !0,
          writable: !0,
          value: function () {
            var t = "posthog";
            return "posthog" !== a && (t += "." + a), t;
          },
        }),
        Object.defineProperty(u.people, "toString", {
          configurable: !0,
          enumerable: !0,
          writable: !0,
          value: function () {
            return u.toString() + ".people (stub)";
          },
        }),
        (o =
          "capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagResult reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys getNextSurveyStep onSessionId".split(" ")),
        (n = 0);
      for (; n < o.length; n++) {
        g(u, o[n]);
      }
      e._i.push([i, s, a]);
      e.__SV = 1;
    }));
})(document, window.posthog || []);

posthog.init("phc_mWecd5gQP9g3xt2yI4VbfuDQg9rCcTNhBZnNPmr09x6", {
  api_host: "https://us.i.posthog.com",
  defaults: "2026-08-30",
  disable_session_recording: true,
  autocapture: false,
  capture_pageview: false,
});

function money(m) {
  return m && m.amount != null ? Number(m.amount) : null;
}

function items(list) {
  return (list || []).map(function (item) {
    var v = item.variant || {};
    var p = v.product || {};
    return {
      product_id: p.id || null,
      variant_id: v.id || null,
      title: item.title || p.title || null,
      variant_title: v.title || null,
      sku: v.sku || null,
      quantity: item.quantity || null,
      price: money(v.price),
    };
  });
}

function pageUrl(event) {
  try {
    return event.context.document.location.href;
  } catch (e) {
    return null;
  }
}

function attributeMap(list) {
  var map = {};
  (list || []).forEach(function (entry) {
    if (entry && entry.key && entry.value != null && entry.value !== "") {
      map[entry.key] = String(entry.value);
    }
  });
  return map;
}

function safeTrackingId(value) {
  if (!value) return null;
  var text = String(value).trim();
  if (!text || text.indexOf("@") !== -1 || text.length > 200) return null;
  return text;
}

function cartAttributes() {
  try {
    return (init && init.data && init.data.cart && init.data.cart.attributes) || [];
  } catch (e) {
    return [];
  }
}

function websiteVisitIds(event) {
  var checkout = event && event.data && event.data.checkout;
  var maps = [attributeMap(checkout && checkout.attributes), attributeMap(cartAttributes())];
  var distinctId = null;
  var sessionId = null;
  maps.forEach(function (map) {
    distinctId = distinctId || safeTrackingId(map.ph_distinct_id);
    sessionId = sessionId || safeTrackingId(map.ph_session_id);
  });
  return { distinctId: distinctId, sessionId: sessionId };
}

var linkedDistinctId = null;

function linkWebsiteVisit(event) {
  var ids = websiteVisitIds(event);
  if (ids.distinctId && ids.distinctId !== linkedDistinctId) {
    posthog.identify(ids.distinctId);
    linkedDistinctId = ids.distinctId;
  }
  if (ids.sessionId && typeof posthog.register === "function") {
    posthog.register({ $session_id: ids.sessionId });
  }
  return ids;
}

function campaignProps(event) {
  var checkout = event && event.data && event.data.checkout;
  var maps = [attributeMap(checkout && checkout.attributes), attributeMap(cartAttributes())];
  var keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid"];
  var props = {};
  keys.forEach(function (key) {
    maps.forEach(function (map) {
      var value = map[key] ? String(map[key]).trim() : "";
      if (!props[key] && value && value.indexOf("@") === -1 && value.length <= 200) {
        props[key] = value;
      }
    });
  });
  return props;
}

function visitProps(event) {
  var ids = linkWebsiteVisit(event);
  var props = campaignProps(event);
  if (ids.sessionId) props.$session_id = ids.sessionId;
  if (ids.distinctId) props.website_distinct_id = ids.distinctId;
  return props;
}

analytics.subscribe("product_viewed", function (event) {
  var v = event.data.productVariant || {};
  posthog.capture(
    "product_viewed",
    Object.assign(
      {
        product_id: v.product ? v.product.id : null,
        variant_id: v.id || null,
        title: v.product ? v.product.title : null,
        variant_title: v.title || null,
        sku: v.sku || null,
        price: money(v.price),
        currency: v.price ? v.price.currencyCode : null,
        value: money(v.price),
        $current_url: pageUrl(event),
        source: "shopify_pixel",
      },
      visitProps(event)
    )
  );
});

analytics.subscribe("product_added_to_cart", function (event) {
  var line = event.data.cartLine || {};
  var v = line.merchandise || {};
  posthog.capture(
    "product_added_to_cart",
    Object.assign(
      {
        product_id: v.product ? v.product.id : null,
        variant_id: v.id || null,
        title: v.product ? v.product.title : null,
        variant_title: v.title || null,
        sku: v.sku || null,
        quantity: line.quantity || null,
        price: money(v.price),
        value: money(line.cost && line.cost.totalAmount),
        currency: line.cost && line.cost.totalAmount ? line.cost.totalAmount.currencyCode : v.price ? v.price.currencyCode : null,
        $current_url: pageUrl(event),
        source: "shopify_pixel",
      },
      visitProps(event)
    )
  );
});

function checkoutProps(event) {
  var c = event.data.checkout || {};
  return Object.assign(
    {
      checkout_token: c.token || null,
      value: money(c.totalPrice),
      subtotal: money(c.subtotalPrice),
      tax: money(c.totalTax),
      currency: c.currencyCode || (c.totalPrice ? c.totalPrice.currencyCode : null),
      item_count: (c.lineItems || []).reduce(function (n, i) {
        return n + (i.quantity || 0);
      }, 0),
      products: items(c.lineItems),
      $current_url: pageUrl(event),
      source: "shopify_pixel",
    },
    visitProps(event)
  );
}

analytics.subscribe("checkout_started", function (event) {
  posthog.capture("checkout_started", checkoutProps(event));
});

analytics.subscribe("checkout_completed", function (event) {
  var props = checkoutProps(event);
  var order = event.data.checkout && event.data.checkout.order;
  props.order_id = order ? order.id : null;
  posthog.capture("checkout_completed", props);
});
