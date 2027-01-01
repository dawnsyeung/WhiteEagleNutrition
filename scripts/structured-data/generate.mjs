import fs from 'node:fs/promises';
import https from 'node:https';
import path from 'node:path';
import {
  availabilityUrl,
  buildBreadcrumbList,
  buildCollectionPageSchema,
  buildOrganization,
  buildProductSchema,
  buildWebPageSchema,
  buildWebsite,
  canonicalUrl,
  serializeJsonLd,
  withFragment,
} from './lib/schema.mjs';
import {
  DRIED_BSFL_PRODUCT_ID,
  FRASS_PRODUCT_ID,
  META_PIXEL_SNIPPET,
  NELLIES_GARDEN_LOGO_HTML,
  POSTHOG_SNIPPET,
  SAMPLE_PRODUCT_ID,
  buyButtonLabel,
  checkoutUrlForVariant,
  defaultPurchaseType,
  featuredDriedBags,
  formatMoney,
  numericId,
  pricePerPound,
  productOffersSubscription,
  sanitizeMetaDescription,
  shippingNoteForVariant,
  sortVariantsForSale,
  subscribePriceAmount,
  variantLabel,
} from './lib/commerce.mjs';

const DRIED_BSFL_DESCRIPTION =
  '100% whole dried black soldier fly larvae (BSFL), with no added ingredients. Offer as a treat or feed topper alongside a complete diet for poultry and other insect-eating animals. For animal feeding only.';
const DRIED_BSFL_META_DESCRIPTION =
  'Shop whole dried black soldier fly larvae (BSFL) for poultry and other insect-eating animals. Compare bag and bulk options and check shipping.';
const FRASS_H1 = 'Natural 4-3-3 Garden Fertilizer & Soil Amendment (Texas-Made Frass)';
const FRASS_PAGE_TITLE = `${FRASS_H1} | White Eagle Nutrition`;
const FRASS_DESCRIPTION =
  "Nellie's Garden natural 4-3-3 garden fertilizer and soil amendment for vegetable gardens, tomatoes, peppers, raised beds, and tired soil. Made in Texas from 100% black soldier fly frass with no synthetics or fillers. Slow-release nutrition plus natural chitin and beneficial microbes. Chemical-free and non-toxic.";
const FRASS_META_DESCRIPTION =
  'Natural 4-3-3 garden fertilizer and soil amendment for vegetables, tomatoes, peppers, and raised beds. Made in Texas. Free lower-48 shipping.';
const FRASS_SAMPLE_VARIANT_ID = '51355626799244';
const FRASS_SAMPLE_CART_URL = `https://whiteeaglenutrition.myshopify.com/cart/${FRASS_SAMPLE_VARIANT_ID}:1`;
const FRASS_ORIGIN_BADGE_HTML = `<p class="origin-badge"><strong>Made in Texas, USA</strong><span>Produced &amp; Packed in Bleiblerville, TX</span></p>`;
const FRASS_ORIGIN_CALLOUT_HTML = `<p class="origin-callout"><strong>Made in Texas, USA</strong><span>Produced &amp; Packed in Bleiblerville, TX</span></p>`;
const FRASS_HERO_COPY_HTML = `<p class="frass-hero-copy">Natural 4-3-3 fertilizer for vegetable gardens, tomatoes and peppers, raised beds, and tired soil.</p>`;
const FRASS_SEASONAL_HTML = `<p class="frass-seasonal"><strong>Condition your soil for the season:</strong> work in frass as soon as the ground can be worked, 2–4 weeks before planting.</p>`;
const FRASS_GREAT_FOR_HTML = `<section class="frass-great-for" aria-labelledby="frass-great-for-heading">
              <h2 id="frass-great-for-heading">Great for</h2>
              <ul>
                <li>Vegetables</li>
                <li>Tomatoes &amp; peppers</li>
                <li>Raised beds</li>
                <li>Flower beds</li>
                <li>Containers</li>
              </ul>
            </section>`;
const FRASS_BENEFITS_HTML = `<section class="frass-benefits" aria-labelledby="frass-benefits-heading">
              <h2 id="frass-benefits-heading">Why gardeners use it</h2>
              <ul>
                <li><strong>100% black soldier fly frass</strong> with no synthetics or fillers</li>
                <li><strong>4-3-3 guaranteed analysis</strong> for balanced slow-release nutrition</li>
                <li><strong>Natural chitin and beneficial microbes</strong> that support strong roots, soil structure, and plant vitality</li>
                <li><strong>Made in Texas, USA</strong> — produced and packed in Bleiblerville, TX</li>
                <li><strong>Chemical-free, natural, and non-toxic</strong> for vegetables, herbs, flowers, containers, and raised beds</li>
              </ul>
            </section>`;
const FRASS_DIRECTIONS_HTML = `<section class="frass-directions" aria-labelledby="frass-directions-heading">
              <h2 id="frass-directions-heading">Coverage and directions</h2>
              <p>From the bag and back label. Water thoroughly after applying. Do not use frass alone as a potting medium.</p>
              <ul>
                <li><strong>Bag usage:</strong> mix 2 cups per 10 sq ft of soil, or top dress around plants.</li>
                <li><strong>Vegetable gardens and flower beds:</strong> before planting, evenly distribute 1 pound per 100 square feet and mix into the top 3 inches of soil. A 2 lb bag covers about 200 square feet at that rate.</li>
                <li><strong>Transplants:</strong> mix 1 tablespoon thoroughly into the soil surrounding each planting hole. Avoid placing concentrated frass directly against roots.</li>
                <li><strong>Potted plants and containers:</strong> mix 1 tablespoon per gallon of potting soil before planting. For established plants, work 1 tablespoon per gallon into the surface, avoiding roots and stems, and repeat every 4 weeks during active growth.</li>
              </ul>
            </section>`;
