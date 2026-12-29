'use strict';
// Browser regression tests against the checkout on disk. No network passthrough.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {checkServicePreviews,fits}=require('./journeys.cjs');
const base='https://orgculture.ru';
const root=path.resolve(__dirname,'..');
const invoice='OK-2026-0042';
const sample={id:invoice,title:'QA · Website analytics',status:'awaiting_payment',amount:5432,payer:{type:'person'},test:true};
const cors={'access-control-allow-origin':base,'access-control-allow-methods':'GET,POST,OPTIONS',
 'access-control-allow-headers':'content-type,x-orgculture-session'};
async function localPage(browser,width,height){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const state={ctx,errors:[],calls:[],ready:width!==360,status:()=>({order:sample,canPay:true})};
 await ctx.route('**/*',r=>{
  const req=r.request(),u=new URL(req.url()),route=u.searchParams.get('r'),method=req.method();
  function block(){
   state.errors.push([method,u.origin,u.pathname,route]);
   return r.abort();
  }
  if(u.origin===base&&method==='GET'){
   if(req.resourceType()==='image')return r.fulfill({status:204});
   if(u.pathname==='/assets/catalog.json')return r.fulfill({json:{items:[]}});
   const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
   if(file.startsWith(root+path.sep)&&fs.existsSync(file))return r.fulfill({path:file});
  }
  if(u.hostname==='media-orgculture.devotedsnipe8.chatgpt.site'&&u.pathname==='/api/edition'&&method==='GET')
   return r.fulfill({headers:cors,json:{copy:[]}});
  if(u.origin!=='https://functions.yandexcloud.net'||req.isNavigationRequest())return block();
  if(method==='OPTIONS')return r.fulfill({status:204,headers:cors});
  const answer=(json,status=200)=>r.fulfill({status,headers:cors,json});
  if(route==='health'&&method==='GET')return answer({ok:true,payments:state.ready,leadReceipt:1});
  if(route==='pay.status'&&method==='POST'){
   const body=req.postDataJSON();
   state.calls.push({body,session:req.headers()['x-orgculture-session']});
   const data=state.status();
   if(data==='offline')return r.abort();
   return answer(data,data.error==='auth_required'?401:data.error?404:200);
  }
  if(route==='account.login'&&method==='POST'&&state.login)return answer({token:'local-session'});
  if(route==='account.me'&&method==='GET')return answer({user:{email:'qa@example.invalid',favorites:[]},orders:[sample]});
  if(route==='account.media-guest'&&method==='GET')return answer({active:false});
  if(route==='account.media-status'&&method==='GET')return answer({status:null});
  return block();
 });
 const page=state.page=await ctx.newPage();
 page.on('pageerror',e=>state.errors.push(e.message));
 page.setDefaultTimeout(10000);
 return state;
}

