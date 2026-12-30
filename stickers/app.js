'use strict';
let lang=0;try{lang=+(localStorage.getItem('rep-lang')==='1')}catch{}
if(new URLSearchParams(location.search).get('lang')==='en')lang=1;
const t=k=>words[k]?.[lang]??k;
const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[k]+'</svg>';
function el(tag,cl,txt){let e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e}
function btn(txt,act,cl='line'){let b=el('button',cl,txt);b.onclick=act;return b}
function aria(e,v){e.setAttribute('aria-label',v);e.title=v}
function selected(b,v){b.classList.toggle('on',v);b.setAttribute('aria-pressed',String(v))}
let timer;
function toast(msg){let root=$('modal').open?$('modal'):document.body;root.append($('toast'));$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2900)}
function show(title,...nodes){
 $('toast').hidden=true;$('modalTitle').textContent=title;$('inner').replaceChildren(...nodes);if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0
}
function hide(){$('modal').close();$('toast').hidden=true}
const note=(s)=>el('p','note',s);
$('close').onclick=hide;
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)hide()}});
$('help').onclick=()=>show(t('help'),el('p','',t('info')),note(t('privacy')),...(nativeShell()?[]:[note(t('install')),androidLink()]),manual(),btn(t('back'),hide,'filled'));
function choose(k,v){if(state[k]===v)return;remember();state[k]=v;update()}
function group(id,list,get,select,cl='chip'){
 let box=$(id);box.replaceChildren();
 list.forEach(([key,txt,sty])=>{let b=btn(txt||t(key),()=>select(key),cl);if(sty)Object.assign(b.style,sty);if(sty?.background){b.textContent='';aria(b,t(key))}
 b.dataset.key=String(key);box.append(b)});box.refresh=()=>[...box.children].forEach(b=>selected(b,b.dataset.key===String(get())));box.refresh()
}
const rangeDefs=[
 ['layout','zoom',15,270,'%'],['layout','angle',-180,180,'°'],['type','size',18,110,''],['type','tilt',-45,45,'°'],['effects','width',0,24,' px'],['effects','shadow',0,38,''],['brushes','tolerance',6,150,''],['brushes','radius',3,65,' px']
];
function slider([parent,k,min,max,unit]){
 let label=el('label'),row=el('span','labelrow'),output=el('output'),input=el('input');input.type='range';input.min=min;input.max=max;input.id='s-'+k;
 row.append(el('span','',t(k)),output);label.append(row,input);$(parent).append(label);
 input.refresh=()=>{let v=k==='radius'?radius:k==='tolerance'?tolerance:state[k];input.value=v;input.style.setProperty('--at',(v-min)*100/(max-min)+'%');output.value=v+unit;label.hidden=(k==='radius'&&!['erase','restore'].includes(mode))||(k==='tolerance'&&['erase','restore'].includes(mode))};
 let edit=false;input.oninput=()=>{if(k==='radius')radius=+input.value;else if(k==='tolerance')tolerance=+input.value;else{if(!edit){remember();edit=true}state[k]=+input.value;paint()}input.refresh()};input.onchange=()=>edit=false;input.refresh()
}
function switchTab(k){
 tab=k;mode='move';update();
 if(innerWidth<=760){let b=$('tabs').getBoundingClientRect();if(b.bottom>innerHeight-245)window.scrollBy(0,b.bottom-innerHeight+245)}
}
function ui(){
 document.documentElement.lang=lang?'en':'ru';document.title=t('name')+' · '+t('studio');$('lang').textContent=lang?'RU':'EN';
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 document.querySelectorAll('[data-a]').forEach(e=>aria(e,t(e.dataset.a)));
 document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));$('caption').placeholder=t('caption');
 group('tabs',['photo','cut','text','style'].map(k=>[k]),()=>tab,switchTab,'tab');
 [...$('tabs').children].forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.key)));
 group('cutmode',['move','wand','erase','restore'].map(k=>[k]),()=>mode,k=>{mode=k;update()});
 group('filters',['none','mono','poster','sepia'].map(k=>[k]),()=>state.effect,k=>choose('effect',k));
 group('faces',[[0,'Aa',{fontFamily:'Unbounded'}],[1,'Aa',{fontFamily:'Georgia',fontStyle:'italic',fontWeight:'bold'}],[2,'Aa',{fontFamily:'Manrope',fontWeight:'bold'}]],()=>state.font,k=>choose('font',k));
 [...$('faces').children].forEach((b,i)=>aria(b,['Unbounded','Georgia','Manrope'][i]));
 for(let [id,k] of [['inks','ink'],['borders','border']])group(id,Object.keys(colors).filter(a=>k==='ink'||a!=='bare').map(c=>[c,t(c),{background:c==='bare'?'linear-gradient(135deg,#252525 45%,#e78259 47%,#e78259 53%,#252525 55%)':colors[c]}]),()=>state[k],v=>{remember();state[k]=v;if(k==='border'&&!state.width)state.width=8;update()});
 $('phrases').replaceChildren();for(let line of lines)$('phrases').append(btn(line[lang],()=>{remember();setText(line[lang]);update()},'chip'));
 for(let e of document.querySelectorAll('.sliders'))e.replaceChildren();rangeDefs.forEach(slider);
 $('examples').replaceChildren();
 for(let i=0;i<6;i++){let b=btn('',()=>{remember();picked(i);switchTab('photo')},'');aria(b,faces[i][lang]);let c=surface(148,148);ctx(c).drawImage(actor(i),0,0,148,148);b.append(c);$('examples').append(b)}
}
function update(){
 document.querySelectorAll('.tool').forEach(e=>e.hidden=e.id!==tab);
 for(let id of ['tabs','cutmode','filters','inks','borders','faces'])$(id).refresh();
 document.querySelectorAll('input[type=range]').forEach(e=>e.refresh());
 [...$('examples').children].forEach((b,i)=>selected(b,i===state.n));$('caption').value=state.txt;$('emoji').textContent=state.emoji;$('cutHint').textContent=t(mode+'Hint');
 $('art').style.cursor=tab==='cut'&&mode!=='move'?'crosshair':'grab';buttons();paint()
}
$('lang').onclick=()=>{const old=lang;lang=1-lang;try{localStorage.setItem('rep-lang',lang)}catch{}
 const line=lines.find(r=>r[old]===state.txt);if(line)state.txt=line[lang];ui();update();document.fonts.ready.then(paint)};