const FRASS_REVIEW_HTML = `      <section class="ehome-reviews frass-review" aria-labelledby="frass-review-heading">
        <div class="container">
          <p class="eyebrow">Customer review</p>
          <h2 id="frass-review-heading">From a garden buyer</h2>
          <div class="ehome-reviews__grid">
            <article class="ehome-review-card">
              <span class="ehome-review-card__stars" role="img" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
              <blockquote>&ldquo;I&rsquo;ve also tested the frass on my tomato plants and lawn, and it makes a big difference in terms of growth rate.&rdquo;</blockquote>
              <p class="ehome-review-card__source"><strong>HENRY Y.</strong> &mdash; 5 stars</p>
            </article>
          </div>
        </div>
      </section>`;
const FRASS_SAMPLE_CTA_HTML = `<a class="btn btn-outline" href="${FRASS_SAMPLE_CART_URL}" data-wen-product="Frass Soil Amendment Sample, 1 lb" data-wen-variant="Frass Soil Amendment Sample, 1 lb" data-wen-price="5.00" data-wen-currency="USD">Try a sample</a>`;
const SHIPPING_POLICY_LINK = `<a href="/shipping">Read shipping details</a>`;
const FRASS_SHIPPING_HTML = `Free standard shipping in the lower 48. Ships within 48 hours from Bleiblerville, TX. ${SHIPPING_POLICY_LINK}.`;
const FREE_SHIPPING_CUE = 'Free shipping in the contiguous US';
const SUBSCRIBE_NOTE = 'Skip or cancel anytime';

const ROOT = process.cwd();
const PRODUCT_FOOTER = await fs.readFile(path.join(ROOT, 'scripts/structured-data/templates/product-footer.html'), 'utf8');
const DRIED_BSFL_REVIEWS = await fs.readFile(path.join(ROOT, 'scripts/structured-data/templates/dried-bsfl-reviews.html'), 'utf8');
const PRODUCTS_HTML_PATH = path.join(ROOT, 'products.html');
const INDEX_HTML_PATH = path.join(ROOT, 'index.html');
const ABOUT_HTML_PATH = path.join(ROOT, 'about.html');
const CONTACT_HTML_PATH = path.join(ROOT, 'contact.html');
const NELLIES_GARDEN_HTML_PATH = path.join(ROOT, 'nellies-garden.html');
const SITEMAP_XML_PATH = path.join(ROOT, 'sitemap.xml');
const PRODUCT_DETAILS_DIR_PATH = path.join(ROOT, 'products');
const SHOPIFY_CACHE_PATH = path.join(ROOT, 'scripts', 'structured-data', 'data', 'shopify-products-cache.json');

const readFile = (filePath) => fs.readFile(filePath, 'utf8');

const writeFile = (filePath, content) => fs.writeFile(filePath, content, 'utf8');

const postJson = (url, headers, payload) =>
  new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const request = https.request(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...headers,
        },
      },
      (response) => {
        let raw = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          raw += chunk;
        });
        response.on('end', () => {
          try {
            const parsed = raw ? JSON.parse(raw) : {};
            if (response.statusCode < 200 || response.statusCode >= 300) {
              reject(
                new Error(`Shopify API request failed: ${response.statusCode} ${JSON.stringify(parsed)}`)
              );
              return;
            }
            resolve(parsed);
          } catch (error) {
            reject(error);
          }
        });
      }
    );
    request.on('error', reject);
    request.write(body);
    request.end();
  });

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const replaceFirstJsonLdScript = (html, jsonLdObject) => {
  return html.replace(
    /(^[ \t]*)<script type="application\/ld\+json">[\s\S]*?<\/script>/m,
    () => {
      const indent = '    ';
      const bodyIndent = `${indent}  `;
      return `${indent}<script type="application/ld+json">\n${serializeJsonLd(jsonLdObject)
        .split('\n')
        .map((line) => `${bodyIndent}${line}`)
        .join('\n')}\n${indent}</script>`;
    }
  );
};

const baseSitemapRoutes = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/products', changefreq: 'weekly', priority: '0.95' },
  { path: '/nellies-garden', changefreq: 'monthly', priority: '0.85' },
  { path: '/white-eagle-bsfl', changefreq: 'monthly', priority: '0.85' },
  { path: '/ethics', changefreq: 'monthly', priority: '0.85' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/chief-white-eagle', changefreq: 'monthly', priority: '0.8' },
  { path: '/faq', changefreq: 'monthly', priority: '0.8' },
  { path: '/blog', changefreq: 'weekly', priority: '0.75' },
  { path: '/insights/microbiome', changefreq: 'monthly', priority: '0.7' },
  { path: '/insights/multi-species-feeding', changefreq: 'monthly', priority: '0.7' },
  { path: '/regenerative-agriculture', changefreq: 'monthly', priority: '0.75' },
  { path: '/animal-connection', changefreq: 'monthly', priority: '0.65' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/wholesale-kit', changefreq: 'monthly', priority: '0.65' },
  { path: '/pet-photos-app', changefreq: 'monthly', priority: '0.4' },
];

const buildSitemapXml = (routes) => {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  routes.forEach((route) => {
    lines.push('  <url>');
    lines.push(`    <loc>${canonicalUrl(route.path)}</loc>`);
    lines.push(`    <changefreq>${route.changefreq}</changefreq>`);
    lines.push(`    <priority>${route.priority}</priority>`);
    lines.push('  </url>');
  });
  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
};

const extractShopifyConfig = (productsHtml) => {
  const domainMatch = productsHtml.match(/domain:\s*'([^']+)'/);
  const tokenMatch = productsHtml.match(/storefrontAccessToken:\s*'([^']+)'/);
  if (!domainMatch || !tokenMatch) {
    throw new Error('Unable to locate Shopify domain/token in products.html');
  }

  return {
    domain: domainMatch[1],
    token: tokenMatch[1],
  };
};

