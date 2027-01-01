const {test}=require('node:test'); const assert=require('node:assert/strict'); const vm=require('node:vm'); const fs=require('node:fs');
for(const [folder,file,site] of [['wen', 'assets/js/main.js', 'whiteeaglenutrition.com']]) {
 const source=fs.readFileSync(file,'utf8').split('/* Shopify referral attribution:')[1];
 const code='/* Shopify referral attribution:'+source;
 function run(opts={}) {
  let handler;
  const events=[];
  const store=opts.store||{};
  const sessionStorage={
   getItem:(key)=>Object.prototype.hasOwnProperty.call(store,key)?store[key]:null,
   setItem:(key,value)=>{store[key]=String(value);}
  };
  const href=opts.href||`https://${site}/shop?email=private`;
  const w={posthog:{has_opted_out_capturing:()=>!!opts.optOut,capture:(...x)=>events.push(x)},sessionStorage};
  const c={window:w,location:{hostname:opts.host||site,href,pathname:'/shop'},navigator:opts.nav||{},document:{addEventListener:(name,fn)=>{handler=fn}},URL,sessionStorage};
  vm.runInNewContext(code,c);
  return {c,events,store,click:(href,extra={})=>{const link={href};handler?.({target:{closest:()=>link},...extra});return link.href}};
 }
 test(`${folder}: referral preserves variant and records click, never purchase`,()=>{const r=run();const u=new URL(r.click('https://whiteeaglenutrition.myshopify.com/cart/123:2?variant=789'));assert.equal(u.pathname,'/cart/123:2');assert.equal(u.searchParams.get('variant'),'789');assert.equal(u.searchParams.get('utm_source'),site);assert.equal(u.searchParams.get('email'),null);assert.equal(r.events.length,1);assert.equal(r.events[0][0],'shopify_click');assert.equal(JSON.stringify(r.events).includes('private'),false)});
 test(`${folder}: existing UTMs preserved`,()=>{const r=run();assert.equal(new URL(r.click('https://whiteeaglenutrition.myshopify.com/products/a?utm_source=partner&utm_medium=email')).searchParams.get('utm_source'),'partner')});
 test(`${folder}: privacy and preview suppress`,()=>{for(const o of [{optOut:true},{nav:{globalPrivacyControl:true}},{nav:{doNotTrack:'1'}},{host:'preview.vercel.app'}]){const r=run(o);const s='https://whiteeaglenutrition.myshopify.com/products/a';assert.equal(r.click(s),s);assert.equal(r.events.length,0)}});
 test(`${folder}: invalid destinations and prevented events ignored`,()=>{const r=run();for(const s of ['https://evil.myshopify.com/a','javascript:alert(1)','https://whiteeaglenutrition.myshopify.com.evil.test/a','https://user:pass@whiteeaglenutrition.myshopify.com/a'])assert.equal(r.click(s),s);r.click('https://whiteeaglenutrition.myshopify.com/a',{defaultPrevented:true});assert.equal(r.events.length,0)});
 test(`${folder}: duplicate initialization is harmless`,()=>{const r=run();vm.runInNewContext(code,r.c);r.click('https://whiteeaglenutrition.myshopify.com/a');assert.equal(r.events.length,1)});
 test(`${folder}: Google Ads click IDs copy from the landing URL`,()=>{
  const r=run({href:`https://${site}/products/free-bsfl-sample?gclid=TeStClick&gbraid=GbRaid1&wbraid=WbRaid1&utm_source=google&email=private`});
  const u=new URL(r.click('https://whiteeaglenutrition.myshopify.com/cart/123:1'));
  assert.equal(u.searchParams.get('gclid'),'TeStClick');
  assert.equal(u.searchParams.get('gbraid'),'GbRaid1');
  assert.equal(u.searchParams.get('wbraid'),'WbRaid1');
  assert.equal(u.searchParams.get('utm_source'),'google');
  assert.equal(u.searchParams.get('utm_medium'),'referral');
  assert.equal(u.searchParams.get('email'),null);
  assert.equal(JSON.stringify(r.events).includes('TeStClick'),false);
 });
 test(`${folder}: stored Google Ads click IDs survive later pages`,()=>{
  const store={};
  run({href:`https://${site}/?gclid=PersistedClick`,store});
  const later=run({href:`https://${site}/products/free-bsfl-sample`,store});
  const u=new URL(later.click('https://whiteeaglenutrition.myshopify.com/cart/123:1?utm_campaign=holiday_stocking_2026'));
  assert.equal(u.searchParams.get('gclid'),'PersistedClick');
  assert.equal(u.searchParams.get('utm_campaign'),'holiday_stocking_2026');
  assert.equal(u.searchParams.get('utm_source'),site);
 });
 test(`${folder}: selling plan query stays on subscription checkout links`,()=>{
  const r=run({href:`https://${site}/products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl?utm_source=facebook&utm_medium=paid&gclid=KeepPlan`});
  const u=new URL(r.click('https://whiteeaglenutrition.myshopify.com/cart/add?id=46258125504652&quantity=1&selling_plan=3870621836&return_to=%2Fcheckout%3Fskip_shop_pay%3Dtrue'));
  assert.equal(u.searchParams.get('selling_plan'),'3870621836');
  assert.equal(u.searchParams.get('id'),'46258125504652');
  assert.equal(u.pathname,'/cart/add');
  assert.equal(u.searchParams.get('utm_source'),'facebook');
  assert.equal(u.searchParams.get('gclid'),'KeepPlan');
 });
 test(`${folder}: inbound campaign UTMs copy onto Shopify links`,()=>{
  const r=run({href:`https://${site}/products/2lb-bag-of-whole-dried-black-soldier-fly-larvae-bsfl?utm_source=google&utm_medium=cpc&utm_campaign=bsfl_bags&gclid=ClickKeep`});
  const u=new URL(r.click('https://whiteeaglenutrition.myshopify.com/cart/123:1'));
  assert.equal(u.searchParams.get('utm_source'),'google');
  assert.equal(u.searchParams.get('utm_medium'),'cpc');
  assert.equal(u.searchParams.get('utm_campaign'),'bsfl_bags');
  assert.equal(u.searchParams.get('gclid'),'ClickKeep');
  assert.equal(u.searchParams.get('attributes[utm_source]'),'google');
 });
 test(`${folder}: existing destination click IDs and campaign UTMs stay intact`,()=>{
  const r=run({href:`https://${site}/?gclid=IncomingClick`});
  const u=new URL(r.click('https://whiteeaglenutrition.myshopify.com/products/a?gclid=AlreadySet&utm_source=partner&utm_medium=email'));
  assert.equal(u.searchParams.get('gclid'),'AlreadySet');
  assert.equal(u.searchParams.get('utm_source'),'partner');
  assert.equal(u.searchParams.get('utm_medium'),'email');
 });
 test(`${folder}: a later campaign replaces earlier UTM fields`,()=>{
  const store={};
  run({href:`https://${site}/?utm_source=google&utm_medium=cpc&utm_campaign=first_wave`,store});
  const later=run({href:`https://${site}/products/free-bsfl-sample?utm_source=newsletter`,store});
  const u=new URL(later.click('https://whiteeaglenutrition.myshopify.com/cart/123:1'));
  assert.equal(u.searchParams.get('utm_source'),'newsletter');
  assert.equal(u.searchParams.get('utm_medium'),'referral');
  assert.equal(u.searchParams.get('utm_campaign'),null);
  assert.equal(JSON.parse(store.wen_campaign_params).utm_campaign,undefined);
 });
 test(`${folder}: privacy mode does not persist or copy click IDs`,()=>{
  const store={};
  const r=run({href:`https://${site}/?gclid=SecretClick`,store,nav:{globalPrivacyControl:true}});
  const s='https://whiteeaglenutrition.myshopify.com/products/a';
  assert.equal(r.click(s),s);
  assert.equal(store.wen_google_ads_click_ids,undefined);
 });
}
