const DRIED_BSFL_PRODUCT_ID = 'gid://shopify/Product/8975496478860';
const SAMPLE_PRODUCT_ID = 'gid://shopify/Product/9462552461452';
const FRASS_PRODUCT_ID = 'gid://shopify/Product/9398922805388';
const FREE_PARCEL_VARIANT_IDS = new Set([
  '46258125406348',
  '46258125439116',
  '46258125471884',
  '46258125504652',
  '49929034498188',
  '50004793098380',
  '50446087487628',
  '51355626799244',
]);
const TOTE_VARIANT_IDS = new Set(['49700309139596']);
const DRIED_BAG_SORT = ['10 LB', '25 LB', '5 LB', '2 LB', '750'];
const SUBSCRIBE_SELLING_PLAN_ID = '3870621836';
const SUBSCRIBE_PRODUCT_IDS = new Set([DRIED_BSFL_PRODUCT_ID, FRASS_PRODUCT_ID]);

const POSTHOG_SNIPPET = `    <script>
      !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="Mi Ri init Vi Gi Rr Wi Ji Bi capture calculateEventProperties tn register register_once register_for_session unregister unregister_for_session an getFeatureFlag getFeatureFlagPayload getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSurveysLoaded onSessionId getSurveys getActiveMatchingSurveys renderSurvey displaySurvey cancelPendingSurvey canRenderSurvey canRenderSurveyAsync un identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset setIdentity clearIdentity get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException addExceptionStep captureLog startExceptionAutocapture stopExceptionAutocapture loadToolbar get_property getSessionProperty nn Xi createPersonProfile setInternalOrTestUser sn Hi cn opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing get_explicit_consent_status is_capturing clear_opt_in_out_capturing Ki debug Lr rn getPageViewId captureTraceFeedback captureTraceMetric Di".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
      posthog.init('phc_mWecd5gQP9g3xt2yI4VbfuDQg9rCcTNhBZnNPmr09x6', {
        api_host: 'https://us.i.posthog.com',
        defaults: '2026-01-30',
        person_profiles: 'identified_only'
      });
    </script>`;

// Match the rest of the marketing site: browser PageView plus the shared event ID
// used by /api/meta-capi. Do not send ViewContent, AddToCart, InitiateCheckout, or
// Purchase here; Shopify's Facebook & Instagram channel already records those on
// the Shopify storefront and checkout.
const META_PIXEL_SNIPPET = `    <!-- Meta Pixel Code -->
    <script>
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '1022347530218534');
      window.__wenMetaEventIds = window.__wenMetaEventIds || {};
      window.__wenMetaEventIds.PageView =
        window.__wenMetaEventIds.PageView || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
      fbq('track', 'PageView', {}, { eventID: window.__wenMetaEventIds.PageView });
    </script>
    <noscript><img height="1" width="1" style="display:none"
      src="https://www.facebook.com/tr?id=1022347530218534&ev=PageView&noscript=1"
    /></noscript>
    <!-- End Meta Pixel Code -->`;

const NELLIES_GARDEN_LOGO_HTML = `            <a class="nellies-logo-panel" href="https://nelliesgarden.com" target="_blank" rel="noopener">
              <picture>
                <source type="image/webp" srcset="/assets/images/nellies-garden-logo-600.webp 600w, /assets/images/nellies-garden-logo-1200.webp 1200w" sizes="(max-width: 720px) 86vw, 420px" />
                <img src="/assets/images/nellies-garden-logo-600.png" srcset="/assets/images/nellies-garden-logo-600.png 600w, /assets/images/nellies-garden-logo-1200.png 1200w" sizes="(max-width: 720px) 86vw, 420px" alt="Nellie's Garden logo" width="600" height="147" />
              </picture>
            </a>`;

const sanitizeMetaDescription = (value, maxLength = 158) => {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  if (text.length <= maxLength) return text;
  const budget = Math.max(1, maxLength - 3);
  const sliced = text.slice(0, budget);
  const lastSpace = sliced.lastIndexOf(' ');
  const clipped = (lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:!?-]+$/, '').trim();
  return `${clipped}...`;
};