const extractProductComponentMappings = (productsHtml) => {
  const componentRegex =
    /ui\.createComponent\('product',\s*\{\s*id:\s*'(\d+)'[\s\S]*?node:\s*document\.getElementById\('([^']+)'\)/g;
  const nodeToAnchorMap = {
    'products-dried-component': 'dried-larvae',
    'products-live-component': 'live-larvae',
    'products-frass-component': 'frass-buy',
    'product-component-1780596602393': 'free-bsfl-sample',
  };

  const mappings = [];
  let match;

  while ((match = componentRegex.exec(productsHtml))) {
    const [, productNumericId, nodeId] = match;
    const anchor = nodeToAnchorMap[nodeId];
    if (!anchor) continue;
    mappings.push({
      productGid: `gid://shopify/Product/${productNumericId}`,
      anchor,
    });
  }

  if (!mappings.length) {
    throw new Error('Unable to locate Shopify product component mappings in products.html');
  }

  return mappings;
};

const fetchShopifyProducts = async ({ domain, token, productGids }) => {
  const query = `
    query ProductsByIds($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Product {
          id
          title
          handle
          description
          vendor
          featuredImage {
            url
            altText
          }
          images(first: 20) {
            nodes {
              url
              altText
            }
          }
          variants(first: 100) {
            nodes {
              id
              title
              sku
              availableForSale
              price {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  `;

  const payload = await postJson(
    `https://${domain}/api/2024-10/graphql.json`,
    {
      'X-Shopify-Storefront-Access-Token': token,
    },
    {
      query,
      variables: {
        ids: productGids,
      },
    }
  );
  if (payload.errors) {
    throw new Error(`Shopify API returned errors: ${JSON.stringify(payload.errors)}`);
  }

  return payload.data.nodes.filter(Boolean);
};

const readCachedShopifyProducts = async () => {
  const raw = await readFile(SHOPIFY_CACHE_PATH);
  return JSON.parse(raw);
};

const writeCachedShopifyProducts = async (products) => {
  await fs.mkdir(path.dirname(SHOPIFY_CACHE_PATH), { recursive: true });
  await writeFile(SHOPIFY_CACHE_PATH, `${JSON.stringify(products, null, 2)}\n`);
};

const buildHomepageGraph = ({ organization, products }) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { ...organization, sameAs: ['https://earlylight.bio', ...organization.sameAs] },
    buildWebsite(),
    buildWebPageSchema({
      pagePath: '/',
      name: 'Buy Dried BSFL, Live Larvae & Frass | White Eagle Nutrition',
      description:
        'Buy dried black soldier fly larvae, live larvae, and nutrient-rich frass from White Eagle Nutrition.',
    }),
    buildBreadcrumbList([
      {
        name: 'Home',
        url: canonicalUrl('/'),
      },
    ]),
    {
      '@type': 'ItemList',
      '@id': withFragment('/', 'featured-products'),
      name: 'Featured White Eagle Nutrition products',
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: product.title,
        url: product.detailUrl,
      })),
    },
  ],
});

const buildProductsGraph = ({ organization, products }) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organization,
    buildWebsite(),
    buildCollectionPageSchema({
      pagePath: '/products',
      name: 'Shop White Eagle Nutrition',
      description:
        'Shop dried BSFL, live larvae, and frass for chickens, feeders, reptiles, and regenerative gardens.',
    }),
    buildBreadcrumbList([
      {
        name: 'Home',
        url: canonicalUrl('/'),
      },
      {
        name: 'Products',
        url: canonicalUrl('/products'),
      },
    ]),
    {
      '@type': 'ItemList',
      '@id': withFragment('/products', 'itemlist'),
      name: 'White Eagle Nutrition products',
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: product.title,
        url: product.detailUrl,
      })),
    },
    ...products.map((product) => product.schema),
  ],
});

const buildAboutGraph = ({ organization }) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organization,
    buildWebsite(),
    {
      '@type': 'AboutPage',
      '@id': withFragment('/about', 'webpage'),
      name: 'About White Eagle Nutrition',
      url: canonicalUrl('/about'),
      description:
        'White Eagle Nutrition develops BSFL nutrition through veterinary science and circular agriculture.',
      isPartOf: {
        '@id': withFragment('/', 'website'),
      },
      about: {
        '@id': withFragment('/', 'organization'),
      },
    },
    buildBreadcrumbList([
      {
        name: 'Home',
        url: canonicalUrl('/'),
      },
      {
        name: 'About',
        url: canonicalUrl('/about'),
      },
    ]),
  ],
});

