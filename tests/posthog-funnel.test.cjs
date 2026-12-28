const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('product detail pages capture one product_viewed event',()=>{
  const source=fs.readFileSync('assets/js/main.js','utf8').split('/* Shopify referral attribution:')[1];
  const code='/* Shopify referral attribution:'+source;
  const events=[];
  const store={};
  const sessionStorage={
    getItem:(key)=>Object.prototype.hasOwnProperty.call(store,key)?store[key]:null,
    setItem:(key,value)=>{store[key]=String(value);}
  };
  const document={
    readyState:'complete',
    addEventListener:()=>{},
    querySelector:(selector)=>{
      if(selector==='h1') return {textContent:'Whole Dried Black Soldier Fly Larvae'};
      if(selector==='a[data-wen-product]') return {getAttribute:()=>'Whole Dried Black Soldier Fly Larvae'};
      return null;
    }
  };
  const w={
    posthog:{
      has_opted_out_capturing:()=>false,
      capture:(...args)=>events.push(args),
      get_distinct_id:()=>'anon-1',
      get_session_id:()=>'sess-1'
    },
    sessionStorage
  };
  const context={
    window:w,
    location:{
      hostname:'www.whiteeaglenutrition.com',
      href:'https://www.whiteeaglenutrition.com/products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl',
      pathname:'/products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl'
    },
    navigator:{},
    document,
    URL,
    sessionStorage
  };
  vm.runInNewContext(code, context);
  vm.runInNewContext(code, context);
  const views=events.filter((entry)=>entry[0]==='product_viewed');
  assert.equal(views.length,1);
  assert.equal(views[0][1].page,'/products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl');
  assert.equal(JSON.stringify(views).includes('@'),false);
});

test('custom pixel matches the installed Shopify pixel and avoids personal data',()=>{
  const pixel=fs.readFileSync('shopify/posthog-custom-pixel.js','utf8');
  const setup=fs.readFileSync('shopify/POSTHOG_PIXEL_SETUP.md','utf8');
  assert.ok(pixel.includes("analytics.subscribe(\"product_viewed\"") || pixel.includes("analytics.subscribe('product_viewed'"));
  assert.ok(pixel.includes('checkout_started'));
  assert.ok(pixel.includes('checkout_completed'));
  assert.ok(pixel.includes('posthog.capture("checkout_completed"') || pixel.includes("posthog.capture('checkout_completed'"));
  assert.equal(pixel.includes("capture('purchase'"),false);
  assert.equal(pixel.includes('checkout.email'),false);
  assert.equal(pixel.includes('shippingAddress'),false);
  assert.equal(pixel.includes('billingAddress'),false);
  assert.ok(pixel.includes('ph_distinct_id'));
  assert.ok(pixel.includes('ph_session_id'));
  assert.ok(pixel.includes('utm_source'));
  assert.ok(pixel.includes('gclid'));
  assert.ok(setup.includes('190152844'));
  assert.ok(setup.includes('Do **not** add another custom pixel'));
  assert.ok(setup.includes('Shopify pixel needs updating'));
});
