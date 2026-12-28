const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const TAG_ID='AW-17813054995';
const LINKER_DOMAINS=['whiteeaglenutrition.com','www.whiteeaglenutrition.com','whiteeaglenutrition.myshopify.com'];

const publicHtmlFiles=()=>{
  const rootFiles=fs.readdirSync('.').filter((file)=>file.endsWith('.html'));
  const productFiles=fs.readdirSync('products').filter((file)=>file.endsWith('.html')).map((file)=>path.join('products',file));
  return [...rootFiles, ...productFiles];
};

test('every public page loads the Google Ads tag with Shopify cross-domain linking',()=>{
  for (const file of publicHtmlFiles()) {
    const html=fs.readFileSync(file,'utf8');
    assert.ok(html.includes(`https://www.googletagmanager.com/gtag/js?id=${TAG_ID}`), `${file} is missing the Google tag loader`);
    assert.ok(html.includes(`gtag('config', '${TAG_ID}'`), `${file} is missing the Google tag config`);
    assert.ok(html.includes('linker'), `${file} is missing Google linker configuration`);
    for (const domain of LINKER_DOMAINS) {
      assert.ok(html.includes(`'${domain}'`), `${file} linker is missing ${domain}`);
    }
    assert.equal(html.includes(`gtag('config', '${TAG_ID}');`), false, `${file} still uses an unlinked Google tag config`);
  }
});

test('generated product pages keep the Google tag in the schema build template',()=>{
  const generator=fs.readFileSync('scripts/structured-data/generate.mjs','utf8');
  assert.ok(generator.includes(`gtag/js?id=${TAG_ID}`));
  assert.ok(generator.includes('whiteeaglenutrition.myshopify.com'));
  assert.ok(generator.includes('linker'));
});

test('generated product pages load the existing PostHog project',()=>{
  const files=fs.readdirSync('products').filter((file)=>file.endsWith('.html'));
  assert.ok(files.length>0);
  for (const file of files) {
    const html=fs.readFileSync(`products/${file}`,'utf8');
    assert.ok(html.includes("posthog.init('phc_mWecd5gQP9g3xt2yI4VbfuDQg9rCcTNhBZnNPmr09x6'"), `${file} is missing PostHog`);
    assert.ok(html.includes('https://us.i.posthog.com'), `${file} is missing the PostHog US host`);
    assert.ok(html.includes(`gtag('config', '${TAG_ID}'`), `${file} lost Google Ads tracking`);
  }
  const generator=fs.readFileSync('scripts/structured-data/generate.mjs','utf8');
  const commerce=fs.readFileSync('scripts/structured-data/lib/commerce.mjs','utf8');
  assert.ok(generator.includes('POSTHOG_SNIPPET'));
  assert.ok(commerce.includes('phc_mWecd5gQP9g3xt2yI4VbfuDQg9rCcTNhBZnNPmr09x6'));
});

test('generated product pages load the existing Meta Pixel PageView',()=>{
  const files=fs.readdirSync('products').filter((file)=>file.endsWith('.html'));
  assert.ok(files.length>0);
  for (const file of files) {
    const html=fs.readFileSync(`products/${file}`,'utf8');
    assert.ok(html.includes("fbq('init', '1022347530218534')"), `${file} is missing the Meta Pixel`);
    assert.ok(html.includes("fbq('track', 'PageView'"), `${file} is missing Meta PageView`);
    assert.equal(html.includes("fbq('track', 'ViewContent'"), false, `${file} should not duplicate Shopify ViewContent`);
    assert.equal(html.includes("fbq('track', 'Purchase'"), false, `${file} should not duplicate Shopify Purchase`);
    assert.equal(html.includes("fbq('track', 'AddToCart'"), false, `${file} should not duplicate Shopify AddToCart`);
  }
  const generator=fs.readFileSync('scripts/structured-data/generate.mjs','utf8');
  assert.ok(generator.includes('META_PIXEL_SNIPPET'));
});

test('sold-out products do not render an active primary buy button',()=>{
  const generator=fs.readFileSync('scripts/structured-data/generate.mjs','utf8');
  assert.ok(generator.includes('orderedVariants.find((variant) => variant.availableForSale)'));
  assert.equal(generator.includes('availableForSale) || orderedVariants[0]'), false);
});