const buildContactGraph = ({ organization }) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organization,
    buildWebsite(),
    {
      '@type': 'ContactPage',
      '@id': withFragment('/contact', 'webpage'),
      name: 'Contact White Eagle Nutrition',
      url: canonicalUrl('/contact'),
      isPartOf: {
        '@id': withFragment('/', 'website'),
      },
      about: {
        '@id': withFragment('/', 'organization'),
      },
      mainEntity: {
        '@id': withFragment('/', 'organization'),
      },
    },
    buildBreadcrumbList([
      {
        name: 'Home',
        url: canonicalUrl('/'),
      },
      {
        name: 'Contact',
        url: canonicalUrl('/contact'),
      },
    ]),
  ],
});

const buildProductDetailGraph = ({ organization, mappedProduct }) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organization,
    buildWebsite(),
    buildWebPageSchema({
      pagePath: mappedProduct.detailPath,
      name: mappedProduct.pageTitle ?? `${mappedProduct.title} | White Eagle Nutrition`,
      description: mappedProduct.metaDescription ?? sanitizeMetaDescription(mappedProduct.description),
    }),
    buildBreadcrumbList([
      {
        name: 'Home',
        url: canonicalUrl('/'),
      },
      {
        name: 'Products',
        url: canonicalUrl('/products'),
      },
      {
        name: mappedProduct.pageHeading ?? mappedProduct.title,
        url: mappedProduct.detailUrl,
      },
    ]),
    mappedProduct.schema,
  ],
});

const buyLinkAttrs = (product, variant, { subscribe = false } = {}) => {
  const price = subscribe ? subscribePriceAmount(variant.price.amount) : Number(variant.price.amount);
  return [
    `data-wen-product="${escapeHtml(product.title)}"`,
    `data-wen-variant="${escapeHtml(variantLabel(product, variant))}"`,
    `data-wen-price="${escapeHtml(price.toFixed(2))}"`,
    `data-wen-currency="${escapeHtml(variant.price.currencyCode)}"`,
    `data-wen-purchase-type="${subscribe ? 'subscribe' : 'one_time'}"`,
  ].join(' ');
};

const purchaseTypeFieldset = (product, variant, { name, subscribeDefault = false } = {}) => {
  if (!productOffersSubscription(product)) return '';
  const oneTime = formatMoney(variant.price.amount);
  const subscribe = formatMoney(subscribePriceAmount(variant.price.amount));
  return `
              <fieldset class="purchase-type" data-purchase-type>
                <legend class="sr-only">Purchase type</legend>
                <label class="purchase-type__option${subscribeDefault ? ' is-selected' : ''}">
                  <input type="radio" name="${escapeHtml(name)}" value="subscribe"${subscribeDefault ? ' checked' : ''} />
                  <span><strong>Subscribe monthly &amp; save 10%</strong><small>${escapeHtml(subscribe)}/month</small></span>
                </label>
                <label class="purchase-type__option${subscribeDefault ? '' : ' is-selected'}">
                  <input type="radio" name="${escapeHtml(name)}" value="one_time"${subscribeDefault ? '' : ' checked'} />
                  <span><strong>One-time purchase</strong><small>${escapeHtml(oneTime)}</small></span>
                </label>
                <p class="purchase-type__note">${SUBSCRIBE_NOTE}</p>
              </fieldset>`;
};

const selectedPriceAmount = (product, variant) =>
  defaultPurchaseType(product) === 'subscribe' && productOffersSubscription(product)
    ? subscribePriceAmount(variant.price.amount)
    : Number(variant.price.amount);

const renderBuyCard = (product, variant, { featured = false, hideShipping = false, bestValue = false } = {}) => {
  const isInStock = variant.availableForSale;
  const subscribeDefault = defaultPurchaseType(product) === 'subscribe' && productOffersSubscription(product);
  const variantUrl = checkoutUrlForVariant(variant, { subscribe: subscribeDefault });
  const perPound = pricePerPound(variant);
  const label = variantLabel(product, variant);
  const displayPrice = selectedPriceAmount(product, variant);
  const eyebrow = bestValue ? 'Best value' : featured ? 'Larger bag' : '';
  const subscribeAttrs = productOffersSubscription(product)
    ? ` data-subscribe-url="${escapeHtml(checkoutUrlForVariant(variant, { subscribe: true }))}" data-subscribe-price="${escapeHtml(subscribePriceAmount(variant.price.amount).toFixed(2))}"`
    : '';
  return `
            <article class="buy-card${featured || bestValue ? ' buy-card--featured' : ''}${bestValue ? ' buy-card--best-value' : ''}" data-purchase-card data-one-time-url="${escapeHtml(checkoutUrlForVariant(variant))}" data-one-time-price="${escapeHtml(Number(variant.price.amount).toFixed(2))}"${subscribeAttrs}>
              ${eyebrow ? `<p class="buy-card__eyebrow">${eyebrow}</p>` : ''}
              <h3>${escapeHtml(label)}</h3>
              ${isInStock ? purchaseTypeFieldset(product, variant, { name: `purchase-${numericId(variant.id)}`, subscribeDefault }) : ''}
              <p class="buy-card__price"><strong data-purchase-price>${escapeHtml(formatMoney(displayPrice))}</strong> ${escapeHtml(variant.price.currencyCode)}${
                subscribeDefault ? '<span class="buy-card__cadence">/month</span>' : ''
              }</p>${
                product.id === FRASS_PRODUCT_ID ? `\n              ${FRASS_ORIGIN_CALLOUT_HTML}` : ''
              }
              ${
                perPound
                  ? `<p class="buy-card__unit"><span data-purchase-unit>${escapeHtml(formatMoney(subscribeDefault ? subscribePriceAmount(perPound) : perPound))}</span> per lb</p>`
                  : ''
              }
              <p><strong>Availability:</strong> ${escapeHtml(isInStock ? 'In stock' : 'Out of stock')}</p>
              ${
                hideShipping
                  ? ''
                  : `<p class="buy-card__shipping">${escapeHtml(shippingNoteForVariant(variant))} ${SHIPPING_POLICY_LINK}.</p>`
              }
              ${
                isInStock
                  ? `<a class="btn btn-primary buy-card__button" href="${escapeHtml(variantUrl)}" ${buyLinkAttrs(product, variant, { subscribe: subscribeDefault })}>${escapeHtml(buyButtonLabel(product, variant))}</a>`
                  : '<span class="btn btn-outline" aria-disabled="true">Out of stock</span>'
              }
            </article>`;
};

