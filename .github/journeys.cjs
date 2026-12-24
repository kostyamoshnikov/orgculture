const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const host='orgculture.ru', base='https://'+host;
const oc=host==='orgculture.ru', ka=host==='katya-abdulova.ru';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});
 try {
  for(const lang of ['ru','en']){
   const en=lang==='en',prefix=en?'/en/':'/';
   const page=await browser.newPage({viewport:{width:en?390:360,height:800},serviceWorkers:'block'});
   let metrics=false,posts=0;
   await page.route('**/*',async r=>{
    const req=r.request(),url=new URL(req.url());
    if(url.hostname==='mc.yandex.ru'){metrics=true;return r.abort()}
    if(req.method()==='POST'&&url.pathname==='/api/public-brief'){
      posts++;
      const data=JSON.parse(req.postData());
      return r.fulfill({status:201,headers:{'Access-Control-Allow-Origin':base},json:{ok:true,id:'web-'+data.id,duplicate:false}})
    }
    if(!['GET','HEAD','OPTIONS'].includes(req.method()))return r.abort();
    return r.continue()
   });
   const q=s=>page.locator(s);
   async function load(path){
     console.log(lang,base+prefix+path);
     const res=await page.goto(base+prefix+path,{waitUntil:'domcontentloaded',timeout:30000});
     assert.equal(res.status(),200);
     assert.equal(await q('html').getAttribute('lang'),lang);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   }
   await load('');
   if(oc){
     await load('recommendations/');
     const visible=q('[data-culture-card]:not([hidden])');
     assert.equal(await visible.count(),30);
     await q('[name="category"]').selectOption('books');
     assert.equal(await visible.count(),6);
     await q('[data-culture-filters] [type=reset]').evaluate(b=>b.click());
     await page.waitForFunction(()=>document.querySelectorAll('[data-culture-card]:not([hidden])').length===30);
     await load('texts/');
     await q('#text-search').fill(en?'Currentzis':'Курентзис');
     await page.waitForFunction(()=>{const a=[...document.querySelectorAll('#texts-grid a.card')];const n=a.filter(x=>x.offsetWidth>0).length;return n>0&&n<a.length});
     await load('pay/');
     assert.equal(await q('[data-quote]').count(),5);
     assert.equal(await q('[data-pay]:visible').count(),0);
     await q('[data-quote=site]').evaluate(a=>a.click());
     await page.waitForURL('**/contacts/?service=site#brief-form');
     assert.ok(await q('#brief-project').inputValue());
     await q('#brief-task').fill('QA');await q('#brief-contact').fill('qa@example.invalid');
     await q('#brief-consent').evaluate(a=>a.click());
     await q('#brief-submit').evaluate(a=>a.click());
     assert.match(await q('#brief-ready').inputValue(),/qa@example.invalid/);
   } else {
     const api='https://.devotedsnipe8.chatgpt.site/api/public-brief';
     const status=await page.evaluate(async url=>{const r=await fetch(url,{credentials:'omit',redirect:'error'});return r.json()},api);
     assert.equal(status.site,host);assert.equal(status.ready,true);
     if(ka){
       assert.equal(await q('[data-cinema]').getAttribute('data-postponed'),'true');
       assert.equal(await q('[data-ticket]').count(),0);
       await q('#message').fill('QA');
       await q('.letter-buttons button:not(#copy-letter)').evaluate(a=>a.click());
     }else{
       await q('.hero .controls button').last().evaluate(a=>a.click());
       await page.waitForFunction(()=>document.querySelector('.hero .progress span')?.textContent==='02');
       await q('.email a').evaluate(a=>a.click());
     }
     const form=q('dialog[open] form');
     await form.locator('textarea').fill('QA');
     await form.locator('input[type=email]').fill('qa@example.invalid');
     await form.locator('input[type=checkbox]').check();
     await form.evaluate(f=>{f.requestSubmit();f.requestSubmit()});
     await form.getByText(/web-[a-f0-9-]{36}/).waitFor();
     assert.equal(posts,1);
     if(ka){await load('mini/');assert.equal(await q('[data-ticket]').count(),0)}
     await load('dokumenty/cookies/');
     assert.equal(metrics,false);
     assert.equal(await q('[data-analytics-choice]').count(),1);
   }
   await page.close();
   console.log(lang,'OK');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