const numericId = (gid) => String(gid || '').split('/').pop();

const formatMoney = (amount) => `$${Number(amount).toFixed(2)}`;

const variantLabel = (product, variant) =>
  variant.title === 'Default Title' ? product.title : variant.title;

const poundsFromTitle = (title) => {
  const match = String(title || '').match(/(\d+(?:\.\d+)?)\s*LB/i);
  return match ? Number(match[1]) : null;
};

const pricePerPound = (variant) => {
  const pounds = poundsFromTitle(variant.title);
  if (!pounds) return null;
  return Number(variant.price.amount) / pounds;
};

const shippingNoteForVariant = (variant) => {
  const id = numericId(variant.id);
  if (TOTE_VARIANT_IDS.has(id) || /tote/i.test(variant.title || '')) {
    return 'Bulk tote delivery is quoted separately. Contact us before ordering, and check any rates shown at checkout.';
  }
  if (FREE_PARCEL_VARIANT_IDS.has(id)) {
    return 'Free standard shipping in the contiguous U.S. Other U.S. destinations: $6.95 standard shipping on orders under $75, free at $75+. Delivery times are shown at checkout.';
  }
  return 'Shipping charges and delivery times are shown in Shopify checkout. See the shipping page for current rates.';
};

const sortVariantsForSale = (product, variants) => {
  const list = [...(variants || [])];
  if (product.id !== DRIED_BSFL_PRODUCT_ID) return list;
  return list.sort((a, b) => {
    const rank = (variant) => {
      const title = String(variant.title || '').toUpperCase();
      const index = DRIED_BAG_SORT.findIndex((token) => title.includes(token));
      return index === -1 ? DRIED_BAG_SORT.length : index;
    };
    return rank(a) - rank(b);
  });
};

const featuredDriedBags = (variants) =>
  sortVariantsForSale({ id: DRIED_BSFL_PRODUCT_ID }, variants).filter((variant) =>
    /^(10|25|5|2) LB/i.test(variant.title || '')
  );

const buyButtonLabel = (product, variant) => {
  if (product.id === SAMPLE_PRODUCT_ID || product.handle === 'free-bsfl-sample') {
    return `Buy the $5 sample`;
  }
  const label = variantLabel(product, variant);
  return `Buy ${label}`;
};

const productOffersSubscription = (product) => SUBSCRIBE_PRODUCT_IDS.has(product?.id);

const subscribePriceAmount = (amount) => {
  const cents = Math.round(Number(amount) * 100);
  return Math.round(cents * 0.9) / 100;
};

const checkoutUrlForVariant = (variant, { subscribe = false } = {}) => {
  const id = numericId(variant.id);
  if (!subscribe) return `https://whiteeaglenutrition.myshopify.com/cart/${id}:1`;
  // Cart permalinks ignore selling_plan; /cart/add attaches the monthly 10% plan.
  const returnTo = encodeURIComponent('/checkout?skip_shop_pay=true');
  return `https://whiteeaglenutrition.myshopify.com/cart/add?id=${id}&quantity=1&selling_plan=${SUBSCRIBE_SELLING_PLAN_ID}&return_to=${returnTo}`;
};

const defaultPurchaseType = (product) =>
  product?.id === DRIED_BSFL_PRODUCT_ID ? 'subscribe' : 'one_time';

export {
  DRIED_BSFL_PRODUCT_ID,
  SAMPLE_PRODUCT_ID,
  FRASS_PRODUCT_ID,
  POSTHOG_SNIPPET,
  META_PIXEL_SNIPPET,
  NELLIES_GARDEN_LOGO_HTML,
  sanitizeMetaDescription,
  numericId,
  formatMoney,
  variantLabel,
  poundsFromTitle,
  pricePerPound,
  shippingNoteForVariant,
  sortVariantsForSale,
  featuredDriedBags,
  buyButtonLabel,
  SUBSCRIBE_SELLING_PLAN_ID,
  productOffersSubscription,
  subscribePriceAmount,
  checkoutUrlForVariant,
  defaultPurchaseType,
};