const renderHomepageBagsHtml = (driedProduct, sampleProduct) => {
  if (!driedProduct) return '';
  const bags = featuredDriedBags(driedProduct.variants);
  const cards = bags
    .map((variant) =>
      renderBuyCard(driedProduct, variant, {
        featured: /^(10|25) LB/i.test(variant.title || ''),
        bestValue: /^25 LB/i.test(variant.title || ''),
      })
    )
    .join('\n');
  const sampleVariant = sampleProduct?.variants?.[0];
  const sampleCard =
    sampleProduct && sampleVariant
      ? renderBuyCard(sampleProduct, sampleVariant)
      : '';
  return `
        <div class="container">
          <p class="eyebrow">Shop dried BSFL</p>
          <h2 id="home-buy-heading">Buy dried black soldier fly larvae</h2>
          <p class="section-intro">Choose a bag size and check out securely on Shopify. Larger 10 lb and 25 lb bags are listed first.</p>
          <div class="buy-grid">
${cards}
${sampleCard}
          </div>
        </div>`;
};

const renderDirectPurchaseHtml = (product) => {
  const cards = sortVariantsForSale(product, product.variants)
    .map((variant) =>
      renderBuyCard(product, variant, {
        featured: product.id === DRIED_BSFL_PRODUCT_ID && /^(10|25) LB/i.test(variant.title || ''),
        bestValue: product.id === DRIED_BSFL_PRODUCT_ID && /^25 LB/i.test(variant.title || ''),
      })
    )
    .join('\n');
  return `<div class="buy-grid">${cards}\n</div>`;
};

