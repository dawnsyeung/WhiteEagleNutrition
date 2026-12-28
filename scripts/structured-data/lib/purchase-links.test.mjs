import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (path) => fs.readFileSync(path, 'utf8');
const ids = ['46258125406348', '46258125439116', '46258125471884', '46258125504652', '49700309139596', '50004793098380', '49929034498188', '50446087487628'];
test('product hub has direct purchase links for every current displayed variant', () => {
  const html = read('products.html');
  for (const id of ids) assert.ok(html.includes(`href="https://whiteeaglenutrition.myshopify.com/cart/${id}:1"`));
  assert.ok(!html.includes('50453640216716'));
  assert.ok(html.includes('$2250.00'));
  assert.ok(!html.includes('1950.00'));
  assert.ok(html.includes('Free standard shipping in the contiguous U.S.'));
  assert.ok(html.includes('Buy 10 LB BAG (160 OZ)'));
  assert.ok(html.includes('Buy 25 LB BAG (400 OZ)'));
});
test('homepage leads with dried BSFL bags, prices, and buy buttons', () => {
  const html = read('index.html');
  assert.ok(html.includes('id="buy-dried-bsfl"'));
  assert.ok(html.includes('$19.19'));
  assert.ok(html.includes('$29.99'));
  assert.ok(html.includes('$47.99'));
  assert.ok(html.includes('$113.99'));
  assert.ok(html.includes('Buy 10 LB BAG (160 OZ)'));
  assert.ok(html.includes('Buy the $5 sample'));
});
test('product detail pages preserve reviews and social links across builds', () => {
  const dried = read('products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl.html');
  assert.ok(dried.includes('product-reviews-heading'));
  assert.ok(dried.includes('Bryan Hatcher'));
  for (const file of fs.readdirSync('products')) {
    const html = read(`products/${file}`);
    assert.ok(html.includes('class="social-links"'));
    assert.ok(!html.includes('/products?variant='));
    assert.ok(html.includes('AW-17813054995'));
    assert.ok(html.includes('whiteeaglenutrition.myshopify.com'));
  }
  assert.ok(read('index.html').includes('https://earlylight.bio'));
});
test('frass product page keeps the Nellie\'s Garden logo', () => {
  const html = read('products/frass-soil-amendment-2lb-bag.html');
  assert.ok(html.includes('nellies-logo-panel'));
  assert.ok(html.includes('nellies-garden-logo-600.png'));
  assert.ok(html.includes('alt="Nellie\'s Garden logo"'));
});
test('frass product page leads with Texas origin and label benefits', () => {
  const html = read('products/frass-soil-amendment-2lb-bag.html');
  assert.ok(html.includes('<title>Frass Soil Amendment, 2lb Bag | Made in Texas, USA | White Eagle Nutrition</title>'));
  assert.ok(html.includes('Made in Texas, USA'));
  assert.ok(html.includes('Produced &amp; Packed in Bleiblerville, TX'));
  assert.ok(html.indexOf('class="origin-badge"') < html.indexOf('hero-price'));
  assert.ok(html.indexOf('hero-price') < html.indexOf('Buy Frass Soil Amendment, 2lb Bag'));
  assert.ok(html.indexOf('Buy Frass Soil Amendment, 2lb Bag') < html.indexOf('class="frass-benefits"'));
  assert.ok(
    html.indexOf('class="frass-benefits"') <
      html.indexOf('Nellie&#39;s Garden 100% Black Soldier Fly Frass is an all-natural, chemical-free, non-toxic')
  );
  assert.ok(html.includes('class="origin-badge"'));
  assert.ok(html.includes('class="origin-callout"'));
  assert.ok(html.includes('100% Black Soldier Fly Frass'));
  assert.ok(html.includes('4-3-3 Guaranteed Analysis'));
  assert.ok(html.includes('Natural chitin'));
  assert.ok(html.includes('Chemical Free · Natural · Non-Toxic'));
  assert.ok(html.includes('chemical-free'));
  assert.ok(html.includes('non-toxic'));
  assert.ok(html.includes('all-natural'));
  assert.ok(html.includes('Free standard shipping'));
  assert.ok(html.includes('48 contiguous US states'));
  assert.ok(html.includes('ships within 48 hours from Bleiblerville, TX'));
  assert.ok(html.includes('$21.60'));
  assert.ok(html.includes('Buy Frass Soil Amendment, 2lb Bag'));
  assert.ok(html.includes('class="mobile-shop-cta"'));
  assert.ok(html.includes('AW-17813054995'));
  assert.ok(html.includes('phc_mWecd5gQP9g3xt2yI4VbfuDQg9rCcTNhBZnNPmr09x6'));
  assert.ok(html.includes("fbq('track', 'PageView'"));
  assert.equal(html.includes('USDA certified organic'), false);
  assert.equal(html.includes('Formulated from organic ingredients'), false);
  const otherPages = fs.readdirSync('products').filter((file) => file !== 'frass-soil-amendment-2lb-bag.html');
  for (const file of otherPages) {
    const otherHtml = read(`products/${file}`);
    assert.equal(otherHtml.includes('frass-benefits'), false, file);
    assert.equal(otherHtml.includes('origin-badge'), false, file);
  }
});
test('sample product descriptions are complete sentences', () => {
  const html = read('products/free-bsfl-sample.html');
  assert.equal(html.includes('Please l...'), false);
  assert.ok(html.includes('Please limit to one sample total per customer, dried larvae or frass.'));
  const descriptions = [...html.matchAll(/<(?:meta name="description"|meta property="og:description"|meta name="twitter:description") content="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(descriptions.length, 3);
  for (const description of descriptions) {
    assert.equal(description.endsWith('...'), false);
    assert.ok(description.includes('Please limit to one sample total per customer'));
  }
  assert.ok(html.includes('"description": "Try a 1 lb bag of whole dried black soldier fly larvae as a treat for backyard chickens. $5 with standard shipping included in the contiguous U.S. Please limit to one sample total per customer, dried larvae or frass."'));
});
test('top-level pages never present the retired demo checkout', () => {
  for (const file of fs.readdirSync('.').filter((file) => file.endsWith('.html'))) {
    assert.ok(!read(file).includes('data-cart-panel'), file);
  }
});
