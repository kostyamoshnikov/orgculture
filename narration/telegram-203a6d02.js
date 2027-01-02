/* Ж5 / М3. Only reviewed static editions, never user content. */
(() => {
 'use strict';
 const editions={"en": {"source": "Orgculture|Reading, theatre projects and ideas to save for later.|All|Saved · 0|01|Reading|Articles and essays|02|Projects|Performances, events and people|03|MEDIA|Books, tracks and links|04|Recommendations|Selected by the editors|05|Contact|Discuss a project|Open website ↗|Share", "lines": ["Orgculture", "Reading, theatre projects and ideas to save for later.", "All", "Saved · 0", "01. Reading · Articles and essays", "02. Projects · Performances, events and people", "03. MEDIA · Books, tracks and links", "04. Recommendations · Selected by the editors", "05. Contact · Discuss a project", "Open website", "Share"], "f5": "/narration/orgen-f5-a4b61bf7.mp3", "m3": "/narration/orgen-m3-cb2e5921.mp3"}}, kind='telegram';
 const key='read-aloud:voice:v1', get=s=>document.querySelector(s);
 const norm=x=>x.replace(/\s+/gu,' ').trim();
 const label=s=>norm(get(s)?.textContent||'');
 function current(){
  const item=editions[document.documentElement.lang.split('-')[0]];
  if(!item) return;
  if(kind==='telegram'){
   if(!get('#all[aria-pressed=true]')||!get('#empty')?.hidden||label('#msg')||
      get('#rows [aria-pressed=true]')||get('main form,main input,main [contenteditable],main [data-private]'))return;
   const text=['#heading','#intro','#all','#saved'].map(label);
   for(const row of document.querySelectorAll('#rows>li'))text.push(...Array.from(row.querySelectorAll('i,strong,small'),n=>norm(n.textContent)));
   text.push(label('#home'),label('#share'));
   if(text.join('|')!==item.source||label('#brand')!==text[0])return;
  }else if(kind==='home'){
   const page=get('#page');
   if(!page||!['','#home'].includes(location.hash)||!get('#offline')?.hidden||
     page.querySelector('input,textarea,form,[contenteditable],[data-private]')||
     get('#page a[href="https://t.me/orgculture_bot"]')==null) return;
   const body=page.cloneNode(true);
   body.querySelectorAll('svg,details.install,[hidden],[aria-hidden=true]').forEach(n=>n.remove());
   if(norm(body.textContent)!==item.source) return;
  }else if(kind==='draw'){
   const area=get('#people');
   if(!area||area.value.length||!get('#out')?.hidden||!get('#pool')?.hidden||
      !get('#modes button[data-mode="1"][aria-pressed="true"]')||
      label('#error')||label('#sessionError')||!get('#review')?.hidden||
      get('#dialog[open]')||get('body[data-mode]')?.dataset.mode!=='1')return;
   const fields=['.title h1','#modes button span','#heading','#sourceName','#upload span','#example','#summary','#session','#action','#again span'];
   const labels=fields.flatMap(q=>Array.from(document.querySelectorAll(q),n=>norm(n.textContent)));
   labels.splice(7,0,area.placeholder);
   if(labels.join('|')!==item.source)return;
  }else if(kind==='missing'){
   if(!get('#nf-en')||get('#nf-en').hidden||label('#nf-en')!==item.source)return;
  }else if(kind==='lost'){
   if([label('#offline-heading'),label('#offline-hint'),label('#offline-reload')].join(' ')!==item.source)return;
  }else if(kind==='offline'){
   if(label('body>h1')+' '+label('body>p')!==item.source)return;
  }else if(kind==='room'){
   if(Array.from(get('#ks-main').children,x=>norm(x.textContent)).join(' ')!==item.source)return;
  }else return;
  return item;
 }
 let clean=null;
 const styles=`
 dialog.full-audio:not(.pc-copy)>:not(.head):not(.recorded),dialog.pc-copy .recorded,dialog.full-audio:not(.pc-copy) .swap{display:none!important}
 .recorded{font:inherit;line-height:1.55;text-align:left;padding:.3rem 0;max-width:100%;overflow-wrap:anywhere}
 .recorded .select-voice{display:flex;flex-wrap:wrap;gap:.45rem;margin:.75rem 0}
 .recorded .select-voice button{border:1px solid currentColor;border-radius:.65rem;min-height:46px;flex:1 1 8rem;padding:.5rem;font:inherit;font-size:1rem;background:none;color:inherit}
 .recorded .select-voice button[aria-pressed=true]{background:var(--fg,#f5f2ed);color:var(--bg,#161616);font-weight:700}
 .recorded audio{width:100%;display:block;min-height:44px}
 .recorded .msg,.recorded .script{font-size:1rem;line-height:1.55;color:inherit;text-transform:none;letter-spacing:normal}
 .recorded .msg{margin:.65rem 0}
 .recorded summary{display:list-item;cursor:pointer;min-height:44px;font-weight:600}
 .recorded :focus-visible{outline:3px solid currentColor;outline-offset:3px}
 @media(forced-colors:active){.recorded button[aria-pressed=true]{border:3px solid Highlight}}`;
 function mount(box,head,edition,host,own=false){
  if(clean)clean();
  const en=edition===editions.en, t=(ru,eng)=>en?eng:ru;
  const section=document.createElement('section'),style=document.createElement('style');
  section.className='recorded';style.textContent=styles;
  section.innerHTML='<div class="select-voice" role="group"><button type="button" data-id="f5"></button><button type="button" data-id="m3"></button></div><audio controls preload="none"></audio><p class="msg" role="status" aria-atomic="true"></p><details><summary></summary><div class="script"></div></details>';
  const q=s=>section.querySelector(s),audio=q('audio'),msg=q('.msg'),buttons=Array.from(q('.select-voice').children);
  const names={f5:t('Ж5 · Женский','F5 · Female'),m3:t('М3 · Мужской','M3 · Male')};
  let voice='f5',active=true,token=0;
  try{if(localStorage.getItem(key)==='m3')voice='m3'}catch{}
  q('.select-voice').setAttribute('aria-label',t('Голос начитки','Narrator'));
  q('summary').textContent=t('Текст записи','Transcript');
  for(const s of edition.lines){const row=document.createElement('div');row.textContent=s;q('.script').append(row)}
  const fail=()=>{if(active)msg.textContent=t('Не удалось включить запись. Откройте текст ниже.','Recording unavailable. Open the transcript below.')};
  function choose(id,resume=false){
   const version=++token;
   audio.pause();voice=id;
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.id===voice));
   audio.setAttribute('aria-label',t('Слушать страницу. ','Listen to this page. ')+names[id]);
   audio.src=edition[id];audio.load();
   msg.textContent=t('Полная запись. ','Full recording. ')+names[id];
   if(resume)audio.play().catch(()=>{if(version===token)fail()});
  }
  for(const b of buttons){
   const id=b.dataset.id;b.textContent=names[id];
   b.onclick=()=>{if(!active||id===voice)return;
    try{localStorage.setItem(key,id)}catch{}
    choose(id,!audio.paused&&!audio.ended)};
  }
  const stylesRoot=box.getRootNode();
  (stylesRoot===document?document.head:stylesRoot).append(style);
  box.classList.add('full-audio');
  head.after(section);
  const watch=new MutationObserver(check);
  const pause=()=>{if(document.hidden)audio.pause()};
  function check(){
   if(!box.open||!box.isConnected||box.classList.contains('pc-copy')||current()!==edition){
    if(box.open&&!box.classList.contains('pc-copy'))box.close();
    stop()
   }
  }
  function stop(){
   if(!active)return;
   active=false;token++;watch.disconnect();audio.pause();audio.removeAttribute('src');audio.load();
   box.classList.remove('full-audio');section.remove();style.remove();
   window.removeEventListener('pagehide',stop);window.removeEventListener('hashchange',check);
   document.removeEventListener('visibilitychange',pause);document.removeEventListener('input',check,true);
   box.removeEventListener('close',stop);if(own)box.remove();
   if(clean===stop)clean=null;
  }
  clean=stop;
  audio.onerror=fail;
  audio.onplay=()=>{check();if(active)msg.textContent=t('Звучит ','Playing ')+names[voice]};
  audio.onpause=()=>{if(active&&!audio.ended&&!audio.error)msg.textContent=t('Пауза. ','Paused. ')+names[voice]};
  audio.onended=()=>{msg.textContent=t('Чтение завершено','Reading complete')};
  box.addEventListener('close',stop);
  window.addEventListener('pagehide',stop);window.addEventListener('hashchange',check);
  document.addEventListener('visibilitychange',pause);document.addEventListener('input',check,true);
  watch.observe(box,{attributes:true,attributeFilter:['open']});
  watch.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  const body=get(kind==='home'?'#page':kind==='missing'?'#nf-wrap':kind==='room'?'#ks-main':'main')||document.body;
  watch.observe(body,{subtree:true,characterData:true,childList:true,attributes:true,attributeFilter:['hidden','aria-pressed','placeholder']});
  if(host?.shadowRoot)watch.observe(host.shadowRoot,{childList:true});
  choose(voice);
  q('[data-id='+voice+']').focus({preventScroll:true});
 }
 function init(){
  const host=get('page-narrator');
  if(host?.shadowRoot){
   host.shadowRoot.addEventListener('click',e=>{
    if(!e.target.closest?.('.opener'))return;
    const box=host.shadowRoot.querySelector('dialog'),head=box?.querySelector('.head');
    queueMicrotask(()=>{
     const edition=current();
     if(edition&&head&&box.open&&!box.classList.contains('pc-copy')&&host.lang===document.documentElement.lang)mount(box,head,edition,host)
    });
   });
  }else if(kind==='room'){
   const acc=get('.ks-access');
   acc?.addEventListener('click',()=>{
    const edition=current(),box=get('dialog.ks-ui[open]'),rate=box?.querySelector('#ks-rate');
    if(!edition||!rate)return;
    const head=box.querySelector('.ks-head'),start=box.querySelector('.ks-primary');
    if(!head||!start)return;
    const hr=box.querySelector('hr');
    for(let n=start.parentElement;n&&n!==hr;n=n.nextElementSibling)n.hidden=true;
    mount(box,head,edition,null);box.classList.remove("full-audio");
   });
  }else if((kind==='lost'||kind==='offline')&&current()){
   const trigger=document.createElement('button');trigger.type='button';trigger.textContent='Listen to this page';
   trigger.style.cssText='color:inherit;background:transparent;border:1px solid currentColor;border-radius:20px;min-height:44px;padding:.5rem 1rem;margin:1rem auto;font:inherit';
   trigger.setAttribute('aria-haspopup','dialog');
   get('h1').before(trigger);
   trigger.onclick=()=>{
    const edition=current();if(!edition)return;
    const box=document.createElement('dialog');
    box.setAttribute('aria-label','Read aloud');box.style.cssText='background:#181818;color:white;border:1px solid;padding:18px;border-radius:14px;margin:auto;width:min(92vw,26rem)';
    box.innerHTML='<div class="head"><button type="button" style="min-height:44px;padding:.5rem 1rem">Close</button></div>';
    document.body.append(box);box.querySelector('button').onclick=()=>box.close();box.showModal();
    mount(box,box.firstChild,edition,null,true)
   };
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