const renderProductDetailHtml = ({ mappedProduct, jsonLdGraph, sampleProduct }) => {
  const firstImage = mappedProduct.images[0] || canonicalUrl('/assets/images/products/basket.png');
  const metaDescription = mappedProduct.metaDescription ?? sanitizeMetaDescription(mappedProduct.description);
  const isFrass = mappedProduct.id === FRASS_PRODUCT_ID;
  const pageTitle = mappedProduct.pageTitle ?? `${mappedProduct.title} | White Eagle Nutrition`;
  const pageHeading = mappedProduct.pageHeading ?? mappedProduct.title;
  const orderedVariants = sortVariantsForSale(mappedProduct, mappedProduct.variants);
  const variantCards = orderedVariants
    .map((variant) =>
      renderBuyCard(mappedProduct, variant, {
        featured: mappedProduct.id === DRIED_BSFL_PRODUCT_ID && /^(10|25) LB/i.test(variant.title || ''),
        bestValue: mappedProduct.id === DRIED_BSFL_PRODUCT_ID && /^25 LB/i.test(variant.title || ''),
        hideShipping: isFrass,
      })
    )
    .join('\n');
  const primaryVariant = orderedVariants.find((variant) => variant.availableForSale);
  const subscribeDefault = defaultPurchaseType(mappedProduct) === 'subscribe' && productOffersSubscription(mappedProduct);
  const primaryUrl = primaryVariant
    ? checkoutUrlForVariant(primaryVariant, { subscribe: subscribeDefault })
    : '#variant-options-heading';
  const primaryLabel = primaryVariant ? buyButtonLabel(mappedProduct, primaryVariant) : 'Out of stock';
  const primaryPrice = primaryVariant ? selectedPriceAmount(mappedProduct, primaryVariant) : null;
  const trustCuesHtml = isFrass
    ? `<ul class="trust-cues"><li>Made in Texas, USA</li><li>5-star garden review</li></ul>`
    : mappedProduct.id === DRIED_BSFL_PRODUCT_ID
      ? `<ul class="trust-cues"><li>Texas-rooted</li><li>5.0 on Google</li></ul>`
      : mappedProduct.id === SAMPLE_PRODUCT_ID
        ? `<ul class="trust-cues"><li>Texas-rooted</li></ul>`
        : `<ul class="trust-cues"><li>Grown in Texas, USA</li></ul>`;
  const sampleCta =
    mappedProduct.id === DRIED_BSFL_PRODUCT_ID && sampleProduct?.variants?.[0]
      ? `<a class="btn btn-outline" href="/products/free-bsfl-sample">Try the $5 sample</a>`
      : mappedProduct.id === SAMPLE_PRODUCT_ID
        ? `<a class="btn btn-outline" href="/products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl">See 10 lb and 25 lb bags</a>`
        : isFrass
          ? FRASS_SAMPLE_CTA_HTML
          : `<a class="btn btn-outline" href="/products">Back to all products</a>`;
  const shippingSummary = isFrass
    ? FRASS_SHIPPING_HTML
    : primaryVariant
      ? `${escapeHtml(shippingNoteForVariant(primaryVariant))} ${SHIPPING_POLICY_LINK}.`
      : `${SHIPPING_POLICY_LINK}.`;
  const purchasePanelHtml = primaryVariant
    ? `<div class="purchase-panel" data-purchase-panel data-one-time-url="${escapeHtml(checkoutUrlForVariant(primaryVariant))}" data-one-time-price="${escapeHtml(Number(primaryVariant.price.amount).toFixed(2))}"${
        productOffersSubscription(mappedProduct)
          ? ` data-subscribe-url="${escapeHtml(checkoutUrlForVariant(primaryVariant, { subscribe: true }))}" data-subscribe-price="${escapeHtml(subscribePriceAmount(primaryVariant.price.amount).toFixed(2))}"`
          : ''
      }>
              ${purchaseTypeFieldset(mappedProduct, primaryVariant, { name: 'purchase-hero', subscribeDefault })}
              <p class="hero-price buy-card__price"><strong data-purchase-price>${escapeHtml(formatMoney(primaryPrice))}</strong> ${escapeHtml(primaryVariant.price.currencyCode)}${
                subscribeDefault ? '<span class="buy-card__cadence">/month</span>' : ''
              }</p>
              <p class="hero-shipping"><strong>${FREE_SHIPPING_CUE}</strong></p>
              <p class="buy-card__shipping">${shippingSummary}</p>
              ${trustCuesHtml}
              <div class="cta__buttons">
                <a class="btn btn-primary buy-card__button" href="${escapeHtml(primaryUrl)}" ${buyLinkAttrs(mappedProduct, primaryVariant, { subscribe: subscribeDefault })}>${escapeHtml(primaryLabel)}</a>
                <a class="btn btn-outline" href="#variant-options-heading">See all options</a>
                ${sampleCta}
              </div>
            </div>`
    : `<div class="purchase-panel">
              <p class="hero-shipping"><strong>${FREE_SHIPPING_CUE}</strong></p>
              ${trustCuesHtml}
              <div class="cta__buttons">
                <span class="btn btn-outline" aria-disabled="true">Out of stock</span>
              </div>
            </div>`;

  const imageCards = mappedProduct.images
    .map(
      (imageUrl, index) => `
            <article>
              <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(`${mappedProduct.title} image ${index + 1}`)}" loading="lazy" decoding="async" />
            </article>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${escapeHtml(metaDescription)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <title>${escapeHtml(pageTitle)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Oswald:wght@500;600;700&family=Rye&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/assets/css/style.css" />
    <link rel="icon" type="image/png" sizes="32x32" href="/assets/images/favicon-32.png" />
    <link rel="apple-touch-icon" href="/assets/images/apple-touch-icon.png" />
    <link rel="canonical" href="${escapeHtml(mappedProduct.detailUrl)}" />
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(metaDescription)}" />
    <meta property="og:url" content="${escapeHtml(mappedProduct.detailUrl)}" />
    <meta property="og:image" content="${escapeHtml(firstImage)}" />
    <meta property="og:site_name" content="White Eagle Nutrition" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(metaDescription)}" />
    <meta name="twitter:image" content="${escapeHtml(firstImage)}" />
    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=AW-17813054995"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'AW-17813054995', {
        linker: {
          domains: ['whiteeaglenutrition.com', 'www.whiteeaglenutrition.com', 'whiteeaglenutrition.myshopify.com']
        }
      });
    </script>
${POSTHOG_SNIPPET}
${META_PIXEL_SNIPPET}
    <script type="application/ld+json">
${serializeJsonLd(jsonLdGraph)
  .split('\n')
  .map((line) => `      ${line}`)
  .join('\n')}
    </script>
  </head>
  <body class="page-product-detail">
    <header class="site-header" id="top">
      <div class="container">
        <a href="/" class="logo" aria-label="White Eagle Nutrition home">
          <span class="logo-mark" aria-hidden="true">🪶</span>
          <span class="logo-wordmark">
            <span class="logo-text">White Eagle Nutrition</span>
          </span>
        </a>
        <button class="nav-toggle" aria-expanded="false" aria-controls="primary-navigation">
          <span class="sr-only">Toggle navigation</span>
          <span class="nav-toggle-bar"></span>
          <span class="nav-toggle-bar"></span>
          <span class="nav-toggle-bar"></span>
        </button>
        <nav id="primary-navigation" class="site-nav" aria-label="Primary">
          <ul>
            <li><a href="/products">Products</a></li>
            <li><a href="/ethics">Ethics &amp; Sustainability</a></li>
            <li><a href="/white-eagle-bsfl">White Eagle BSFL</a></li>
            <li><a href="/nellies-garden">Nellie's Garden</a></li>
            <li><a href="/animal-connection">Animal Connection</a></li>
            <li><a href="/chief-white-eagle">Chief White Eagle</a></li>
            <li><a href="/about">About</a></li>
          
          </ul>
        </nav>
      </div>
    </header>

    <main>
      <section class="page-hero">
        <div class="container page-hero__layout">
          <div class="page-hero__content">
${isFrass ? `${NELLIES_GARDEN_LOGO_HTML}\n` : ''}            <p class="eyebrow">${isFrass ? 'Made in Texas, USA' : 'White Eagle Nutrition product detail'}</p>
            <h1>${escapeHtml(pageHeading)}</h1>
            ${purchasePanelHtml}
${
  isFrass
    ? `            ${FRASS_HERO_COPY_HTML}
            ${FRASS_SEASONAL_HTML}
            ${FRASS_ORIGIN_BADGE_HTML}
            ${FRASS_GREAT_FOR_HTML}
            ${FRASS_BENEFITS_HTML}
            ${FRASS_DIRECTIONS_HTML}
            <p>${escapeHtml(mappedProduct.description)}</p>`
    : `            <p>${escapeHtml(mappedProduct.description)}</p>`
}
          </div>
          <div class="page-hero__visual" role="presentation">
            <img src="${escapeHtml(firstImage)}" alt="${escapeHtml(mappedProduct.title)} product image" loading="eager" decoding="async" />
          </div>
        </div>
      </section>

      <section class="values" aria-labelledby="variant-options-heading">
        <div class="container">
          <h2 id="variant-options-heading">Available options and pricing</h2>
          ${
            isFrass
              ? ''
              : `<p class="buy-card__shipping">${shippingSummary}${mappedProduct.id === DRIED_BSFL_PRODUCT_ID ? ' For a 750 lb tote, <a href="/contact">contact us</a> to confirm delivery options before ordering.' : ''}</p>`
          }
          <div class="buy-grid">
${variantCards}
          </div>
        </div>
      </section>

      <section class="blog-list" aria-labelledby="product-gallery-heading">
        <div class="container">
          <h2 id="product-gallery-heading">Product images</h2>
          <div class="blog-grid">
${imageCards}
          </div>
        </div>
      </section>
${mappedProduct.id === DRIED_BSFL_PRODUCT_ID ? DRIED_BSFL_REVIEWS : ''}${isFrass ? `\n${FRASS_REVIEW_HTML}` : ''}
    </main>

${PRODUCT_FOOTER}

    ${
      primaryVariant
        ? `<a class="mobile-shop-cta" href="${escapeHtml(primaryUrl)}" ${buyLinkAttrs(mappedProduct, primaryVariant, { subscribe: subscribeDefault })} aria-label="${escapeHtml(primaryLabel)}"><span data-sticky-price>${escapeHtml(formatMoney(primaryPrice))}${subscribeDefault ? '/mo' : ''}</span> · ${escapeHtml(primaryLabel)}</a>`
        : '<span class="mobile-shop-cta" aria-disabled="true">Out of stock</span>'
    }
    <a href="#top" class="scroll-top" aria-label="Back to top">↑</a>
    <script src="/assets/js/main.js" defer></script>
  </body>
</html>
`;
};

const fixNelliesGardenTwitterDescription = (html) =>
  html.replace(
    /<meta name="twitter:description" content="[^"]*" \/>/,
    '<meta name="twitter:description" content="See Nellie\'s Garden frass products, benefits, and use cases inside White Eagle Nutrition\'s regenerative agriculture ecosystem." />'
  );