$('undo').onclick=()=>timeTravel(historyBack,future);$('redo').onclick=()=>timeTravel(future,historyBack);
$('backdrop').onclick=()=>$('stage').classList.toggle('light');
$('mirror').onclick=()=>state.photo?choose('flip',-state.flip):toast(t('need'));
$('center').onclick=()=>{remember();Object.assign(state,{x:256,y:state.txt?232:256,angle:0,zoom:100,tx:256,ty:state.photo?417:256,tilt:state.photo?-6:0});update()};
$('circle').onclick=roundCrop;$('uncut').onclick=()=>{if(!state.original)return toast(t('need'));remember();state.photo=state.original;mode='move';update()};
$('auto').onclick=()=>flood();
$('empty').onclick=()=>{remember();let txt=state.txt||lines[0][lang];state={...base(-2),txt,ty:256,size:62};switchTab('text');$('caption').focus();$('caption').select()};
function setText(value){if(value&&!state.txt&&state.y===256&&state.photo)state.y=225;if(!value&&state.txt&&state.y===225)state.y=256;state.txt=value}
let lastEdit=0;
$('caption').oninput=e=>{if(Date.now()-lastEdit>800)remember();lastEdit=Date.now();setText(e.target.value);paint()};
$('caption').onblur=()=>lastEdit=0;
$('clear').onclick=()=>{remember();setText('');update();$('caption').focus()};
$('emoji').onclick=()=>{let list=el('div','chips');for(let v of ['😎','😂','😁','😘','😱','😭','❤️','🔥','👏','🎭','👀','😴','🤔','🌹','🎧','🐦','👍','🙈','🤍','✨','🎬','🫶','🐈','🤝'])list.append(btn(v,()=>{choose('emoji',v);hide()},'chip'));show(t('emoji'),list)};
$('upload').onclick=()=>$('file').click();
function loadPhoto(src,sticker=false,emoji){
 let im=new Image();im.onload=()=>{
   let w=im.naturalWidth,h=im.naturalHeight,z=Math.min(1,896/Math.max(w,h)),c=surface(Math.max(1,Math.round(w*z)),Math.max(1,Math.round(h*z)));
   ctx(c).drawImage(im,0,0,c.width,c.height);remember();state={...base(-1),photo:c,original:c,y:256,width:sticker?0:8,shadow:sticker?0:14,zoom:sticker?114:100,emoji:emoji||'❤️'};switchTab('photo');if(src.startsWith('blob:'))URL.revokeObjectURL(src)
 };im.onerror=()=>{if(src.startsWith('blob:'))URL.revokeObjectURL(src);toast(t('badfile'))};im.src=src
}
function handleFile(f){if(!f)return;if(f.size>25*1024*1024||/svg|html/i.test(f.type)||/\.(svg|html?)$/i.test(f.name))return toast(t('badfile'));loadPhoto(URL.createObjectURL(f))}
$('file').onchange=e=>{handleFile(e.target.files[0]);e.target.value=''};
$('stage').ondragover=e=>e.preventDefault();$('stage').ondrop=e=>{e.preventDefault();handleFile(e.dataTransfer?.files[0])};
document.addEventListener('paste',e=>{if(!$('modal').open&&e.clipboardData?.files.length)handleFile(e.clipboardData.files[0])});
let touches=new Map(),gesture=null;
function pt(e){let r=$('art').getBoundingClientRect();return {x:(e.clientX-r.left)*512/r.width,y:(e.clientY-r.top)*512/r.height}}
function span(){let [a,b]=touches.values();return {dist:Math.max(2,Math.hypot(a.x-b.x,a.y-b.y)),angle:Math.atan2(a.y-b.y,a.x-b.x)*180/Math.PI}}
function drag(k,x,y){let a=k==='txt'?'tx':'x',b=k==='txt'?'ty':'y';state[a]=clamp(x,12,500);state[b]=clamp(y,12,500)}
$('art').onpointerdown=e=>{
 if(e.button!==0||touches.size>=2)return;
 let p=pt(e);$('art').setPointerCapture(e.pointerId);touches.set(e.pointerId,p);
 if(touches.size===2){if(!state.photo||!gesture)return;if(!gesture.changed)remember();gesture={k:'pinch',s:snapshot(),start:span(),changed:true};return}
 let cut=tab==='cut'&&mode!=='move',k=cut?mode:onTitle(p)||!state.photo?'txt':'photo';
 if(cut&&!state.photo)return toast(t('need'));
 if(k==='wand'){flood(p);return}
 let s=snapshot();if(k==='txt'&&textBox){s.tx=textBox.tx;s.ty=textBox.ty}gesture={p,k,s,changed:false};
 if(cut){maskEdit();gesture.changed=true;brush(p,p)}
};
$('art').onpointermove=e=>{
 if(!touches.has(e.pointerId)||!gesture)return;let p=pt(e);touches.set(e.pointerId,p);let {p:q,k,s,start}=gesture;
 if(k==='pinch'){
   if(touches.size!==2)return;let now=span();state.zoom=clamp(Math.round(s.zoom*now.dist/start.dist),15,270);state.angle=((Math.round(s.angle+now.angle-start.angle)+540)%360)-180;update();return
 }
 if(k==='erase'||k==='restore'){brush(q,p);gesture.p=p;return}
 let x=p.x-q.x,y=p.y-q.y;if(!gesture.changed&&Math.hypot(x,y)<2)return;
 if(!gesture.changed){remember(s);gesture.changed=true}drag(k,(k==='txt'?s.tx:s.x)+x,(k==='txt'?s.ty:s.y)+y);paint()
};
function end(e){if(!touches.delete(e.pointerId))return;gesture=null}
$('art').onpointerup=$('art').onpointercancel=$('art').onlostpointercapture=end;
$('art').onkeydown=e=>{let x={ArrowRight:1,ArrowLeft:-1}[e.key]||0,y={ArrowUp:-1,ArrowDown:1}[e.key]||0;if(x||y){e.preventDefault();remember();let is=tab==='text'||!state.photo;drag(is?'txt':'photo',(is?state.tx:state.x)+x*4,(is?state.ty:state.y)+y*4);paint()}};
const ready=async()=>{
 await $('sheet').decode();ui();picked(0);await Promise.all(['500 48px Unbounded','500 16px Manrope'].map(font=>document.fonts.load(font,'Реплика Test 12')));paint();
};
window.appReady=ready().catch(()=>toast(t('failed')));