async function run(browser,width,height,prefix){
 const state=await localPage(browser,width,height);
 const {page:p,ctx,errors,calls}=state;
 const q=s=>p.locator(s), to=url=>p.goto(base+prefix+url);
 const other=prefix==='/'?'/en/':'/';
 const route='pay/order/?id='+invoice, ref='oc.order.'+invoice;
 const stored=()=>p.evaluate(k=>sessionStorage.getItem(k),ref);
 const hidden=async()=>assert.ok(await q('#order-pay').isHidden());
 const layout=()=>fits(p,'#order-h,#order-status,#order-status a,#order-card,.ok-kv dd,#order-pay,#op-submit');
 async function switchLang(){
  await q('label.burger').tap();
  await q('nav.mobile-nav .lang-switch').tap();
 }
 try{
  await to('pay/');
  await checkServicePreviews(p,prefix,true);
  assert.equal(calls.length,0);
  await to('pay/?service=unknown');
  assert.ok(await q('#checkout').isHidden());
  await to('pay/?service=smm');
  await q('#checkout').waitFor();
  if(state.ready)await q('#co-orders a').waitFor();
  else assert.ok(await q('#co-orders').isHidden());
  await switchLang();
  await p.waitForURL(base+other+'pay/?service=smm');
  await q('#checkout').waitFor();
  assert.equal(await q('#pay-smm').getAttribute('aria-expanded'),'true');
  await q('#co-brief').tap();
  await q('#brief-package').waitFor();
  assert.ok(await q('#tg-widget').isHidden());
  await switchLang();
  await p.waitForURL(base+prefix+'contacts/?service=smm#brief-form');
  await q('#brief-package').waitFor();
  assert.equal(calls.length,0);

  for(const invalid of ['bad#k=bad-link',invoice+'&id='+invoice+'&k=bad-link']){
   await to('pay/order/?id='+invalid);
   await q('#order-status.is-error').waitFor();
   assert.equal(p.url(),base+prefix+'pay/order/');
   await hidden();
  }
  assert.equal(calls.length,0);
  state.status=()=>({order:{...sample,key:'renewed'},canPay:true});
  await to(route+'#k=original');
  await q('#op-submit').waitFor();
  assert.deepEqual(calls.at(-1).body,{id:invoice,k:'original'});
  assert.equal(p.url(),base+prefix+route);
  assert.equal(await stored(),'renewed');
  assert.ok((await q('#op-submit').innerText()).replace(/\D/g,'').includes('5432'));
  assert.equal(await q('#op-offer:checked,#op-pd:checked').count(),0);
  await layout();
  assert.ok(await q('#tg-widget').isHidden());
  await p.reload();
  await q('#op-submit').waitFor();
  assert.deepEqual(calls.at(-1).body,{id:invoice,k:'renewed'});
  await switchLang();
  await p.waitForURL(base+other+route);
  await q('#op-submit').waitFor();
  assert.deepEqual(calls.at(-1).body,{id:invoice,k:'renewed'});
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('renewed')),false);
  await layout();
  state.status=()=> 'offline';
  await to(route);
  await q('#order-status.is-error').waitFor();
  await hidden();
  assert.equal(await stored(),'renewed');
  state.status=()=>({error:'order_not_found'});
  await p.reload();
  await q('#order-status a').waitFor();
  await hidden();
  assert.equal(await stored(),null);
  await q('#order-status a').tap();
  await q('#ok-auth').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('next'),prefix+route);
  await switchLang();
  await q('#ok-auth').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('next'),other+route);
  state.status=()=>({order:sample,canPay:true});
  state.login=true;
  await q('#login-email').fill('qa@example.invalid');
  await q('#login-password').fill('local-fixture');
  await q('#pane-login button[type=submit]').tap();
  await p.waitForURL(base+other+route);
  await q('#op-submit').waitFor();
  assert.deepEqual(calls.at(-1),{body:{id:invoice},session:'local-session'});
  await to('account/dashboard/#orders');
  const link=q('#orders-list a').first();
  await link.evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}));
  await link.tap();
  await p.waitForURL(base+prefix+route);
  await q('#op-submit').waitFor();
  await layout();
  state.status=()=>({error:'auth_required'});
  await p.reload();
  await q('#order-status a').waitFor();
  await hidden();
  await to('account/dashboard/#orders');
  await q('#ok-auth').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('next'),prefix+'account/dashboard/#orders');
  await switchLang();
  await q('#ok-auth').waitFor();
  assert.equal(new URL(p.url()).searchParams.get('next'),other+'account/dashboard/#orders');
  for(const [fields,canPay] of [[{status:'paid'},true],[{status:'refunded'},true],[{status:'canceled'},true],
   [{payer:{type:'business'}},true],[{amount:0},true],[{amount:2.1},true],[{},false]]){
   state.status=()=>({order:{...sample,...fields},canPay});
   await to(route);
   await q('#order-card').waitFor();
   await hidden();
   await layout();
  }
  state.status=()=>({order:{...sample,id:'OK-2026-0043'},canPay:true});
  await to(route);
  await q('#order-status.is-error').waitFor();
  await hidden();
  assert.ok(await q('#order-card').isHidden());
  await pending(p,state,to,route);
  console.log(width,height,prefix,'orders OK, status fixtures:',calls.length);
 }finally{
  await ctx.close();
  assert.deepEqual(errors,[]);
 }
}
async function pending(p,state,to,route){
 // Accelerate only the status timer. All responses still pass through the browser.
 await p.addInitScript(()=>{
  const original=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>original(fn,ms===3000?25:ms,...args);
 });
 let polls=0;
 state.status=()=>({order:{...sample,key:'second'},canPay:true,
  payment:{status:'pending'}});
 const start=state.calls.length;
 await to(route+'&k=first');
 await p.getByText(/не платите повторно|do not pay again/i).waitFor();
 assert.equal(state.calls.length-start,21);
 assert.ok(state.calls.slice(start+1).every(c=>c.body.k==='second'));
 assert.ok(await p.locator('#order-pay').isHidden());
 state.status=()=>++polls===1?{order:sample,canPay:false,payment:{status:'pending'}}:
  {order:{...sample,status:'paid'},canPay:true};
 await p.reload();
 await p.locator('#order-card h2').waitFor();
 assert.equal(polls,2);
 assert.ok(await p.locator('#order-pay').isHidden());
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--host-resolver-rules=MAP * ~NOTFOUND'],headless:true});
 try{
  for(const [width,height] of [[390,844],[430,932],[568,320],[320,568],[360,800]]){
   console.log('Testing',width,height);
   const tests=await Promise.allSettled(['/','/en/'].map(prefix=>run(browser,width,height,prefix)));
   for(const t of tests)if(t.status==='rejected'){console.error(width,t.reason);process.exitCode=1}

  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