const run = async () => {
  const [productsHtml, indexHtml, aboutHtml, contactHtml, nelliesGardenHtml] = await Promise.all([
    readFile(PRODUCTS_HTML_PATH),
    readFile(INDEX_HTML_PATH),
    readFile(ABOUT_HTML_PATH),
    readFile(CONTACT_HTML_PATH),
    readFile(NELLIES_GARDEN_HTML_PATH),
  ]);

  const shopifyConfig = extractShopifyConfig(productsHtml);
  const productMappings = extractProductComponentMappings(productsHtml);
  let shopifyProducts;
  try {
    shopifyProducts = await fetchShopifyProducts({
      ...shopifyConfig,
      productGids: productMappings.map((mapping) => mapping.productGid),
    });
    await writeCachedShopifyProducts(shopifyProducts);
  } catch (error) {
    console.warn(
      `Live Shopify fetch failed; falling back to cached product snapshot at ${SHOPIFY_CACHE_PATH}:`,
      error.message
    );
    shopifyProducts = await readCachedShopifyProducts();
  }

  const productById = new Map(shopifyProducts.map((product) => [product.id, product]));
  const mappedProducts = productMappings
    .map((mapping) => ({
      mapping,
      product: productById.get(mapping.productGid),
    }))
    .filter(({ product }) => Boolean(product))
    .map(({ mapping, product: storefrontProduct }) => {
      const isDriedBsfl = storefrontProduct.id === DRIED_BSFL_PRODUCT_ID;
      const isFrass = storefrontProduct.id === FRASS_PRODUCT_ID;
      const product = isDriedBsfl
        ? { ...storefrontProduct, description: DRIED_BSFL_DESCRIPTION }
        : isFrass
          ? { ...storefrontProduct, description: FRASS_DESCRIPTION }
          : {
              ...storefrontProduct,
              description: String(storefrontProduct.description || '').replace(/([.!?])(\$)/g, '$1 $2'),
            };
      const detailPath = `/products/${product.handle}`;
      const detailUrl = canonicalUrl(detailPath);
      const purchaseBaseUrl = `${canonicalUrl('/products')}#${mapping.anchor}`;
      return {
        ...product,
        ...(isDriedBsfl ? { metaDescription: DRIED_BSFL_META_DESCRIPTION } : {}),
        ...(isFrass
          ? {
              metaDescription: FRASS_META_DESCRIPTION,
              pageHeading: FRASS_H1,
              pageTitle: FRASS_PAGE_TITLE,
            }
          : {}),
        ...(product.id === SAMPLE_PRODUCT_ID ? { metaDescription: product.description } : {}),
        anchor: mapping.anchor,
        detailPath,
        detailUrl,
        purchaseBaseUrl,
        images: [...new Set((product.images?.nodes || []).map((imageNode) => imageNode.url).filter(Boolean))],
        variants: product.variants?.nodes || [],
        schema: {
          ...buildProductSchema({
            product: isFrass ? { ...product, title: FRASS_H1 } : product,
            productUrl: detailUrl,
            offerBaseUrl: purchaseBaseUrl,
          }),
          ...(isFrass
            ? {
                review: {
                  '@type': 'Review',
                  author: { '@type': 'Person', name: 'HENRY Y.' },
                  reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' },
                  reviewBody:
                    "I've also tested the frass on my tomato plants and lawn, and it makes a big difference in terms of growth rate.",
                },
              }
            : {}),
        },
      };
    });

  const organization = buildOrganization({
    description:
      'Texas-rooted black soldier fly larvae nutrition and frass for animals and regenerative gardens.',
    logoUrl: canonicalUrl('/assets/images/logo.png'),
    sameAs: [
      'https://www.instagram.com/whiteeaglenutrition',
      'https://www.facebook.com/whiteeaglenutrition',
      'https://www.linkedin.com/company/whiteeaglenutrition',
    ],
    email: 'info@whiteeaglenutrition.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '4979 FM 2502',
      addressLocality: 'Bleiblerville',
      addressRegion: 'TX',
      postalCode: '78931',
      addressCountry: 'US',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: 'info@whiteeaglenutrition.com',
        availableLanguage: 'English',
      },
    ],
  });

  const updatedIndexHtml = replaceFirstJsonLdScript(
    indexHtml,
    buildHomepageGraph({ organization, products: mappedProducts })
  );
  let updatedProductsHtml = replaceFirstJsonLdScript(
    productsHtml,
    buildProductsGraph({ organization, products: mappedProducts })
  );
  // Real links remain usable if the embedded Buy Button SDK is blocked or fails.
  for (const product of mappedProducts) {
    const start = `<!-- SHOPIFY-DIRECT:${product.anchor} -->`;
    const end = `<!-- /SHOPIFY-DIRECT:${product.anchor} -->`;
    const startIndex = updatedProductsHtml.indexOf(start);
    const endIndex = updatedProductsHtml.indexOf(end, startIndex);
    if (startIndex < 0 || endIndex < 0) throw new Error(`Missing direct purchase slot: ${product.anchor}`);
    const block = `${start}\n${renderDirectPurchaseHtml(product)}\n${end}`;
    updatedProductsHtml = updatedProductsHtml.slice(0, startIndex) + block + updatedProductsHtml.slice(endIndex + end.length);
  }
  const driedProduct = mappedProducts.find((product) => product.id === DRIED_BSFL_PRODUCT_ID);
  const sampleProduct = mappedProducts.find((product) => product.id === SAMPLE_PRODUCT_ID);
  const homeStart = '<!-- HOME-DRIED-BAGS -->';
  const homeEnd = '<!-- /HOME-DRIED-BAGS -->';
  const homeStartIndex = updatedIndexHtml.indexOf(homeStart);
  const homeEndIndex = updatedIndexHtml.indexOf(homeEnd, homeStartIndex);
  if (homeStartIndex < 0 || homeEndIndex < 0) throw new Error('Missing homepage dried-bag purchase slot');
  const updatedIndexWithBags =
    updatedIndexHtml.slice(0, homeStartIndex) +
    `${homeStart}\n${renderHomepageBagsHtml(driedProduct, sampleProduct)}\n${homeEnd}` +
    updatedIndexHtml.slice(homeEndIndex + homeEnd.length);
  const updatedAboutHtml = replaceFirstJsonLdScript(aboutHtml, buildAboutGraph({ organization }));
  const updatedContactHtml = replaceFirstJsonLdScript(contactHtml, buildContactGraph({ organization }));
  const updatedNelliesGardenHtml = fixNelliesGardenTwitterDescription(nelliesGardenHtml);

  await fs.mkdir(PRODUCT_DETAILS_DIR_PATH, { recursive: true });
  await Promise.all(
    mappedProducts.map((mappedProduct) => {
      const detailHtml = renderProductDetailHtml({
        mappedProduct,
        jsonLdGraph: buildProductDetailGraph({ organization, mappedProduct }),
        sampleProduct: mappedProducts.find((product) => product.id === SAMPLE_PRODUCT_ID),
      });
      return writeFile(path.join(PRODUCT_DETAILS_DIR_PATH, `${mappedProduct.handle}.html`), detailHtml);
    })
  );

  const sitemapXml = buildSitemapXml([
    ...baseSitemapRoutes,
    ...mappedProducts.map((product) => ({
      path: product.detailPath,
      changefreq: 'weekly',
      priority: '0.9',
    })),
  ]);

  await Promise.all([
    writeFile(INDEX_HTML_PATH, updatedIndexWithBags),
    writeFile(PRODUCTS_HTML_PATH, updatedProductsHtml),
    writeFile(ABOUT_HTML_PATH, updatedAboutHtml),
    writeFile(CONTACT_HTML_PATH, updatedContactHtml),
    writeFile(NELLIES_GARDEN_HTML_PATH, updatedNelliesGardenHtml),
    writeFile(SITEMAP_XML_PATH, sitemapXml),
  ]);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
