
;(()=>{
const releaseOrigin='https://media-orgculture.devotedsnipe8.chatgpt.site';
function editionFields(doc){
 const root=doc.querySelector('main, #main:not(:empty)')||doc.body;
 const result=[],nums=new Map();
 for(const node of root.querySelectorAll('h1,h2,h3,h4,p,figcaption,li,blockquote,summary,dt,dd,[data-editable],.word,.slogan,.lead,.title,.lede,.desc,.intro,.subtitle,.claim,.kicker,.card-title,.eyebrow,.description')){
  if(node.childElementCount||node.closest('form,nav,footer,script,style,template,dialog,button,.price,.plan,.checkout,[aria-hidden=true],[hidden]'))continue;
  const v=node.textContent.trim();
  if(!v||v.length>6500||/₽|руб\.?|\bRUB\b/i.test(v))continue;
  let a=2166136261;
  for(const c of node.tagName+'|'+v)a=Math.imul(a^c.charCodeAt(0),16777619);
  const tag=(a>>>0).toString(36),i=nums.get(tag)||0;
  nums.set(tag,i+1);
  result.push({node,k:'t'+i+'-'+tag,v});
 }
 return result;
}
function applyEdition(fields,copy){
 const map=new Map(copy);
 for(const {node,k,v} of fields)if(map.has(k)&&node.textContent.trim()===v)node.textContent=map.get(k)
}

const releasePages=["home", "media/", "online", "mini", "manifesto/", "texts/", "projects/", "production/", "recommendations/", "about/", "contacts/", "press/", "faq/", "mentions/", "texts/dolzhno-byt-eto-rai/", "texts/dvoe-na-kachelyah/", "texts/robot-kostya/", "texts/vysokoe-razreshenie/", "texts/hod-korolevy/", "texts/dom-radio/", "texts/kurentzis-znal-videl-chuvstvoval/", "texts/annette/", "texts/maya-plisetskaya/", "texts/gerda/", "texts/medeya/", "texts/intervyu-v/", "texts/net-nuzhdy-pisat/", "texts/dnevnik-kinozala-liminalnye-prostranstva/", "texts/michael/", "texts/shurale/", "texts/nash-gorodok/", "texts/krasnaya-pustynya/", "texts/novyy-ozon/", "texts/novyy-dzharmush/", "texts/gamlet-kolyada-teatr/", "texts/poklonnitsa/", "texts/nebesnyy-taper/", "texts/vernost/", "texts/irlandets/", "texts/opasnaya-zhalost-blizkie-lyudi/", "texts/gadkie-lebedi/", "texts/myunhgauzen-brachnaya-istoriya/", "texts/lyubov-noe/", "texts/eyforiya/", "texts/za-belym-krolikom/", "texts/lyubimovka-pechenkin/", "texts/teodor-ioannovich-masterskaya/", "texts/starshiy-syn/", "texts/krolik-dzhodzho/", "texts/dyadya-vanya-tuminas/", "texts/mauzer-terzopulos/", "texts/shum-antishum-voronovskiy/", "projects/aelita-production/", "projects/koroche/", "projects/tochka-kyuri/", "projects/robot-kostya-project/", "projects/kashtanka/", "projects/tri-sestry-gribnaya-versiya/"];
const lang=(document.documentElement.lang||'ru').slice(0,2);
const slug=location.pathname.replace(/^\/(?:en\/)?/,'').replace(/index\.html$/,'');
const id=location.hostname.endsWith('orgculture.online')?'online':slug||'home';
if(!releasePages.includes(id)||!['ru','en'].includes(lang))return;
const fields=editionFields(document);
if(!fields.length)return;
fetch(releaseOrigin+'/api/edition?lang='+lang+'&id='+encodeURIComponent(id),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
 .then(r=>r.ok?r.json():null).then(data=>{if(data?.copy?.length)applyEdition(fields,data.copy)}).catch(()=>{});

})();
