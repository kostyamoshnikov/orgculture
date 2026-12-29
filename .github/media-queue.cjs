'use strict';
// Run from the checkout. Every browser request is intercepted, including API calls.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const origin='https://orgculture.ru';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type,X-Orgculture-Session','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true});
 try {
  for (const lang of ['ru','en']) {
   const en=lang==='en',prefix=origin+(en?'/en/':'/');
   const page=await browser.newPage({viewport:{width:en?390:360,height:800},serviceWorkers:'block'});
   page.setDefaultTimeout(4500);
   const errors=[],posts=[];
   let ready=false,status=null,failed=true,approved=false;
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{localStorage.ok_token='visitor';sessionStorage['orgculture-cms-session-v1']='owner'});
   await page.route('**/*',async route=>{
     const req=route.request(),url=new URL(req.url());
     if(url.origin===origin && req.method()==='GET'){
       const file=path.join(root,url.pathname+(url.pathname.endsWith('/')?'index.html':''));
       if(file.startsWith(root+path.sep)&&fs.existsSync(file))return route.fulfill({path:file});
       if(url.pathname==='/assets/catalog.json')return route.fulfill({json:{items:[]}});
       return route.abort();
     }
     if(url.hostname!=='functions.yandexcloud.net')return route.abort();
     if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
     const r=url.searchParams.get('r'),body=req.postDataJSON();
     if(body)posts.push({r,body,session:req.headers()['x-orgculture-session']});
     if(r==='media.request'&&failed){failed=false;return route.fulfill({headers,status:503,json:{error:'unavailable'}})}
     if(r==='account.media-request')status='new';
     if(r==='admin.media-decision')approved=true;
     const data={
      'health':!ready?{ok:true,version:121}:{ok:true,mediaRequests:true,requestBots:{info:true,media:false}},'media.request':{ok:true},'account.me':{user:{email:'qa@example.org',favorites:[]},orders:[]},
      'account.media-guest':{active:false},'account.media-request':{status},'account.media-status':{status},
      'account.media-join':{active:true,kind:'guest'},'cms.session.info':{staff:{role:'owner',id:'qa'}},
      'cms.capabilities':{mode:'drafts_only'},'admin.media-decision':{ok:true},'admin.media-mail':{ok:true},
      'admin.media-queue':{items:[{id:'r1',revision:1,status:approved?'approved':'new',lang,
        sources:['account','web'],email:'qa@example.org',history:[],created:'2026-12-27T00:00:00Z'}]},
      'admin.overview':{counts:{},attention:[],income:{}},'admin.leads':{leads:[]},'admin.clients':{clients:[]},
      'admin.orders':{orders:[]},'admin.pdlog':{rows:[]},'admin.stats':{from:'2026-12-27',to:'2026-12-27',total:{}}
     };
     return route.fulfill({headers,json:data[r]||{ok:true}});
   });
   const q=s=>page.locator(s);
   const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.goto(prefix+'media/');
   const old = page.waitForResponse(response=>new URL(response.url()).searchParams.get('r')==='health');
   await q('[data-invite]').first().click();
   await (await old).finished();
   await q('dialog a[href^="mailto:"]').waitFor();
   assert.ok(await q('#invite-form').isHidden());
   assert.ok(await q('.invite-options').isHidden());
   assert.equal(posts.length,0);
   await page.goto(origin+'/admin/#invitations');
   await q('#adm-app').waitFor();
   assert.ok(await q('#adm-tabs a[href="#invitations"]').isHidden());
   assert.equal(await q('.mq-card').count(),0);
   ready=true;
   await page.goto(prefix+'media/');
   assert.equal(await q('[data-invite]').count(),2);
   await q('[data-invite]').first().click();
   await q('#invite-contact').waitFor();
   assert.equal(await q('[data-bot="media"]').isVisible(),false);
   assert.equal(await q('[data-bot="info"]').isVisible(),true);
   await q('#invite-contact').fill('qa@example.org');
   await q('#invite-form button').click();assert.equal(posts.length,0);
   await q('#invite-consent').check();
   await q('#invite-form button').click();
   await page.getByText(en?/could not confirm receipt/i:/Не удалось подтвердить/).waitFor();
   assert.equal(await q('#invite-contact').inputValue(),'qa@example.org');
   await q('#invite-form').evaluate(f=>{f.requestSubmit();f.requestSubmit()});
   await page.getByText(en?/Request received/:/Заявка получена/).waitFor();
   assert.equal(posts.length,2);
   assert.deepEqual(posts[1],{r:'media.request',body:{contact:'qa@example.org',consent:true,lang},session:undefined});
   assert.equal(await q('dialog a[href$="media_request_'+lang+'"]').count(),2);
   await fit();
   await page.goto(prefix+'account/dashboard/#media');
   await q('#media-apply input').check();
   await q('#media-apply button').click();
   await q('#media-progress').filter({hasText:en?/received/:/получена/}).waitFor();
   assert.deepEqual(posts.at(-1),{r:'account.media-request',body:{lang,consent:true},session:'visitor'});
   status='approved'; await q('#media-refresh').click();
   await q('#media-progress').filter({hasText:en?/approved/:/одобрена/}).waitFor();
   assert.ok(await q('#media-pass').isHidden());
   await q('#media-invite summary').click();
   await q('#media-code').fill('A'.repeat(20));await q('#media-confirm').click();
   await q('#media-pass').waitFor();assert.ok(await q('#media-request').isHidden());
   assert.equal(posts.at(-1).r,'account.media-join');
   await fit();
   await page.goto(origin+'/admin/#invitations');
   await q('.mq-card').waitFor();
   if(en)await q('#mq-lang').click();
   await q('#mq-search').fill('missing');assert.equal(await q('.mq-card').count(),0);
   await q('#mq-search').fill('qa@');
   const approve=page.getByRole('button',{name:en?'Approve':'Одобрить',exact:true});
   page.once('dialog',d=>d.dismiss());await approve.click();assert.equal(approved,false);
   page.once('dialog',d=>d.accept());await approve.click();
   await page.getByRole('button',{name:en?'Mark as sent':'Отметить отправленной'}).waitFor();
   assert.deepEqual(posts.at(-1),{r:'admin.media-decision',body:{id:'r1',revision:1,action:'approved',confirmed:true},session:'owner'});
   await fit();
   await q('#mq-mail-title').click();
   await q('#mq-email').fill('qa@example.org');
   await q('#mq-mail-lang').selectOption(lang);
   page.once('dialog',d=>d.accept());
   await q('#mq-add').click();
   await q('#mq-mail-form').waitFor({state:'hidden'});
   assert.deepEqual(posts.at(-1),{r:'admin.media-mail',body:{contact:'qa@example.org',lang,confirmed:true},session:'owner'});
   await q('#adm-logout').click();
   assert.equal(await q('#mq-list').textContent(),'');
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(lang,'OK · v121 email fallback, hidden queue, site, retry, consent, dashboard, code, review, confirmation, logout');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
