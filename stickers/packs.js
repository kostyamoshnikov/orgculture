'use strict';
const API='https://orgculture-replika.devotedsnipe8.chatgpt.site';
const telegram=new URLSearchParams(location.hash.slice(1)).get('tgWebAppData')||'';
const nativeShell=()=>!!(window.ReplikaAndroid||window.webkit?.messageHandlers?.replika);
let database,groups=[],active,pack=[],locked=false;
const timeId=()=>Date.now()+'-'+Math.random().toString(36).slice(2);
function db(){if(database)return database;
 return database=new Promise((resolve,reject)=>{let r=indexedDB.open('orgculture-replika',1);
 r.onupgradeneeded=()=>{r.result.createObjectStore('sets',{keyPath:'id'});r.result.createObjectStore('items',{keyPath:'id'}).createIndex('group','group')};
 r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
}
async function run(stores,fn){let d=await db();return new Promise((ok,no)=>{let tx=d.transaction(stores,'readwrite'),a=fn(...stores.map(k=>tx.objectStore(k)));tx.oncomplete=()=>ok(a?.result);tx.onabort=tx.onerror=()=>no(tx.error)})}
async function refresh(){
 groups=await run(['sets'],s=>s.getAll());if(!groups.length){let first={id:'first',title:t('first')};await run(['sets'],s=>s.put(first));groups=[first]}
 if(!active)try{active=localStorage.getItem('rep-set')}catch{}
 if(!groups.some(g=>g.id===active))active=groups[0].id;
 try{localStorage.setItem('rep-set',active)}catch{}
 pack=await run(['items'],s=>s.index('group').getAll(active));$('count').textContent=pack.length
}
let inception=refresh().catch(()=>{});
function androidLink(){let a=el('a','',lang?'Android · Download APK':'Android · Скачать APK');a.href='https://orgculture.ru/stickers/Replika-1.0.apk';a.download='Replika-1.0.apk';return a}
function manual(){let p=note(t('manual')+' '),a=el('a','','@Stickers');a.href='https://t.me/Stickers';a.target='_blank';a.rel='noopener noreferrer';p.append(a,' '+t('manual2'));return p}
function media(src,cl){let i=el('img',cl);i.src=src;i.alt=t('name');return i}
function bytes(url){return Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))}
function ext(data){return data.startsWith('data:image/webp')?'webp':'png'}
function asBlob(data){return new Blob([bytes(data)],{type:'image/'+ext(data)})}
function packData(c){
 for(let q of [.96,.86,.72]){let d=c.toDataURL('image/webp',q);if(d.length<698990)return d;if(ext(d)==='png')break}
 let tmp=copy(c),g=ctx(tmp),im=g.getImageData(0,0,512,512);
 for(let shift of [2,3,4,5,6]){let a=im.data;for(let i=0;i<a.length;i+=4){for(let j=i;j<i+3;j++)a[j]=Math.round(a[j]/(1<<shift))*(1<<shift);if(shift>=4)a[i+3]=Math.round(a[i+3]/8)*8}g.putImageData(im,0,0);let d=tmp.toDataURL();if(d.length<698990)return d}
 return null
}
function snapshotItem(){if(!visible()){toast(t('blank'));return}let data=packData($('art'));if(!data){toast(t('limit'));return}return {id:timeId(),data,emoji:state.emoji}}
async function insert(item){
 if(locked)return;locked=true;
 try{await inception;await refresh();if(pack.some(a=>a.data===item.data&&a.emoji===item.emoji)){toast(t('duplicate'));return}
 if(pack.length>=20){toast(t('full'));return}let entry={...item,id:timeId(),group:active};await run(['items'],s=>s.put(entry));await refresh();toast(t('saved')+' · '+current().title)}
 catch{toast(t('storeFail'))}finally{locked=false}
}
const current=()=>groups.find(g=>g.id===active);
function safe(f){return async()=>{try{await f()}catch{toast(t('storeFail'))}}}
function confirmDo(message,f){show(message,btn(t('remove'),safe(f),'filled'),btn(t('cancel'),library))}
function titleDialog(old){
 let inp=el('input');inp.type='text';inp.placeholder=t('title');aria(inp,t('title'));inp.maxLength=50;inp.value=old?.title||'';
 let ok=btn(old?t('save'):t('create'),safe(async()=>{let title=inp.value.trim();if(!title||groups.some(g=>g.title===title&&g.id!==old?.id))return toast(t('tooMany'));
 let item={id:old?.id||timeId(),title};await run(['sets'],s=>s.put(item));active=item.id;await library()}),'filled');
 inp.onkeydown=e=>{if(e.key==='Enter')ok.click()};show(old?t('rename'):t('newpack'),inp,ok,btn(t('cancel'),library));inp.focus()
}
async function library(){
 try{await inception;await refresh()}catch{return toast(t('storeFail'))}
 let select=el('select');aria(select,t('packs'));for(let g of groups){let o=el('option','',g.title);o.value=g.id;select.append(o)}select.value=active;select.onchange=()=>{active=select.value;library()};
 let actions=el('div','chips');actions.append(btn(t('newpack'),()=>titleDialog(),'chip'),btn(t('rename'),()=>titleDialog(current()),'chip'));
 if(groups.length>1||pack.length)actions.append(btn(t('remove'),()=>confirmDo(t('deletePack'),async()=>{await run(['sets','items'],(s,i)=>{s.delete(active);for(let a of pack)i.delete(a.id)});await library()}),'chip'));
 let items=el('div','tiles');for(let item of pack){let b=btn('',()=>exportSheet(item,true),'');b.append(media(item.data));aria(b,item.emoji);items.append(b)}
 show(t('packs')+' · '+pack.length,select,actions,...(pack.length?[items,...telegramButtons(pack,true),btn(t('zip'),()=>downloadZip(pack))]:[note(t('nopack'))]),btn(t('back'),hide));
}
function toNative(action,items){
 let msg=JSON.stringify({action,items:items.map(x=>({emoji:x.emoji||'❤️',data:x.data}))});
 if(window.ReplikaAndroid)window.ReplikaAndroid.handle(msg);
 else window.webkit.messageHandlers.replika.postMessage(msg)
}
window.repNotice=k=>toast(t(k));
function telegramButtons(items,isPack){
 if(nativeShell())return [btn(t('tg'),()=>toNative('telegram',items),'filled')];
 if(!telegram)return [];
 return [btn(t(isPack?'tg':'send'),()=>{if(isPack)show(t('tg'),note(t('publish')),btn(t('tg'),e=>send(items,'pack',e.target),'filled'),btn(t('cancel'),library));else send(items,'send')},'filled')]
}
async function send(items,op,b){
 if(locked)return;locked=true;if(b)b.disabled=true;toast(t('work'));
 try{
   let r=await fetch(API+'/api/'+op,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify({init:telegram,title:current()?.title||t('first'),items:items.map(a=>({emoji:a.emoji,data:a.data}))})});
   if(!r.ok)throw Error();let result=await r.json();if(!result.ok)throw Error();
   if(op==='pack'&&/^[a-zA-Z0-9_]{1,64}$/.test(result.name)){let a=el('a','save',t('open'));a.href='https://t.me/addstickers/'+result.name;a.target='_blank';a.rel='noopener';show(t('packs'),a,btn(t('back'),hide))}
   else toast(t('sent'))
 }catch{toast(t('failed'))}finally{if(b)b.disabled=false;locked=false}
}
function saveBtn(data,label){
 let type=ext(data),file='replika-'+Date.now()+'.'+type;
 if(nativeShell())return btn(label,()=>toNative('save',[{data}]),'filled');
 let link=el('a','save',label);link.href=data;link.download=file;return link
}
function exportSheet(item,stored=false){
 if(!item)return;
 let pair=el('div','pair');for(let i=0;i<2;i++){let d=el('div');d.append(media(item.data));pair.append(d)}
 let actions=[pair,note('512 × 512 px  ·  '+Math.ceil(bytes(item.data).length/1024)+' KB  ·  '+item.emoji),...telegramButtons([item],false)];
 let png=stored?item.data:$('art').toDataURL('image/png');
 actions.push(saveBtn(png,t('save')+' '+ext(png).toUpperCase()));if(!stored&&ext(item.data)==='webp')actions.push(saveBtn(item.data,t('save')+' WebP'));
 if(nativeShell())actions.push(btn(t('share'),()=>toNative('share',[item])));
 else{
  let f=new File([asBlob(item.data)],'replika.'+ext(item.data),{type:'image/'+ext(item.data)});
  if(navigator.canShare?.({files:[f]}))actions.push(btn(t('share'),async()=>{try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')toast(t('failed'))}}));
  if(/iPhone|iPad/.test(navigator.userAgent))actions.push(note(t('download')));
  if(!telegram)actions.push(manual())
 }
 if(stored)actions.push(btn(t('edit'),()=>{hide();loadPhoto(item.data,true,item.emoji)}),btn(t('remove'),()=>confirmDo(t('deleteOne'),async()=>{await run(['items'],s=>s.delete(item.id));await library()})),btn(t('packs'),library));
 else actions.push(btn(t('add'),()=>insert(item)));
 show(t('view'),...actions)
}
function archive(entries){
 const chunks=[],dirs=[];let offset=0;
 function block(...fields){let bytes=[];for(let [n,v] of fields)for(let k=0;k<n;k++)bytes.push(v>>>(8*k)&255);return new Uint8Array(bytes)}
 for(let [name,a] of entries){
   let fn=new TextEncoder().encode(name);let crc=-1;for(let x of a){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^(crc&1?0xedb88320:0)}crc=~crc;
   let h=[[2,20],[2,2048],[2,0],[2,0],[2,33],[4,crc],[4,a.length],[4,a.length],[2,fn.length],[2,0]];
   let head=block([4,0x04034b50],...h);chunks.push(head,fn,a);dirs.push(block([4,0x02014b50],[2,20],...h,[2,0],[2,0],[2,0],[4,0],[4,offset]),fn);
   offset+=head.length+fn.length+a.length
 }
 return new Blob([...chunks,...dirs,block([4,0x06054b50],[4,0],[2,entries.length],[2,entries.length],[4,dirs.reduce((n,a)=>n+a.length,0)],[4,offset],[2,0])],{type:'application/zip'})
}
function downloadZip(items){
 let entries=items.map((a,i)=>['replika-'+(i+1)+'.'+ext(a.data),bytes(a.data)]);entries.push(['emoji.txt',new TextEncoder().encode(items.map((a,i)=>entries[i][0]+' '+a.emoji).join('\n'))]);let zip=archive(entries);
 if(nativeShell()){let r=new FileReader();r.onload=()=>toNative('save',[{data:r.result}]);r.readAsDataURL(zip);return}
 let link=el('a');link.href=URL.createObjectURL(zip);link.download='replika.zip';$('inner').append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('add').onclick=()=>{let a=snapshotItem();if(a)insert(a)};$('finish').onclick=()=>exportSheet(snapshotItem());$('view').onclick=$('finish').onclick;$('collection').onclick=library;
if(!nativeShell()&&location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
if(telegram){let post=(type,data={})=>{try{if(window.TelegramWebviewProxy)window.TelegramWebviewProxy.postEvent(type,JSON.stringify(data));else if(window.webkit?.messageHandlers?.performAction)window.webkit.messageHandlers.performAction.postMessage(JSON.stringify({eventName:type,eventData:data}));else if(parent!==window)parent.postMessage(JSON.stringify({eventType:type,eventData:data}),'https://web.telegram.org')}catch{}};post('web_app_ready');post('web_app_expand');post('web_app_setup_swipe_behavior',{allow_vertical_swipe:false})}
