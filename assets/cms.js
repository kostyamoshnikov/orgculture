(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const view = $('#cms-view');
  const auth = $('#cms-auth');
  const app = $('#cms-app');
  const alert = $('#cms-alert');
  const login = $('#cms-login');
  const loginNote = $('#cms-login-note');
  const endpoint = new URL(location.hostname === '127.0.0.1' ? '/admin/site/' : $('meta[name="orgculture-cms-api"]').content || location.pathname, location.href);
  const roles = { owner: 'Владелец', publisher: 'Публикатор', editor: 'Редактор', viewer: 'Наблюдатель' };
  const states = {
    draft: 'Черновик', review: 'На проверке', review_updated: 'Обновлён после передачи',
    archived: 'В архиве', needs_base: 'Исходная версия недоступна', needs_comparison: 'Нужна сверка основы',
    queued: 'В очереди', building: 'Собираем макет', validated: 'Макет готов', no_change: 'Нет изменений',
    committing: 'Записываем ветку', commit_unknown: 'Проверяем ответ Git', failed: 'Задача остановлена',
    canceled: 'Отменена', live_pending: 'Коммит принят · ждём обновления сайта',
    live_unconfirmed: 'Обновление сайта пока не подтверждено', live_verified: 'На сайте',
    superseded: 'Заменена следующим выпуском', committed: 'В ветке сайта',
  };
  const errors = {
    head_changed: 'Основа изменилась. Сверьте правку с текущим сайтом.',
    forbidden: 'Для этого действия нужны дополнительные права.',
    git_unreachable: 'Проверяем состояние записи Git.',
    validation_failed: 'Сборка отклонила правку. Проверьте поля и ссылки.',
    preview_required: 'Проверьте новый макет для текущей ревизии.',
    build_unavailable: 'Сборщик пока недоступен. Задача сохранена.',
    export_files_unverified: 'Часть файлов выпуска не прошла проверку.',
    export_archive_unavailable: 'Готовый ZIP повреждён или недоступен.',
  };
  const fixedNames = { home: 'Главная', about: 'Автор', production: 'Продюсирование' };
  const kinds = { fixed: 'Страницы сайта', text: 'Тексты', project: 'Проекты' };
  const fieldNames = {
    title: 'Заголовок', lead: 'Вводный абзац', slogan: 'Слоган', kicker: 'Подзаголовок',
    meta: 'Справка', paragraphs: 'Основной текст', role: 'Роль', period: 'Период',
    link: 'Внешняя ссылка', link_label: 'Подпись ссылки', intro: 'Вступление', processIntro: 'Описание процесса',
  };
  const seoLabels = {
    title: 'SEO-заголовок', description: 'SEO-описание',
    coverAlt: 'Описание обложки', socialAlt: 'Описание изображения для соцсетей',
  };
  const mediaLabels = { cover: 'Обложка материала', socialImage: 'Изображение для соцсетей' };
  const uploadedImage = (name) => /^editorial\/[a-f0-9]{64}(?:-[a-f0-9]{32})?\.(?:jpg|png)$/.test(name);
  const croppedImage = (name) => /^editorial\/[a-f0-9]{64}-[a-f0-9]{32}\.(?:jpg|png)$/.test(name);
  const safePhotoData = (value) => /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value || '');
  const validImage = (name) => uploadedImage(name) || /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:jpe?g|png|webp)$/i.test(name);
  const imagePath = (name) => validImage(name) ? '../../images/' + name.split('/').map(encodeURIComponent).join('/') : null;
const edition = window.OrgEdition;
const {releaseOrigin, releasePages = []} = edition || {};
const landing={"ru": "<!doctype html>\n<html lang=\"ru\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>MEDIA · Организованная Культурность</title>\n<meta name=\"description\" content=\"Личная медиатека в Telegram. Собирайте книги и любимые треки, сохраняйте ссылки на потом.\">\n<meta name=\"referrer\" content=\"no-referrer\">\n<meta name=\"theme-color\" content=\"#0A0A0A\">\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'\">\n<meta property=\"og:title\" content=\"MEDIA · Организованная Культурность\">\n<meta property=\"og:description\" content=\"Личная медиатека в Telegram. Собирайте книги и любимые треки, сохраняйте ссылки на потом.\">\n<meta property=\"og:type\" content=\"website\">\n<link rel=\"icon\" href=\"./favicon.svg\">\n<link rel=\"stylesheet\" href=\"./screen.css\">\n<link rel=\"alternate\" hreflang=\"en\" href=\"./en/\">\n</head>\n<body>\n<header>\n <a class=\"brand\" href=\"https://orgculture.ru/\" aria-label=\"Организованная Культурность\"><svg aria-hidden=\"true\" viewBox=\"140 240 800 600\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"27\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <ellipse cx=\"364\" cy=\"540\" rx=\"200\" ry=\"110\"/>\n  <path d=\"M 764 264 L 764 816 M 764 540 L 916 264 M 764 540 L 916 816\"/>\n</svg></a>\n <nav><a href=\"https://orgculture.ru/\">orgculture.ru <span aria-hidden=\"true\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 19 19 5M6 5h13v13\"/></svg></span></a>\n <a lang=\"en\" hreflang=\"en\" href=\"./en/\" aria-label=\"English\">EN</a></nav>\n</header>\n<main>\n <section>\n  <div class=\"tag\">@media_orgculture_bot</div>\n  <h1 data-edition-id=\"t0-f2epmi\">MEDIA</h1>\n  <p data-edition-id=\"t0-1jevx7j\">Личная медиатека в Telegram. Собирайте книги и любимые треки, сохраняйте ссылки на потом.</p>\n  <a class=\"go\" href=\"https://t.me/media_orgculture_bot\">Открыть бота<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 19 19 5M6 5h13v13\"/></svg></a>\n  <a class=\"web\" href=\"https://orgculture.ru/\">Сайт проекта</a>\n </section>\n <figure>\n  <div class=\"art\"><svg class=\"orbit\" viewBox=\"-234 -234 468 468\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1\" aria-hidden=\"true\"><g><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(0)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(5)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(10)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(15)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(20)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(25)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(30)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(35)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(40)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(45)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(50)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(55)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(60)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(65)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(70)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(75)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(80)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(85)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(90)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(95)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(100)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(105)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(110)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(115)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(120)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(125)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(130)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(135)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(140)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(145)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(150)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(155)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(160)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(165)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(170)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(175)\"/></g></svg><img class=\"qr\" src=\"./bot.png\" width=\"328\" height=\"328\" alt=\"QR-код для перехода в Telegram\"><div class=\"stamp\"><svg aria-hidden=\"true\" viewBox=\"140 240 800 600\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"27\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <ellipse cx=\"364\" cy=\"540\" rx=\"200\" ry=\"110\"/>\n  <path d=\"M 764 264 L 764 816 M 764 540 L 916 264 M 764 540 L 916 816\"/>\n</svg></div></div>\n  <figcaption data-edition-id=\"t0-1jqsgqh\">Наведите камеру телефона, чтобы открыть бота</figcaption>\n </figure>\n</main>\n<footer><a class=\"parent\" href=\"https://orgculture.ru/\">Организованная Культурность</a><a href=\"https://orgculture.ru/privacy/\">Конфиденциальность</a><a href=\"https://orgculture.ru/contacts/\">Контакты</a></footer>\n</body>\n</html>\n", "en": "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>MEDIA · Organized Culturality</title>\n<meta name=\"description\" content=\"Your personal library in Telegram. Collect books and favourite tracks, and save links for later.\">\n<meta name=\"referrer\" content=\"no-referrer\">\n<meta name=\"theme-color\" content=\"#0A0A0A\">\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'\">\n<meta property=\"og:title\" content=\"MEDIA · Organized Culturality\">\n<meta property=\"og:description\" content=\"Your personal library in Telegram. Collect books and favourite tracks, and save links for later.\">\n<meta property=\"og:type\" content=\"website\">\n<link rel=\"icon\" href=\"../favicon.svg\">\n<link rel=\"stylesheet\" href=\"../screen.css\">\n<link rel=\"alternate\" hreflang=\"ru\" href=\"../\">\n</head>\n<body>\n<header>\n <a class=\"brand\" href=\"https://orgculture.ru/en/\" aria-label=\"Organized Culturality\"><svg aria-hidden=\"true\" viewBox=\"140 240 800 600\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"27\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <ellipse cx=\"364\" cy=\"540\" rx=\"200\" ry=\"110\"/>\n  <path d=\"M 764 264 L 764 816 M 764 540 L 916 264 M 764 540 L 916 816\"/>\n</svg></a>\n <nav><a href=\"https://orgculture.ru/en/\">orgculture.ru <span aria-hidden=\"true\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 19 19 5M6 5h13v13\"/></svg></span></a>\n <a lang=\"ru\" hreflang=\"ru\" href=\"../\" aria-label=\"Русский\">RU</a></nav>\n</header>\n<main>\n <section>\n  <div class=\"tag\">@media_orgculture_bot</div>\n  <h1 data-edition-id=\"t0-f2epmi\">MEDIA</h1>\n  <p data-edition-id=\"t0-ov4fw5\">Your personal library in Telegram. Collect books and favourite tracks, and save links for later.</p>\n  <a class=\"go\" href=\"https://t.me/media_orgculture_bot\">Open bot<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 19 19 5M6 5h13v13\"/></svg></a>\n  <a class=\"web\" href=\"https://orgculture.ru/en/\">Project website</a>\n </section>\n <figure>\n  <div class=\"art\"><svg class=\"orbit\" viewBox=\"-234 -234 468 468\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1\" aria-hidden=\"true\"><g><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(0)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(5)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(10)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(15)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(20)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(25)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(30)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(35)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(40)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(45)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(50)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(55)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(60)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(65)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(70)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(75)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(80)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(85)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(90)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(95)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(100)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(105)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(110)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(115)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(120)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(125)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(130)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(135)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(140)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(145)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(150)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(155)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(160)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(165)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(170)\"/><ellipse rx=\"230\" ry=\"134\" transform=\"rotate(175)\"/></g></svg><img class=\"qr\" src=\"../bot.png\" width=\"328\" height=\"328\" alt=\"Scan to open Telegram\"><div class=\"stamp\"><svg aria-hidden=\"true\" viewBox=\"140 240 800 600\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"27\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <ellipse cx=\"364\" cy=\"540\" rx=\"200\" ry=\"110\"/>\n  <path d=\"M 764 264 L 764 816 M 764 540 L 916 264 M 764 540 L 916 816\"/>\n</svg></div></div>\n  <figcaption data-edition-id=\"t0-hdq05w\">Scan with your phone to open the bot</figcaption>\n </figure>\n</main>\n<footer><a class=\"parent\" href=\"https://orgculture.ru/en/\">Organized Culturality</a><a href=\"https://orgculture.ru/en/privacy/\">Privacy</a><a href=\"https://orgculture.ru/en/contacts/\">Contact</a></footer>\n</body>\n</html>\n"};

// Access stays in the current CMS tab. The release service checks the role with the CMS.
function installReleases(staff){
 document.getElementById('edition-tools')?.remove();
 document.getElementById('edition-panel')?.remove();
 state.releasePage=null;
 if(staff.role!=='owner')return;
 if(!edition){
  app.prepend(el('p',{id:'edition-tools',role:'alert'},'Редактор MEDIA не загрузился. Обновите страницу. / Reload to open the MEDIA editor.'));
  return;
 }
 const t=(ru,en)=>document.documentElement.lang==='en'?en:ru;
 const tools=el('div',{id:'edition-tools',class:'cms-panel cms-actions',translate:'no'});
 app.prepend(tools);
 const dialog=el('dialog',{id:'edition-panel',translate:'no','aria-label':'RU / EN'});
 const style=el('style',{},'#edition-panel{box-sizing:border-box;width:min(1060px,96vw);height:93dvh;max-height:none;padding:clamp(12px,2.5vw,28px);border:1px solid #aaa6;border-radius:18px;background:#fff;color:#191919;font:16px/1.45 system-ui,sans-serif}#edition-panel::backdrop{background:#17171799}#edition-panel[open]{display:flex;flex-direction:column;gap:10px}#edition-panel .row,#edition-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#edition-panel button,#edition-panel select,#edition-tools button{max-width:100%;border:1px solid #bbb;background:#fff;color:#191919;padding:10px 14px;font:inherit;border-radius:10px;cursor:pointer}#edition-panel [aria-pressed=true],#edition-panel .release,#edition-tools button:first-child{background:#191919;color:white}#edition-panel [disabled]{opacity:.45;cursor:default}#edition-panel .pane{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}#edition-panel textarea{display:block;font:inherit;box-sizing:border-box;width:100%;background:white;color:#191919;border:1px solid #bbb;border-radius:12px;padding:12px;resize:vertical}#edition-panel label{display:block;margin:0 0 16px}#edition-panel iframe{display:block;width:100%;height:100%;border:0}#edition-panel small{display:block;color:#666;margin-bottom:6px}#edition-panel [hidden]{display:none!important}#edition-panel .diff{white-space:pre-wrap;overflow-wrap:anywhere;padding:10px;border-bottom:1px solid #ddd}#edition-panel .error{color:#912701}');
 document.head.append(style);
 document.body.append(dialog);
 const selector=el('select',{'aria-label':t('Страница','Page')});
 const pageName=id=>({'home':t('Главная','Home'),'online':'MEDIA · orgculture.online','media/':'MEDIA · orgculture.ru','mini':'MEDIA · Telegram'}[id]||'/'+id);
 for(const id of releasePages)selector.add(new Option(pageName(id),id));
 const pane=el('div',{class:'pane'}),msg=el('div',{role:'status'}),head=el('div',{class:'row'}),actions=el('div',{class:'row'});
 let id,lang,doc,fields=[],snapshot,draft,job=0,busy=false,mode,restoreFrom=null,edited=false;
 let live, errors=[], pending=[], decisions=[], stale=false;
 const fingerprint = list => JSON.stringify(list.map(({k,alias,v})=>[k,alias,v]));
 const blocked = () => stale || errors.length || live.invalid || pending.length;
 const info=(value,bad=false)=>{msg.className=bad?'error':'';msg.textContent=value};
 const previous=button(t('До','Before'),()=>review(true));
 const after=button(t('После','After'),()=>review(false));
 const edit=button(t('К правкам','Edit'),()=>render());
 const publishNow=button(t('Опубликовать','Publish'),publish,'release');
 const preview=button(t('Предпросмотр','Preview'),()=>review(false));
 const history=button(t('История','History'),showHistory);
 const ru=button('RU',()=>open(id,'ru')),en=button('EN',()=>open(id,'en'));
 const close=button('×',()=>dialog.close());close.setAttribute('aria-label',t('Закрыть','Close'));
 head.append(selector,ru,en,close);dialog.append(head,msg,pane,actions);
 const lock=value=>{busy=value;head.inert=actions.inert=pane.inert=value};
 const dirty=()=>edited;
 const discard=()=>!dirty()||confirm(t('Закрыть без публикации изменений?','Close and discard unpublished edits?'));
 dialog.oncancel=e=>{if(busy||!discard())e.preventDefault()};
 close.onclick=null;
 close.replaceWith(close.cloneNode(true));
 const exit=head.lastElementChild;exit.onclick=()=>{if(!busy&&discard())dialog.close()};
 dialog.onclose=()=>{job++;edited=false;pane.replaceChildren();snapshot=null;fields=[]};
 window.addEventListener('beforeunload',event=>{if(dialog.open&&(dirty()||busy)){event.preventDefault();event.returnValue=''}});
 selector.onchange=()=>open(selector.value,lang);
 const endpoint=(key,locale)=>releaseOrigin+'/api/release?id='+encodeURIComponent(key)+'&lang='+locale;
 const call=async (body,key=id,locale=lang)=>{
  const token=state.token;
  if(!token||state.staff?.role!=='owner')throw Error(t('Войдите как владелец','Sign in as owner'));
  const headers={Authorization:'Bearer '+token};
  if(body)headers['Content-Type']='application/json';
  const r=await fetch(endpoint(key,locale),{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
  if(r.status===409){stale=true;publishNow.disabled=true}
  if(!r.ok||state.token!==token||state.staff?.role!=='owner')throw Error(r.status===409?t('Версия уже изменилась. Скопируйте правки и откройте заново.','Edition changed. Copy your edits and reopen.'):r.status===401||r.status===403?t('Нужен действующий вход владельца.','Sign in again as owner.'):t('Нет подтверждения сервера. Проверьте историю.','No confirmation. Check history.'));
  return r.json();
 };
 async function page(idOverride=id,langOverride=lang){
  return readPage(idOverride,langOverride);
 }
 async function readPage(id,lang){
  let html;
  if(id==='online')html=landing[lang];
  else if(id==='mini')html='<html><head><style>body{background:#11110f;color:#eee;padding:28px;font:20px system-ui}h1{margin-top:12vh;font-size:38px}small{color:#aaa}h2{margin-top:18vh}strong{color:#bbb}</style></head><body><small>MEDIA</small><main><h1></h1><h2></h2><strong></strong></main></body></html>';
  else{
   const path=(lang==='en'?'/en/':'/')+(id==='home'?'':id);
   const res=await fetch(path,{credentials:'omit',cache:'no-store',redirect:'error'});
   if(!res.ok)throw Error('HTTP '+res.status);
   html=await res.text();
  }
  html=html.replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/ig,'');
  const doc=new DOMParser().parseFromString(html,'text/html');
  doc.querySelectorAll('script,base,iframe,object,embed,form,meta[http-equiv],link:not([rel=stylesheet]),noscript').forEach(n=>n.remove());
  doc.querySelectorAll('*').forEach(n=>{for(const a of [...n.attributes])if(/^on/i.test(a.name))n.removeAttribute(a.name)});
  doc.querySelectorAll('a').forEach(a=>a.removeAttribute('href'));
  doc.querySelectorAll('link[rel=stylesheet],img[src]').forEach(n=>{
   const prop=n.tagName==='IMG'?'src':'href',url=new URL(n.getAttribute(prop),id==='online'?'https://orgculture.online/'+(lang==='en'?'en/':''):location.origin+(lang==='en'?'/en/':'/')+(id==='home'?'':id));
   if(['https://orgculture.online',location.origin].includes(url.origin))n.setAttribute(prop,url.href);else n.remove();
  });
  if(id==='mini'){
   const names=lang==='ru'?['Медиатека','Разделы','Очередь']:['Library','Sections','Queue'];
   const fields=Array.from(doc.querySelectorAll('main>*'),(node,i)=>{node.textContent=names[i];return {node,v:names[i],k:'t'+i+'-mini'}});
   return {doc,fields,errors:[]};
  }
  if(doc.documentElement.lang.slice(0,2)!==lang)throw Error(t('Язык страницы изменился','Page language mismatch'));
  return {doc,...edition.scan(doc,id==='online')};
 }
 async function open(pageId,locale,operations){
  if(busy)return;
  if(dialog.open&&!discard()){selector.value=id;return}
  if(!dialog.open)dialog.showModal();
  const seq=++job;
  id=pageId;lang=locale;selector.value=id;edited=false;
  ru.setAttribute('aria-pressed',String(lang==='ru'));en.setAttribute('aria-pressed',String(lang==='en'));
  info(t('Загружаем…','Loading…'));pane.replaceChildren();actions.replaceChildren();lock(true);
  try{
   const pair=await Promise.all([page(),call()]);
   if(seq!==job)return;
   ({doc,fields,errors}=pair[0]);
   loadSnapshot(pair[1]);
   const imported=new Set();
   for(const change of operations||[]){
    const matching=fields.filter(f=>f.v===change.from);
    const key=matching[0]?.k;
    if(matching.length!==1 || imported.has(key) || pending.some(c=>c.key===key) ||
        (draft.has(key)&&draft.get(key)!==change.to)){
     pending.push({imported:true,rows:[['CMS',change.to]]});
     continue;
    }
    imported.add(key);draft.set(key,change.to);edited=true;
   }
   render();
  }catch(e){info(e.message,true);actions.replaceChildren(button(t('Повторить','Retry'),()=>open(id,lang,operations)))}
  finally{lock(false)}
 }
 function loadSnapshot(data){
  if(!Number.isSafeInteger(data?.rev)||data.rev<0||!Array.isArray(data.history))throw Error(t('Проверьте историю версий','Check version history'));
  snapshot=data;
  live=edition.resolve(fields,data.copy);
  draft=new Map(live.values);
  pending=live.conflicts.slice().sort((a,b)=>Number(!!b.key)-Number(!!a.key));
  decisions=[];restoreFrom=null;stale=false;
 }
 function conflictPanel(conflict){
  const {rows,key,imported}=conflict;
  const panel=el('section',{class:'diff'},el('strong',{class:'error'},
    imported?t('Сверьте импорт','Review import'):key?t('Разные правки одного блока','Conflicting edits'):t('Блок не найден','Missing block')));
  const finish=(label)=>{
   decisions.push({label,rows});
   pending=pending.filter(item=>item!==conflict);
   edited=true;restoreFrom=null;render();
  };
  const targets=fields.filter(f=>key?f.k===key:!draft.has(f.k)&&!pending.some(c=>c.key===f.k));
  const select=el('select',{'aria-label':t('Куда перенести','Destination')},
    el('option',{value:''},t('Выберите блок','Choose block')),
    targets.map(f=>el('option',{value:f.k},f.k+' · '+f.v.slice(0,90))));
  if(key)select.value=key;
  panel.append(select);
  for(const [old,value] of rows){
   panel.append(el('p',{},el('code',{},old),' · ',value),button(t('Использовать этот текст','Use this text'),()=>{
    if(!pending.includes(conflict))return;
    if(!select.value){select.focus();info(t('Выберите блок для переноса','Choose a destination block'),true);return}
    if(!key&&draft.has(select.value)){
     info(t('В этом блоке уже есть правка. Выберите другой.','This block has an edit. Choose another.'),true);
     return;
    }
    draft.set(select.value,value);
    finish(old+' → '+select.value);
   }));
  }
  panel.append(button(t('Исключить из новой версии','Omit from new version'),()=>{
   if(pending.includes(conflict)&&confirm(t('Исключить эти записи? История сохранится.','Omit these entries? History is retained.')))
     finish(t('Исключено','Omitted'));
  }));
  return panel;
 }
 function proofOptions(){
  const owner=state.token,rev=snapshot,seq=job;
  const valid=()=>!!owner&&owner===state.token&&state.staff?.role==='owner'&&dialog.open&&!busy&&mode==='edit'&&!blocked()&&snapshot===rev&&job===seq;
  const media=['media/','mini','online'].includes(id);
  const toRows=(items,map,editable=false)=>items.map(({k,v,node},n)=>{
   const read=()=>map.get(k)??v;
   return {id:k,kind:node.tagName,position:n,current:read(),read,limit:6500,write:editable?val=>{
    if(!valid())throw Error();
    const input=pane.querySelector('[data-block="'+k+'"]');
    if(!input||input.disabled)throw Error();
    input.value=val;input.dispatchEvent(new Event('input',{bubbles:true}));
   }:null};
  });
  async function get(key,locale){
   const [base,data]=await Promise.all([page(key,locale),call(null,key,locale)]);
   const live=edition.resolve(base.fields,data.copy);
   if(base.errors.length||live.invalid||live.conflicts.length)throw Error('Конфликт версии · '+key);
   return toRows(base.fields,live.values);
  }
  async function pack(key,editable=false){
   const rows=editable?toRows(fields,draft,true):await get(key,'en');
   if(editable&&lang==='ru')return {rows};
   const sources=await get(key,'ru');
   const homogeneous=rows.length===sources.length&&rows.every((r,i)=>r.kind===sources[i].kind);
   for(const [i,row] of rows.entries()){
    const src=key==='mini'?sources.find(q=>q.id===row.id):homogeneous?sources[i]:null;
    if(src){row.sourceID=src.id;row.source=src.current;row.certain=key==='mini'}
   }
   return {rows,sources};
  }
  return {project:media?'media':'culture',lang,page:id,en:document.documentElement.lang==='en',valid,load:()=>pack(id,true),
   scan:{pages:releasePages.filter(k=>['media/','online','mini'].includes(k)===media).map(key=>({key,name:pageName(key)})),read:e=>pack(e.key),visit:e=>{if(valid())open(e.key,'en')}}};
 }
 function render(){
  mode='edit';pane.replaceChildren();actions.replaceChildren(preview,history);pane.scrollTop=0;
  if(window.ProofDesk&&!blocked())ProofDesk.mount(actions,proofOptions());
  const map=live.values;
  info(pageName(id)+' · '+lang.toUpperCase()+' · №'+snapshot.rev+' · '+t('Полей','Fields')+' '+fields.length);
  preview.disabled=!!blocked()||!fields.length;
  if(stale)info(t('Страница изменилась. Скопируйте правки и откройте заново.','Source changed. Copy edits and reopen.'),true);
  else if(errors.length)info(t('Проверьте повторяющиеся или неверные ID','Check duplicate or invalid IDs')+' · '+errors.join(', '),true);
  else if(live.invalid)info(t('Повреждённые данные редакции','Invalid edition data'),true);
  else if(pending.length)info(t('Требуют решения','Resolve conflicts')+' · '+pending.length,true);
  if(!errors.length&&!live.invalid)for(const item of pending)pane.append(conflictPanel(item));
  for(const {k,v} of fields){
   const value=draft.get(k)??v;
   const input=el('textarea',{rows:Math.min(10,1+Math.floor(value.length/60)),maxlength:6500});
   input.value=value;
   input.disabled=pending.some(c=>c.key===k);
   input.setAttribute('data-block',k);
   input.oninput=()=>{
    if(input.value===v)draft.delete(k);else draft.set(k,input.value);
    restoreFrom=null;edited=true;
   };
   pane.append(el('label',{},el('small',{},(map.get(k)??v).slice(0,115)),input));
   if(window.ProofDesk&&!blocked())ProofDesk.mount(pane,proofOptions(),k);
  }

 }
 function review(before){
  if(blocked())return render();
  const checked=edition.resolve(fields,[...draft]);
  if(checked.invalid||checked.conflicts.length){
   info(t('Проверьте заполнение полей и размер редакции','Check the fields and edition size'),true);return;
  }
  const old=live.values;
  const changes=fields.filter(f=>(old.get(f.k)??f.v)!==(draft.get(f.k)??f.v));
  if(!changes.length&&!decisions.length){info(t('Нет изменений','No changes'),true);return}
  mode=before?'before':'after';
  for(const {k,v,node} of fields)node.textContent=(before?old:draft).get(k)??v;
  const frame=el('iframe',{sandbox:'',title:pageName(id),referrerpolicy:'no-referrer'});
  frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
  const diffs=el('details',{},el('summary',{},t('Изменений','Changes')+' · '+changes.length));
  for(const {k,v} of changes)diffs.append(el('div',{class:'diff'},el('del',{},old.get(k)??v),el('p',{},draft.get(k)??v)));
  for(const {label,rows} of decisions){
   diffs.open=true;
   diffs.append(el('div',{class:'diff'},el('strong',{},label),rows.map(([k,v])=>el('p',{},k+' · '+v))));
  }
  pane.replaceChildren(diffs,frame);pane.scrollTop=0;
  previous.setAttribute('aria-pressed',String(before));after.setAttribute('aria-pressed',String(!before));
  publishNow.disabled=before;
  publishNow.textContent=restoreFrom===null?t('Опубликовать','Publish'):t('Опубликовать откат','Publish rollback');
  info(pageName(id)+' · '+lang.toUpperCase()+(restoreFrom==null?'':' · ↩ №'+restoreFrom));
  actions.replaceChildren(edit,previous,after,publishNow);
 }
 function showHistory(){
  mode='history';pane.replaceChildren();actions.replaceChildren(edit);info(t('История изменений','Version history'));
  const rows=[snapshot,...snapshot.history];
  if(!rows.some(r=>r.rev===0))rows.push({rev:0,copy:[]});
  for(const row of rows){
   const when=row.at?new Date(row.at).toLocaleString(t('ru-RU','en-GB')):t('Исходная версия','Original version');
   const entry=el('div',{class:'diff'},el('strong',{},'№'+row.rev+' · '+when),row.origin!=null?' ↩ №'+row.origin:'');
   if(row===snapshot)entry.append(el('p',{},t('Сейчас на сайте','Live now')));
   else {
    const next=edition.resolve(fields,row.copy);
    if(next.invalid||next.conflicts.length||errors.length||live.invalid||live.conflicts.length||stale){
     entry.append(el('p',{class:'error'},t('Откат недоступен до сверки блоков','Review blocks before rollback')));
     for(const c of next.conflicts)for(const [key,value] of c.rows)entry.append(el('p',{},key+' · '+value));
    }else entry.append(el('p',{},button(t('Предпросмотр отката','Preview rollback'),()=>{
     if(!fields.some(({k,v})=>(next.values.get(k)??v)!==(live.values.get(k)??v))){info(t('Совпадает с текущей версией','Same as current version'));return}
     if(!discard())return;
     pending=[];decisions=[];restoreFrom=row.rev;draft=new Map(next.values);edited=true;review(false);
    })));
   }
   pane.append(entry);
  }
 }
 async function publish(){
  if(busy||mode!=='after'||!snapshot||blocked()||publishNow.disabled||!dialog.open)return;
  lock(true);info(t('Публикуем…','Publishing…'));
  try{
   const fresh=await page();
   if(fresh.errors.length||fingerprint(fresh.fields)!==fingerprint(fields)){
    stale=true;publishNow.disabled=true;
    throw Error(t('Исходная страница изменилась. Скопируйте правки и откройте заново.','Source changed. Copy edits and reopen.'));
   }
   if(!dialog.open||!dialog.isConnected)return;
   const next=await call(restoreFrom===null?{rev:snapshot.rev,copy:[...draft]}:{rev:snapshot.rev,target:restoreFrom});
   if(!dialog.open)return;
   loadSnapshot(next);edited=false;render();
   info(t('Опубликовано','Published')+' · №'+snapshot.rev+' · '+lang.toUpperCase());
  }catch(e){info(e.message,true)}
  finally{lock(false)}
 }
 const currentLang=()=>document.documentElement.lang==='en'?'en':'ru';
 tools.append(button(t('Редактор и публикация','Edit and publish'),()=>open('home',currentLang())),button('MEDIA',()=>open('media/',currentLang())),button('orgculture.online',()=>open('online',currentLang())),button('Mini App',()=>open('mini',currentLang())));
 state.releasePage=(editor)=>{
  const locale=state.lang;
  const slug=pathOf(editor.entity,'ru').slice(1)||'home';
  if(!releasePages.includes(slug))return;
  const ops=[];
  for(const op of editor.draft?.operations||[]){
   if(op.target!==editor.entity.id||langOf(op.field)!==locale)continue;
   const orig=editor.entity.fields[op.field]?.value;
   const a=Array.isArray(orig)?orig:[orig],b=Array.isArray(op.value)?op.value:[op.value];
   b.forEach((v,i)=>{if(typeof v==='string'&&v!==a[i])ops.push({from:a[i],to:v})});
  }
  return open(slug,locale,ops);
 };
}

  const storageKey = 'orgculture-cms-session-v1';
  const state = {
    token: tabGet(storageKey), staff: null, permissions: [], capabilities: null, entities: null,
    editor: null, screen: 'entities', lang: 'ru', epoch: 0, autosave: null, poll: null, hash: location.hash,
    filters: { search: '', kind: '' },
  };

  function tabGet(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
  function tabSet(key, value) {
    try { if (value) { if(key===storageKey)sessionStorage.removeItem('ok_admin');sessionStorage.setItem(key, value); } else sessionStorage.removeItem(key); } catch { /* tab memory remains available */ }
  }
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined && value !== null) node.setAttribute(key, value);
    }
    for (const child of children.flat()) {
      if (child !== undefined && child !== null) node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  }
  function replace(node, ...children) {
    node.replaceChildren(...children.filter((child) => child !== null && child !== undefined));
  }
  function button(label, action, cls) {
    const node = el('button', { type: 'button', class: cls }, label);
    node.addEventListener('click', () => Promise.resolve().then(action).catch(report));
    return node;
  }
  const text = (value) => Array.isArray(value) ? value.join('\n\n') : value ?? '';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const opKey = (op) => op.target + '/' + op.field;
  const shortDate = (value) => value ? new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const releaseDate = (value) => value ? new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow' }) + ' МСК' : '';
  const has = (permission) => state.permissions.includes(permission);
  const fieldLabel = (path) => {
    const [group, name, key, index] = path.split('.');
    if (group === 'seo') return seoLabels[key] || path;
    if (group === 'media') return mediaLabels[name] || path;
    return (fieldNames[key] || key || path) + (index === undefined ? '' : ' ' + (Number(index) + 1));
  };
  const langOf = (path) => path.startsWith('media.') ? null : path.split('.')[1];
  const namedField = (path) => {
    const lang = langOf(path);
    return fieldLabel(path) + (lang ? ' · ' + lang.toUpperCase() : ' · RU/EN');
  };

  function pageTitle(entity) {
    if (entity.kind === 'fixed') return fixedNames[entity.id.split(':')[1]] || entity.id;
    return entity.title?.ru || entity.fields?.['locale.ru.title']?.value || entity.slug;
  }
  function pathOf(entity, lang = 'ru') {
    const prefix = lang === 'en' ? '/en' : '';
    if (entity.kind === 'fixed') {
      const name = entity.id.split(':')[1];
      return prefix + (name === 'home' ? '/' : '/' + name + '/');
    }
    return prefix + '/' + (entity.kind === 'text' ? 'texts' : 'projects') + '/' + entity.slug + '/';
  }
  function notice(message = '', tone = '') {
    alert.textContent = message;
    alert.hidden = !message;
    alert.className = 'cms-alert' + (tone ? ' cms-' + tone : '');
  }
  function report(error) {
    notice(error?.message || 'Действие не выполнено.', 'error');
  }

  async function api(route, { query = {}, body, key, binary = false } = {}) {
    const url = new URL(endpoint);
    url.searchParams.set('r', 'cms.' + route);
    for (const [name, value] of Object.entries(query)) if (value !== undefined) url.searchParams.set(name, value);
    const headers = { Accept: 'application/json' };
    if (state.token) headers['X-Orgculture-Session'] = state.token;
    if (body !== undefined) headers['Content-Type'] = binary ? 'application/octet-stream' : 'application/json';
    if (key) headers['Idempotency-Key'] = key;
    let response;
    try {
      response = await fetch(url, { method: body === undefined ? 'GET' : 'POST', headers, credentials: 'omit',
        redirect: 'error', cache: 'no-store', body: binary || body === undefined ? body : JSON.stringify(body) });
    } catch {
      throw Object.assign(new Error('Нет связи с редактором. Ввод остался в этой вкладке.'), { code: 'offline' });
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && route !== 'session.start') signOutView('Сессия закончилась. Войдите, чтобы продолжить.');
      const message = payload.message || 'Сервис редактора недоступен.';
      throw Object.assign(new Error(message), { code: payload.error, payload });
    }
    return payload;
  }

  function signOutView(message = '') {
    clearTimeout(state.autosave);
    clearTimeout(state.poll);
    state.epoch++;
    document.getElementById('edition-panel')?.remove();
    document.getElementById('edition-tools')?.remove();
    state.releasePage=null;
    state.token = null;
    tabSet(storageKey, null);
    auth.hidden = false;
    app.hidden = true;
    $('.cms-person').hidden = true;
    loginNote.textContent = message;
  }

  function readRoute() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has('export')) return { screen: 'export', job: params.get('export') };
    if (params.get('tab') === 'history') return { screen: 'history', entity: params.get('entity') || undefined, release: params.get('release') || undefined };
    if (params.has('job')) return { screen: 'job', job: params.get('job') };
    if (params.has('candidate')) return { screen: 'preview', candidate: params.get('candidate') };
    if (params.has('draft') || params.has('entity')) return { screen: 'edit', draft: params.get('draft'), entity: params.get('entity'), revision: params.has('revision') ? Number(params.get('revision')) : undefined };
    const tab = params.get('tab');
    return { screen: ['drafts', 'jobs'].includes(tab) ? tab : 'entities' };
  }

  async function enter() {
    const { staff, permissions } = await api('session.info');
    const capabilities = await api('capabilities');
    const resumed = state.editor && state.staff?.id === staff.id && state.editor.pending.size;
    if (state.staff?.id !== staff.id) state.editor = null;
    state.staff = staff;
    installReleases(staff);
    state.permissions = permissions;
    state.capabilities = capabilities;
    auth.hidden = true;
    app.hidden = false;
    $('.cms-person').hidden = false;
    $('#cms-person').textContent = staff.login + ' · ' + roles[staff.role];
    if (resumed) {
      state.screen = 'edit';
      renderEditor(state.editor);
      notice('Вы снова в редакторе. Проверьте свой ввод и сохраните черновик.');
    } else await go(readRoute(), { direct: true });
  }

  login.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = $('button[type="submit"]', login);
    submit.disabled = true;
    loginNote.textContent = 'Входим…';
    try {
      const form = new FormData(login);
      const result = await api('session.start', { body: { login: form.get('login'), password: form.get('password') } });
      state.token = result.token;
      tabSet(storageKey, result.token);
      login.reset();
      await enter();
    } catch (error) {
      loginNote.textContent = error.message;
    } finally { submit.disabled = false; }
  });

  $('#cms-logout').addEventListener('click', async () => {
    if (state.editor?.pending.size && !confirm('В этой вкладке есть несохранённый ввод. Выйти и закрыть форму?')) return;
    try { await api('session.end', { body: {} }); }
    catch (error) { loginNote.textContent = error.message; }
    finally { state.editor = null; state.staff = null; signOutView(); }
  });

  function setHash(route, push = false) {
    const params = new URLSearchParams();
    if (route.screen === 'edit') {
      if (route.entity) params.set('entity', route.entity);
      if (route.draft) params.set('draft', route.draft);
      if (route.revision) params.set('revision', route.revision);
    } else if (route.screen === 'history') {
      params.set('tab', 'history');
      if (route.entity) params.set('entity', route.entity);
      if (route.release) params.set('release', route.release);
    } else if (route.screen === 'export') params.set('export', route.job);
    else if (route.screen === 'job') params.set('job', route.job);
    else if (route.screen === 'preview') params.set('candidate', route.candidate);
    else params.set('tab', route.screen);
    const hash = '#' + params;
    if (hash !== location.hash) {
      if (push) history.pushState(null, '', hash);
      else history.replaceState(null, '', hash);
    }
    state.hash = hash;
  }

  async function go(route, { direct = false, back = false } = {}) {
    if ((!direct || back) && state.screen === 'edit' && state.editor?.pending.size
        && !confirm('Есть несохранённые изменения. Перейти без них?')) {
      if (back) history.pushState(null, '', state.hash || location.pathname);
      return;
    }
    clearTimeout(state.autosave);
    clearTimeout(state.poll);
    const epoch = ++state.epoch;
    state.screen = route.screen;
    state.editor = null;
    notice();
    if (!direct) setHash(route, true);
    else state.hash = location.hash;
    for (const node of document.querySelectorAll('[data-screen]')) {
      const group = route.screen === 'history' ? (route.entity ? 'entities' : 'jobs')
        : route.screen === 'edit' ? 'entities' : ['job', 'preview', 'export'].includes(route.screen) ? 'jobs' : route.screen;
      if (node.dataset.screen === group) node.setAttribute('aria-current', 'page');
      else node.removeAttribute('aria-current');
    }
    replace(view, el('p', { class: 'cms-muted' }, 'Загружаем…'));
    const alive = () => state.epoch === epoch && !app.hidden;
    try {
      if (route.screen === 'entities') await showEntities(alive);
      else if (route.screen === 'drafts') await showDrafts(alive);
      else if (route.screen === 'jobs') await showJobs(alive);
      else if (route.screen === 'export') await showExport(route.job, alive);
      else if (route.screen === 'job') await showJob(route.job, alive);
      else if (route.screen === 'history') await showHistory(route, alive);
      else if (route.screen === 'preview') await showPreview(route.candidate, alive);
      else if (route.screen === 'edit') await openEditor(route, alive);
    } catch (error) {
      if (alive()) {
        replace(view);
        report(error);
        view.append(button('К страницам', () => go({ screen: 'entities' })));
      }
    }
  }

  for (const node of document.querySelectorAll('[data-screen]')) {
    node.addEventListener('click', () => go({ screen: node.dataset.screen }));
  }

  async function pages(route, query = {}) {
    const all = [];
    let cursor;
    do {
      const data = await api(route, { query: { ...query, cursor } });
      all.push(...data.items);
      cursor = data.nextCursor;
    } while (cursor);
    return all;
  }

  async function showEntities(alive) {
    const entities = state.entities || await pages('entities.list');
    if (!alive()) return;
    state.entities = entities;
    const search = el('input', { type: 'search', placeholder: 'Название или адрес', 'aria-label': 'Поиск страниц' });
    search.value = state.filters.search;
    const kind = el('select', { 'aria-label': 'Тип страницы' }, el('option', { value: '' }, 'Все разделы'),
      Object.entries(kinds).map(([key, name]) => el('option', { value: key }, name)));
    kind.value = state.filters.kind;
    const list = el('ul', { class: 'cms-list' });
    const count = el('p', { class: 'cms-muted', role: 'status' });
    function update() {
      state.filters = { search: search.value, kind: kind.value };
      const term = search.value.trim().toLocaleLowerCase('ru');
      const found = entities.filter((item) => (!kind.value || item.kind === kind.value)
        && [pageTitle(item), item.title?.en, pathOf(item), item.slug].some((part) => part && part.toLocaleLowerCase('ru').includes(term)));
      count.textContent = found.length ? 'Найдено: ' + found.length : 'Страницы не найдены.';
      replace(list, ...found.map((item) => {
        const open = button(pageTitle(item), () => go({ screen: 'edit', entity: item.id }));
        open.append(el('small', {}, pathOf(item), item.title?.en ? ' · ' + item.title.en : ''));
        return el('li', {}, open);
      }));
    }
    search.addEventListener('input', update);
    kind.addEventListener('change', update);
    replace(view, el('h1', {}, 'Страницы'), el('div', { class: 'cms-filters' },
      el('label', {}, 'Поиск', search), el('label', {}, 'Раздел', kind)), count, list);
    update();
  }

  function download(object) {
    const data = new Blob([JSON.stringify(object, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(data);
    const link = el('a', { href: url, download: 'orgculture-draft.json' });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function portable(editor) {
    const operations = new Map((editor.draft?.operations || []).map((op) => [opKey(op), op]));
    for (const [key, op] of editor.pending) {
      if (op.op === 'clearOverride') operations.delete(key);
      else operations.set(key, op);
    }
    return { schemaVersion: 1, baseReleaseId: editor.baseReleaseId, operations: [...operations.values()] };
  }

  async function showDrafts(alive) {
    const drafts = await pages('drafts.list');
    if (!alive()) return;
    const archive = el('input', { type: 'checkbox' });
    const list = el('ul', { class: 'cms-list' });
    const empty = el('p', { class: 'cms-muted' });
    function fill(rows) {
      empty.textContent = rows.length ? '' : 'Черновиков пока нет.';
      replace(list, ...rows.map((draft) => {
        const row = button(states[draft.state] || 'Черновик', () => go({ screen: 'edit', draft: draft.id }));
        row.append(el('small', {}, 'Ревизия ' + draft.draftRevision + ' · ' + shortDate(draft.updatedAt)),
          el('small', {}, draft.targets?.map((item) => fixedNames[item.split(':')[1]] || item.split(':')[1]).join(', ') || draft.id.slice(0, 14)));
        return el('li', {}, row);
      }));
    }
    archive.addEventListener('change', async () => {
      const value = archive.checked;
      try {
        const rows = value ? await pages('drafts.list', { archived: 1 }) : drafts;
        if (alive() && archive.checked === value) fill(rows);
      } catch (error) { report(error); }
    });
    const upload = el('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Импортировать черновик JSON' });
    upload.addEventListener('change', async () => {
      try {
        const file = upload.files?.[0];
        if (!file || file.size > 64 * 1024) throw new Error('Выберите JSON-черновик до 64 КБ.');
        let draft;
        try { draft = JSON.parse(await file.text()); } catch { throw new Error('Файл не читается как JSON.'); }
        const restored = await api('draft.import', { body: { schemaVersion: draft.schemaVersion,
          baseReleaseId: draft.baseReleaseId, operations: draft.operations, draftId: 'df-' + crypto.randomUUID(), expectedDraftRevision: 0 } });
        if (alive()) await go({ screen: 'edit', draft: restored.id });
      } catch (error) { report(error); }
      finally { upload.value = ''; }
    });
    replace(view, el('h1', {}, 'Черновики'), el('label', { class: 'cms-row' }, archive, 'Показать архив'),
      has('cms.draft.write') ? el('details', { class: 'cms-tools' }, el('summary', {}, 'Импортировать черновик'), upload) : null, empty, list);
    fill(drafts);
  }

  function canWriteDraft(draft) {
    return state.capabilities.mode !== 'read_only' && has('cms.draft.write')
      && (!draft || (draft.state !== 'archived' && (draft.owner === state.staff.id || state.staff.role === 'owner'
        || draft.access.some((entry) => entry.staffId === state.staff.id && entry.access === 'write'))));
  }

  function editable(editor) {
    return !editor.historic && !editor.outdated && canWriteDraft(editor.draft);
  }

  function syncStatus(editor, status, tone = '') {
    if (editor !== state.editor || !editor.status) return;
    editor.status.textContent = status;
    editor.status.className = tone ? 'cms-' + tone : 'cms-muted';
    if (editor.save) editor.save.disabled = !editable(editor) || !editor.pending.size || Boolean(editor.saving);
    if (editor.check) editor.check.disabled = (!state.capabilities.modules.preview&&!state.releasePage) || Boolean(editor.saving) || Boolean(editor.conflict);
    if (editor.changes) {
      const changes = portable(editor).operations;
      replace(editor.changes, el('h2', {}, 'Что поменялось'),
        ...(changes.length ? changes.map((op) => el('p', { class: 'cms-difference' }, namedField(op.field))) : [el('p', { class: 'cms-muted' }, 'Изменений пока нет.')]));
    }
  }

  function normalize(raw, rule) {
    return rule.type === 'paragraphs' ? raw.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean) : raw.replace(/\s+/gu, ' ').trim();
  }

  function problem(value, rule, path) {
    if (rule.required && (!value || !value.length)) return 'Заполните обязательное поле.';
    const size = [...(Array.isArray(value) ? value.join('\n') : value)].length;
    if (size > rule.maximum) return 'Сократите до ' + rule.maximum + ' символов.';
    if (rule.type === 'media' && value && !validImage(value)) return 'Выберите файл из медиатеки.';
    if (path.endsWith('.link') && value) {
      try {
        const url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || /[\s"<>\\]/.test(value)) throw new Error();
      } catch { return 'Введите ссылку с http:// или https://.'; }
    }
    return '';
  }

  function queueField(editor, path, raw, field, hint) {
    const rule = editor.entity.fields[path];
    const value = normalize(raw, rule);
    const issue = problem(value, rule, path);
    const key = editor.entity.id + '/' + path;
    if (issue) editor.invalid.set(key, issue);
    else editor.invalid.delete(key);
    field.setAttribute('aria-invalid', issue ? 'true' : 'false');
    hint.textContent = issue || fieldHint(path, rule, value);
    const existing = editor.draft?.operations?.find((entry) => opKey(entry) === key);
    const prior = existing ? existing.value : rule.value;
    if (same(value, prior) && !editor.saving && !editor.retry) editor.pending.delete(key);
    else {
      const base = { opId: 'op-' + crypto.randomUUID(), target: editor.entity.id, field: path };
      editor.pending.set(key, same(value, rule.value) ? { ...base, op: 'clearOverride' } : { ...base, op: 'set', value });
    }
    syncStatus(editor, issue || (editor.pending.size ? 'Есть несохранённые изменения' : 'Все изменения сохранены'), issue ? 'error' : '');
    clearTimeout(state.autosave);
    if (!editor.invalid.size && editor.pending.size && navigator.onLine && !editor.conflict) {
      state.autosave = setTimeout(() => saveEditor(editor).catch(() => {}), 1800);
    }
  }

  async function saveEditor(editor) {
    if (editor.saving) return editor.saving;
    if (!editable(editor)) return editor.draft;
    if (editor.invalid.size) throw new Error(editor.invalid.values().next().value);
    if (editor.conflict) throw new Error('Сначала сравните изменения с серверной версией.');
    if (!editor.pending.size && !editor.retry) return editor.draft;
    const body = editor.retry || { schemaVersion: 1, baseReleaseId: editor.baseReleaseId,
      draftId: editor.id, expectedDraftRevision: editor.draft?.draftRevision || 0, operations: [...editor.pending.values()] };
    editor.retry = body;
    let confirmed = false;
    const saving = (async () => {
      try {
        const draft = await api('draft.save', { body });
        editor.draft = draft;
        for (const sent of body.operations) {
          const key = opKey(sent);
          if (editor.pending.get(key)?.opId === sent.opId) editor.pending.delete(key);
        }
        editor.retry = null;
        confirmed = true;
        if (editor === state.editor) setHash({ screen: 'edit', entity: editor.entity.id, draft: editor.id });
        if (draft.currentDraftRevision > draft.draftRevision) editor.conflict = true;
        return draft;
      } catch (error) {
        if (!['offline', 'session_expired', 'storage_unavailable', 'storage_busy'].includes(error.code)) editor.retry = null;
        if (error.code === 'draft_conflict' || error.code === 'head_changed') editor.conflict = true;
        syncStatus(editor, error.message, 'error');
        throw error;
      }
    })();
    editor.saving = saving;
    syncStatus(editor, 'Сохраняем черновик…');
    try {
      const result = await saving;
      return result;
    } finally {
      editor.saving = null;
      if (editor.conflict && editor === state.editor) {
        syncStatus(editor, 'Есть конфликт ревизий', 'error');
        showConflict(editor);
      }
      if (confirmed && !editor.retry && !editor.conflict) {
        syncStatus(editor, editor.pending.size ? 'Есть новый несохранённый ввод' : 'Черновик сохранён · ревизия ' + (editor.draft?.draftRevision || '—'), 'good');
        if (editor.pending.size && !editor.invalid.size && editor === state.editor) {
          clearTimeout(state.autosave);
          state.autosave = setTimeout(() => saveEditor(editor).catch(() => {}), 700);
        }
      } else if (editor.retry) syncStatus(editor, 'Сохранение не подтверждено. Повторите при подключении.', 'error');
      if (editor.save) editor.save.disabled = !editable(editor) || !editor.pending.size;
      if (editor.check) editor.check.disabled = (!state.capabilities.modules.preview&&!state.releasePage) || Boolean(editor.conflict);
    }
  }

  function showConflict(editor) {
    if (!editor.conflictBox) return;
    replace(editor.conflictBox, el('h2', {}, 'Версия черновика изменилась'),
      el('p', {}, 'Ваш ввод сохранён в этой вкладке. Сравните его с серверной версией.'),
      editor.draft ? button('Сравнить версии', async () => {
        const latest = await api('draft.get', { query: { id: editor.id } });
        if (editor !== state.editor) return;
        const remote = new Map(latest.operations.map((op) => [opKey(op), op.value]));
        const entries = [...editor.pending.values()].map((op) => {
          const base = editor.entity.fields[op.field]?.value;
          return { field: op.field, before: remote.get(opKey(op)) ?? base, after: op.op === 'set' ? op.value : base };
        });
        editor.conflictBox.append(...differences(entries, 'На сервере', 'Ваш ввод'));
      }) : null,
      button('Скачать мой ввод', () => download(portable(editor))),
      button('Открыть версию с сервера', () => go({ screen: 'edit', entity: editor.entity.id, draft: editor.draft ? editor.id : undefined })));
    editor.conflictBox.hidden = false;
  }

  async function openEditor(route, alive) {
    const draft = route.draft ? await api('draft.get', { query: { id: route.draft, revision: route.revision } }) : null;
    const id = route.entity || draft?.operations?.[0]?.target || draft?.targets?.[0] || 'fixed:home';
    const entity = await api('entity.get', { query: { id } });
    if (!alive()) return;
    state.editor = { entity, draft, id: draft?.id || 'df-' + crypto.randomUUID(),
      baseReleaseId: draft?.baseReleaseId || entity.baseReleaseId, pending: new Map(), invalid: new Map(),
      historic: Boolean(route.revision && draft.draftRevision !== draft.savedRevision),
      outdated: Boolean(draft && draft.baseReleaseId !== entity.baseReleaseId) };
    renderEditor(state.editor);
  }

  function fieldHint(path, rule, value) {
    if (rule.type === 'media') return 'Общее изображение для RU и EN';
    if (path.startsWith('seo.')) return [...text(value)].length + ' / ' + rule.maximum + ' · Пустое поле использует значение шаблона';
    return (rule.required ? 'Обязательное поле · ' : '') + 'До ' + rule.maximum + ' символов';
  }

  function mediaThumb(name, attributes = {}, full = false) {
    const img = el('img', attributes);
    if (!uploadedImage(name)) img.src = imagePath(name);
    else api('media.preview', { query: { name, size: full ? 'full' : undefined } })
      .then(({ data }) => {
        if (safePhotoData(data)) img.src = data;
      }).catch(() => { /* The filename and selection are still available. */ });
    return img;
  }

  async function checksum(buffer) {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
    return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function photoUpload(editor, path, choose) {
    const panel = el('div', { class: 'cms-media-picker', hidden: '' });
    const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', 'aria-label': 'Файл изображения' });
    const message = el('p', { class: 'cms-hint', role: 'status', 'aria-live': 'polite' });
    const progress = el('progress', { max: 100, value: 0, 'aria-label': 'Загрузка изображения', hidden: '' });
    const send = button('Отправить фото', sendPhoto);
    send.disabled = true;
    panel.append(file, send, progress, message);
    file.addEventListener('change', () => {
      send.disabled = !file.files?.length;
      send.textContent = 'Отправить фото';
      message.textContent = '';
      progress.hidden = true;
    });

    async function sendPhoto() {
      const selected = file.files?.[0];
      if (!selected || send.disabled) return;
      const mime = selected.type || ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
        webp: 'image/webp' }[selected.name.toLowerCase().split('.').at(-1)]);
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
        message.textContent = 'Выберите фото JPEG, PNG или WebP.';
        return;
      }
      if (!selected.size || selected.size > state.capabilities.limits.mediaBytes) {
        message.textContent = 'Размер фото должен быть до 20 МиБ.';
        return;
      }
      send.disabled = true;
      file.disabled = true;
      progress.hidden = false;
      progress.value = 0;
      message.textContent = 'Проверяем файл…';
      const live = () => state.editor === editor && panel.isConnected;
      try {
        const sha256 = await checksum(await selected.arrayBuffer());
        if (!live()) return;
        const session = await api('media.start', { body: { name: selected.name, bytes: selected.size, mime, sha256 } });
        const total = Math.ceil(selected.size / session.partSize);
        const received = new Set(session.received);
        let ready = session;
        if (session.state === 'uploading') {
          for (let index = 0; index < total; index++) {
            if (!live()) return;
            if (received.has(index)) continue;
            const part = await selected.slice(index * session.partSize, (index + 1) * session.partSize).arrayBuffer();
            await api('media.part', { query: { id: session.id, index, sha256: await checksum(part) }, body: part, binary: true });
            received.add(index);
            progress.value = Math.round(received.size * 100 / total);
            message.textContent = 'Принято частей: ' + received.size + ' из ' + total;
          }
        }
        for (let attempt = 0; ready.state !== 'ready' && attempt < 15 && live(); attempt++) {
          message.textContent = 'Готовим копии изображения…';
          ready = await api('media.finish', { body: { id: session.id } });
          if (ready.state === 'processing') await new Promise((resolve) => setTimeout(resolve, 2000));
        }
        if (!live()) return;
        if (ready.state !== 'ready') {
          message.textContent = 'Фото ещё обрабатывается. Можно проверить готовность повторно.';
          send.textContent = 'Проверить готовность';
          return;
        }
        progress.value = 100;
        message.textContent = 'Копии готовы.';
        file.value = '';
        choose(path === 'media.cover' ? ready.item.cover : ready.item.socialImage);
      } catch (error) {
        message.textContent = error.code === 'offline'
          ? 'Связь прервалась. Нажмите «Продолжить загрузку», когда она вернётся.'
          : error.message;
        send.textContent = 'Продолжить загрузку';
      } finally {
        file.disabled = false;
        send.disabled = !file.files?.length;
      }
    }

    return { panel, open: button('Загрузить с устройства', () => {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) file.focus();
    }) };
  }

  function cropControl(editor, path, selected, apply) {
    const slot = path === 'media.cover' ? 'cover' : 'social';
    const panel = el('div', { class: 'cms-media-picker', hidden: '' });
    let sequence = 0;
    const open = button('Кадрировать', async () => {
      if (!panel.hidden) return close(true);
      const name = selected();
      const request = ++sequence;
      const alive = () => request === sequence && state.editor === editor && panel.isConnected && selected() === name;
      const status = el('p', { class: 'cms-hint', role: 'status' }, 'Открываем исходное фото…');
      const cancel = button('Отмена', () => close(true));
      replace(panel, status, cancel);
      panel.hidden = false;
      open.setAttribute('aria-expanded', 'true');
      try {
        const source = await api('media.frame', { query: { name, slot } });
        if (alive()) render(source, name, status, cancel, alive);
      } catch (error) {
        if (alive()) status.textContent = error.message;
      }
    });
    open.setAttribute('aria-expanded', 'false');

    function close(focus = false) {
      sequence++;
      panel.hidden = true;
      open.setAttribute('aria-expanded', 'false');
      replace(panel);
      if (focus) open.focus();
    }

    function render(source, name, status, cancel, alive) {
      const presets = Object.keys(source.presets);
      const initial = source.settings || { ratio: presets[0], x: 500, y: 500, zoom: 100 };
      const ratio = el('select', {}, ...presets.map((key) => el('option', { value: key }, key)));
      ratio.value = initial.ratio;
      const slider = (min, max, value) => el('input', { type: 'range', min, max, value });
      const x = slider(0, 1000, initial.x);
      const y = slider(0, 1000, initial.y);
      const zoom = slider(100, 300, initial.zoom);
      const zoomLabel = el('span');
      const img = el('img', { alt: 'Исходное изображение для кадрирования', draggable: 'false' });
      img.src = safePhotoData(source.data) ? source.data : imagePath(source.archive);
      const box = el('div', { class: 'cms-crop-box', 'aria-hidden': 'true' });
      const surface = el('div', { class: 'cms-crop-surface' }, img, box);
      const settings = () => ({ ratio: ratio.value, x: Number(x.value), y: Number(y.value), zoom: Number(zoom.value) });
      const controls = [ratio, zoom, x, y];
      let drag = null;

      function geometry() {
        const [across, down] = source.presets[ratio.value];
        const units = Math.max(1, Math.floor(Math.min(Math.floor(source.width / across), Math.floor(source.height / down)) * 100 / Number(zoom.value)));
        const width = units * across;
        const height = units * down;
        return { width, height, travelX: source.width - width, travelY: source.height - height };
      }

      function update() {
        const { width, height, travelX, travelY } = geometry();
        const position = settings();
        box.style.left = Math.round(travelX * position.x / 1000) / source.width * 100 + '%';
        box.style.top = Math.round(travelY * position.y / 1000) / source.height * 100 + '%';
        box.style.width = width / source.width * 100 + '%';
        box.style.height = height / source.height * 100 + '%';
        zoomLabel.textContent = `Масштаб ${position.zoom}%`;
        zoom.setAttribute('aria-valuetext', `${position.zoom}%`);
        x.setAttribute('aria-valuetext', `${Math.round(position.x / 10)}%`);
        y.setAttribute('aria-valuetext', `${Math.round(position.y / 10)}%`);
      }

      for (const control of controls) control.addEventListener('input', update);
      surface.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0 || save.disabled) return;
        const rect = surface.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const { travelX, travelY } = geometry();
        drag = { id: event.pointerId, left: event.clientX, top: event.clientY, x: Number(x.value), y: Number(y.value),
          scaleX: travelX ? source.width / rect.width * 1000 / travelX : 0,
          scaleY: travelY ? source.height / rect.height * 1000 / travelY : 0 };
        surface.setPointerCapture(event.pointerId);
      });
      surface.addEventListener('pointermove', (event) => {
        if (drag?.id !== event.pointerId || save.disabled) return;
        const limit = (value) => Math.max(0, Math.min(1000, Math.round(value)));
        x.value = limit(drag.x + (event.clientX - drag.left) * drag.scaleX);
        y.value = limit(drag.y + (event.clientY - drag.top) * drag.scaleY);
        update();
      });
      surface.addEventListener('lostpointercapture', () => { drag = null; });

      const undo = source.cropped ? button('Вернуть исходный кадр', () => apply(source.base)) : null;
      const save = button('Применить кадр', async () => {
        if (save.disabled) return;
        for (const control of [...controls, save, undo].filter(Boolean)) control.disabled = true;
        status.textContent = 'Готовим новый кадр…';
        try {
          const result = await api('media.crop', { body: { name, slot, ...settings() } });
          if (alive()) apply(result.name);
        } catch (error) {
          if (alive()) status.textContent = error.message;
        } finally {
          for (const control of [...controls, save, undo].filter(Boolean)) control.disabled = false;
        }
      }, 'cms-primary');
      const format = slot === 'cover' ? el('label', {}, 'Пропорции', ratio) : el('p', { class: 'cms-hint' }, 'Формат для соцсетей · 1200 × 630 px');
      status.textContent = '';
      replace(panel, format, surface, el('p', { class: 'cms-hint' }, 'Перетащите рамку или измените положение ползунками.'),
        el('div', { class: 'cms-crop-controls' }, el('label', {}, zoomLabel, zoom), el('label', {}, 'Горизонталь', x), el('label', {}, 'Вертикаль', y)),
        status, el('div', { class: 'cms-row' }, save, undo, cancel));
      update();
      (slot === 'cover' ? ratio : zoom).focus();
    }

    return { panel, open, close };
  }

  function mediaField(editor, path, rule, initial, writable) {
    const current = el('div', { class: 'cms-media-current' });
    const picker = el('div', { class: 'cms-media-picker', hidden: '' });
    const note = el('p', { class: 'cms-hint' });
    let selected = initial;
    const framing = writable && state.capabilities.modules.mediaCrop ? cropControl(editor, path, () => selected, change) : null;
    const clear = button('Убрать изображение', () => change(''));
    const choose = button('Выбрать из медиатеки', async () => {
      if (!picker.hidden) {
        picker.hidden = true;
        toggle();
        return;
      }
      const result = await api('media.list');
      if (editor !== state.editor || !picker.isConnected) return;
      const items = result.items.map((item) => ({
        ...item, value: (path === 'media.cover' ? item.cover : item.socialImage) || item.name,
      })).filter((item) => validImage(item.value));
      const query = el('input', { type: 'search', 'aria-label': 'Поиск в медиатеке', placeholder: 'Имя файла' });
      const list = el('ul', { class: 'cms-media-list' });
      const status = el('p', { class: 'cms-hint', role: 'status' });
      function filter() {
        const term = query.value.trim().toLowerCase();
        const matches = items.filter((item) => item.name.toLowerCase().includes(term));
        status.textContent = matches.length ? 'Изображений: ' + matches.length + (matches.length > 40 ? ' · уточните поиск' : '') : 'Изображения не найдены.';
        replace(list, ...matches.slice(0, 40).map((item) => {
          const pick = button(item.name, () => change(item.value), 'cms-media-choice');
          pick.prepend(mediaThumb(item.value, { alt: '', loading: 'lazy', width: 56, height: 44 }));
          if (item.width && item.height) pick.append(el('small', {}, item.width + ' × ' + item.height));
          return el('li', {}, pick);
        }));
      }
      query.addEventListener('input', filter);
      replace(picker, el('h3', {}, 'Медиатека'), query, status, list);
      filter();
      picker.hidden = false;
      toggle();
      query.focus();
    });
    choose.setAttribute('aria-expanded', 'false');
    const toggle = () => choose.setAttribute('aria-expanded', String(!picker.hidden));
    function show(value) {
      const url = imagePath(value);
      const placeholder = path === 'media.socialImage' ? 'Используется обложка или изображение сайта' : 'Без обложки';
      replace(current, url ? mediaThumb(value, { alt: '', width: 86, height: 64 }) : null,
        el('span', {}, croppedImage(value) ? 'Кадрированное изображение' : uploadedImage(value) ? 'Загруженное изображение' : url ? value : placeholder));
      if (framing) framing.open.hidden = !url;
      clear.hidden = !value;
      toggle();
    }
    function change(value) {
      selected = value;
      framing?.close();
      queueField(editor, path, value, choose, note);
      picker.hidden = true;
      show(value);
      choose.focus();
    }
    show(initial);
    note.textContent = fieldHint(path, rule, initial);
    const upload = writable && state.capabilities.modules.mediaUpload ? photoUpload(editor, path, change) : null;
    return el('section', { class: 'cms-field' }, el('h3', {}, fieldLabel(path)), current, note,
      writable ? el('div', { class: 'cms-row' }, choose, upload?.open, framing?.open, clear) : null,
      picker, upload?.panel, framing?.panel);
  }

  function renderEditor(editor) {
    const entity = editor.entity;
    const writable = editable(editor);
    const langSwitch = el('div', { class: 'cms-switch', role: 'group', 'aria-label': 'Язык материала' });
    const fields = el('div', { class: 'cms-fields' });
    const languageButtons = {};
    for (const lang of ['ru', 'en']) {
      const switcher = button(lang.toUpperCase(), () => { state.lang = lang; renderFields(); publicLink.href = pathOf(entity, lang); });
      languageButtons[lang] = switcher;
      langSwitch.append(switcher);
    }
    function renderFields() {
      for (const [lang, node] of Object.entries(languageButtons)) node.setAttribute('aria-pressed', String(state.lang === lang));
      const matching = Object.entries(entity.fields).filter(([path]) => !langOf(path) || langOf(path) === state.lang);
      const general = [];
      const seo = [];
      for (const [i, [path, rule]] of matching.entries()) {
        if (['record','settings','editorial'].includes(rule.type)) continue;
        const id = 'cms-field-' + i;
        const hintId = id + '-hint';
        const pending = editor.pending.get(entity.id + '/' + path);
        const fromDraft = editor.draft?.operations?.find((op) => op.target === entity.id && op.field === path);
        const value = pending ? (pending.op === 'set' ? pending.value : rule.value) : (fromDraft ? fromDraft.value : rule.value);
        if (rule.type === 'media') {
          seo.push(mediaField(editor, path, rule, value, writable));
          continue;
        }
        const multiline = rule.type === 'paragraphs' || rule.maximum > 250 && !path.endsWith('.link');
        const input = el(multiline ? 'textarea' : 'input', { id, rows: multiline ? '4' : null,
          type: multiline ? null : path.endsWith('.link') ? 'url' : 'text',
          readonly: writable ? null : '', 'aria-required': String(rule.required), 'aria-describedby': hintId });
        input.value = text(value);
        const hint = el('small', { id: hintId, class: 'cms-hint' }, fieldHint(path, rule, value));
        input.addEventListener('input', () => queueField(editor, path, input.value, input, hint));
        const field = el('div', { class: 'cms-field' }, el('label', { for: id }, fieldLabel(path)), input, hint);
        (path.startsWith('seo.') ? seo : general).push(field);
      }
      const wasOpen = $('details', fields)?.open;
      const details = el('details', { class: 'cms-panel cms-seo', open: wasOpen ? '' : null },
        el('summary', {}, 'SEO и изображения'), ...seo);
      replace(fields, ...general, seo.length ? details : null);
    }
    const publicLink = el('a', { href: pathOf(entity, state.lang), target: '_blank', rel: 'noopener noreferrer' }, 'Открыть на сайте');
    editor.changes = el('aside', { class: 'cms-panel' });
    editor.conflictBox = el('section', { class: 'cms-panel', hidden: '' });
    editor.status = el('p', { role: 'status', 'aria-live': 'polite' });
    editor.save = writable ? button('Сохранить черновик', () => saveEditor(editor), 'cms-primary') : null;
    editor.check = writable || editor.draft && has('cms.review') && !editor.outdated && !editor.historic
      ? button('Проверить макет', async () => {
        let draft = await saveEditor(editor);
        if (editor.pending.size) draft = await saveEditor(editor);
        if (editor.pending.size) throw new Error('Дождитесь сохранения новой правки.');
        if (!draft) throw new Error('Внесите правку, чтобы собрать макет.');
        if(!state.capabilities.modules.preview&&state.releasePage)return state.releasePage(editor);
        const job = await api('preview.start', { body: { schemaVersion: 1, draftId: draft.id, expectedDraftRevision: draft.draftRevision } });
        await go({ screen: 'job', job: job.jobId });
      }) : null;
    const operations = editor.draft?.operations || [];
    const targets = [...new Set(operations.map((op) => op.target))];
    const switchTarget = targets.length > 1 ? el('label', {}, 'Материал в черновике',
      el('select', {}, targets.map((target) => el('option', { value: target, selected: target === entity.id ? '' : null },
        fixedNames[target.split(':')[1]] || target.split(':')[1])))) : null;
    if (switchTarget) $('select', switchTarget).addEventListener('change', (event) => go({ screen: 'edit', entity: event.target.value, draft: editor.id }));
    const comparison = editor.draft?.comparison;
    const canRebase = editor.outdated && !editor.historic && canWriteDraft(editor.draft)
      && comparison?.fields?.every((row) => ['can_merge', 'already_applied'].includes(row.status));
    const rebase = canRebase ? button('Перенести на текущую версию', async () => {
      rebase.disabled = true;
      try {
        await api('draft.rebase', { body: { schemaVersion: 1, draftId: editor.id,
          expectedDraftRevision: editor.draft.draftRevision, currentReleaseId: comparison.currentReleaseId } });
        if (editor === state.editor) await go({ screen: 'edit', entity: entity.id, draft: editor.id });
      } finally {
        rebase.disabled = false;
      }
    }, 'cms-primary') : null;
    replace(view, el('div', { class: 'cms-row' }, button('← Страницы', () => go({ screen: 'entities' })), publicLink,
      state.releasePage&&releasePages.includes(pathOf(entity,'ru').slice(1)||'home') ? button(document.documentElement.lang==='en'?'Edit and publish':'Редактор и публикация',async()=>{if(editor.pending.size)await saveEditor(editor);if(!editor.pending.size)await state.releasePage(editor)}) : null,
      state.capabilities.modules.history ? button('История публикаций', () => go({ screen: 'history', entity: entity.id })) : null),
      el('div', { class: 'cms-title-line' }, el('h1', {}, pageTitle(entity)),
        el('p', { class: 'cms-muted' }, pathOf(entity), editor.draft ? ' · ' + (states[editor.draft.state] || editor.draft.state) : '')),
      editor.draft?.restore ? el('p', { class: 'cms-hint' }, 'Восстановление по выпуску ', el('code', {}, editor.draft.restore.releaseId)) : null,
      switchTarget, langSwitch,
      editor.outdated ? el('div', { class: 'cms-alert' },
        el('p', {}, canRebase ? 'Сайт обновился. Этот черновик можно перенести на текущую версию.'
          : 'Сайт обновился. Сверьте поля перед переносом.'),
        ...differences(comparison?.fields?.map((row) => ({ ...row, before: row.current, after: row.mine })) || [], 'На сайте', 'В черновике'),
        rebase) : null,
      el('div', { class: 'cms-edit-grid' }, fields, editor.changes), editor.conflictBox,
      el('div', { class: 'cms-actions' }, editor.status,
        el('div', { class: 'cms-action-row' }, editor.save, editor.check, button('Скачать черновик', () => download(portable(editor))))),
      el('details', { class: 'cms-tools' }, el('summary', {}, 'Действия с черновиком'),
        el('div', {}, button('Передать на проверку', () => share(editor)), button('История ревизий', () => historyView(editor)),
          button('Архивировать', () => archiveDraft(editor)))));
    const tools = $('.cms-tools', view);
    const [shareButton, historyButton, archiveButton] = tools.querySelectorAll('button');
    shareButton.hidden = !writable || !has('cms.draft.share');
    archiveButton.hidden = !writable;
    historyButton.hidden = !editor.draft && !writable;
    if (editor.historic && has('cms.draft.write') && state.capabilities.mode !== 'read_only') {
      view.append(button('Создать черновик из ревизии', async () => {
        const restored = await api('draft.import', { body: { ...portable(editor),
          draftId: 'df-' + crypto.randomUUID(), expectedDraftRevision: 0 } });
        await go({ screen: 'edit', draft: restored.id, entity: editor.entity.id });
      }));
    }
    renderFields();
    syncStatus(editor, editor.draft ? 'Ревизия ' + editor.draft.savedRevision + ' · ' + shortDate(editor.draft.savedAt) : writable ? 'Изменения сохраняются в черновик' : 'Доступен просмотр');
    if (editor.conflict) showConflict(editor);
  }

  async function share(editor) {
    const draft = await saveEditor(editor);
    if (!draft) throw new Error('Сначала сохраните правку.');
    const { items } = await api('staff.reviewers');
    if (editor !== state.editor) return;
    if (!items.length) throw new Error('Других публикаторов пока нет.');
    const panel = el('section', { class: 'cms-panel' });
    const select = el('select', { 'aria-label': 'Кому передать' }, items.map((staff) => el('option', { value: staff.id }, staff.login)));
    panel.append(el('h2', {}, 'Передача на проверку'), el('label', {}, 'Публикатор', select),
      button('Передать', async () => {
        const newest = await saveEditor(editor);
        const data = await api('draft.share', { body: { schemaVersion: 1, draftId: newest.id, expectedDraftRevision: newest.draftRevision,
          staffId: select.value, access: 'review' } });
        editor.draft = data;
        panel.remove();
        syncStatus(editor, 'Передано на проверку · ревизия ' + data.draftRevision, 'good');
      }), button('Закрыть', () => panel.remove()));
    view.append(panel);
    select.focus();
  }

  async function archiveDraft(editor) {
    const draft = await saveEditor(editor);
    if (!draft || !confirm('Перенести черновик в архив?')) return;
    await api('draft.archive', { body: { schemaVersion: 1, draftId: draft.id, expectedDraftRevision: draft.draftRevision } });
    await go({ screen: 'drafts' });
  }

  async function historyView(editor) {
    const draft = editor.draft;
    if (!draft) throw new Error('Сохраните черновик, чтобы появилась история.');
    if (editor.pending.size) throw new Error('Сохраните изменения перед просмотром истории.');
    const section = el('section', { class: 'cms-panel' }, el('h2', {}, 'История черновика'));
    const select = el('input', { type: 'number', min: 1, max: draft.draftRevision, value: draft.draftRevision, 'aria-label': 'Номер ревизии' });
    section.append(el('label', {}, 'Номер ревизии', select),
      button('Открыть редакцию', () => go({ screen: 'edit', entity: editor.entity.id, draft: draft.id, revision: Number(select.value) })),
      button('Закрыть', () => section.remove()));
    view.append(section);
    select.focus();
  }

  function differences(entries, before = 'До', after = 'После') {
    return entries.map((entry) => el('section', { class: 'cms-difference' }, el('h3', {}, namedField(entry.field)),
      el('div', { class: 'cms-diff-pair' },
        el('div', {}, el('strong', {}, before), el('div', {}, text(entry.before) || 'Пусто')),
        el('div', {}, el('strong', {}, after), el('div', {}, text(entry.after) || 'Пусто')))));
  }

  const releaseType = { initial: 'Исходный выпуск', publish: 'Публикация', upgrade: 'Обновление архива', restore: 'Восстановление' };
  const historyStatus = (row, current) => row.state === 'live_verified' && row.releaseId !== current
    ? 'Подтверждён по HTTP' : states[row.state] || row.state;

  async function showHistory(route, alive) {
    const query = { target: route.entity };
    const back = () => go(route.release ? { screen: 'history', entity: route.entity }
      : route.entity ? { screen: 'edit', entity: route.entity } : { screen: 'jobs' });
    const nav = el('div', { class: 'cms-row' }, button(route.release ? '← К истории' : route.entity ? '← К материалу' : '← Публикации', back));
    if (route.release) {
      const report = await api('history.get', { query: { ...query, releaseId: route.release } });
      if (alive()) renderRelease(report, route, nav, alive);
      return;
    }
    const material = route.entity ? await api('entity.get', { query: { id: route.entity } }) : null;
    if (!alive()) return;
    const rows = el('ul', { class: 'cms-list' });
    const status = el('p', { class: 'cms-hint', role: 'status' });
    let cursor;
    let current;
    const more = button('Ещё выпуски', load);
    replace(view, el('h1', {}, material ? 'История публикаций' : 'История выпусков'), nav,
      material ? el('h2', {}, pageTitle(material)) : null, rows, status, more);
    await load();

    async function load() {
      more.disabled = true;
      status.textContent = 'Загружаем историю…';
      try {
        const page = await api('history.list', { query: { ...query, cursor, currentReleaseId: current } });
        if (!alive()) return;
        current = page.currentReleaseId;
        cursor = page.nextCursor || undefined;
        for (const row of page.items) {
          const open = button(releaseType[row.type] + ' · ' + row.releaseId, () => go({ ...route, release: row.releaseId }));
          open.append(el('small', {}, releaseDate(row.time), row.author ? ' · ' + row.author : '',
            row.releaseId === current ? ' · Текущий выпуск' : ' · ' + historyStatus(row, current)),
          row.changedFields ? el('small', {}, 'Изменено полей: ' + row.changedFields) : null);
          rows.append(el('li', {}, open));
        }
        more.hidden = !cursor;
        status.textContent = !rows.children.length && !cursor ? 'Опубликованных редакций пока нет.' : '';
      } catch (error) {
        if (alive()) status.textContent = error.message;
        if (error.code === 'head_changed' && alive()) {
          more.hidden = true;
          status.after(button('Обновить историю', () => go(route)));
        }
      } finally { more.disabled = false; }
    }
  }

  function renderRelease(report, route, nav, alive) {
    const { release, currentReleaseId, mode, fields, pages } = report;
    const reverting = mode === 'revert';
    const allowed = has('cms.publish') && state.capabilities.mode !== 'read_only';
    const choices = new Map();
    const ids = new Map();
    let busy = false;
    let stale = false;
    const status = el('p', { class: 'cms-hint', role: 'status' });
    const selectAll = button('Выбрать доступные поля', () => {
      for (const input of choices.values()) input.checked = true;
      sync();
    });
    const restore = button('Создать черновик восстановления', async () => {
      const chosen = [...choices].filter(([, input]) => input.checked).map(([{ target, field }]) => ({ target, field }));
      if (!chosen.length || busy || stale) return;
      const key = JSON.stringify(chosen);
      if (!ids.has(key)) ids.set(key, 'df-' + crypto.randomUUID());
      busy = true;
      sync();
      status.textContent = 'Создаём черновик…';
      try {
        const draft = await api('restore.start', { body: { schemaVersion: 1, draftId: ids.get(key),
          releaseId: release.releaseId, currentReleaseId, mode, target: route.entity, fields: chosen } });
        if (alive()) await go({ screen: 'edit', entity: route.entity, draft: draft.id });
      } catch (error) {
        if (alive()) {
          status.textContent = error.message;
          if (error.code === 'head_changed' || error.code === 'restore_conflict') {
            stale = true;
            status.after(button('Обновить сравнение', () => go(route)));
          }
        }
      } finally {
        busy = false;
        sync();
      }
    }, 'cms-primary');

    function sync() {
      restore.disabled = busy || stale || ![...choices.values()].some((input) => input.checked);
      selectAll.disabled = busy || stale;
      for (const input of choices.values()) input.disabled = busy || stale;
    }

    function value(row, title, value) {
      const content = row.type === 'media' && validImage(value)
        ? mediaThumb(value, { alt: title, class: 'cms-history-image', title: value }) : text(value) || 'Пусто';
      return el('div', {}, el('strong', {}, title), el('div', {}, content));
    }

    const content = fields.map((row) => {
      const select = allowed && row.status === 'available' ? el('input', { type: 'checkbox' }) : null;
      if (select) {
        select.addEventListener('change', sync);
        choices.set(row, select);
      }
      const name = namedField(row.field);
      const target = row.target.startsWith('fixed:') ? fixedNames[row.target.split(':')[1]] : row.target.split(':')[1];
      const label = route.entity ? name : target + ' · ' + name;
      return el('section', { class: 'cms-difference' }, el('h3', {}, label),
        el('div', { class: 'cms-diff-pair' }, value(row, reverting ? 'До выпуска' : 'Сейчас на сайте', row.before),
          value(row, reverting ? 'После выпуска' : 'В выбранной редакции', row.after)),
        row.status === 'conflict' ? el('div', { class: 'cms-error' }, value(row, 'Изменено позже. Сейчас на сайте', row.current))
          : row.status === 'already_restored' ? el('p', { class: 'cms-hint' }, 'Прежнее значение уже на сайте.')
            : row.status === 'unavailable' ? el('p', { class: 'cms-hint' }, 'Поле недоступно для восстановления.') : null,
        select ? el('label', { class: 'cms-row cms-history-choice' }, select, 'Восстановить поле «' + label + '»') : null);
    });
    sync();
    replace(view, el('h1', {}, releaseType[release.type]), nav, el('section', { class: 'cms-panel' },
      el('p', {}, el('code', {}, release.releaseId), ' · сайт v' + release.siteVersion),
      el('p', {}, releaseDate(release.time), release.author ? ' · ' + release.author : '', ' · ' + historyStatus(release, currentReleaseId)),
      release.verifiedAt ? el('p', { class: 'cms-hint' }, 'Проверка HTTP · ' + releaseDate(release.verifiedAt)) : null,
      release.restore ? el('p', { class: 'cms-hint' }, 'Восстановление по выпуску ', el('code', {}, release.restore.releaseId)) : null,
      pages.length ? el('details', { class: 'cms-tools' }, el('summary', {}, 'Затронутые страницы (' + pages.length + ')'),
        el('ul', { class: 'cms-list' }, pages.map((path) => el('li', {}, el('code', {}, path))))) : null),
    el('h2', {}, reverting ? 'Изменения выпуска' : 'Сравнение с текущей редакцией'),
    ...(fields.length ? content : [el('p', { class: 'cms-hint' }, reverting ? 'Редакционных изменений нет.' : 'Значения совпадают.')]),
    choices.size ? el('div', { class: 'cms-panel' }, status, el('div', { class: 'cms-row' }, selectAll, restore)) : null);
  }

  async function showJobs(alive) {
    const rows = await pages('jobs.list');
    if (!alive()) return;
    rows.sort((a, b) => b.time.localeCompare(a.time));
    const list = el('ul', { class: 'cms-list' }, rows.map((job) => {
      const open = button(states[job.state] || job.state, () => go({ screen: 'job', job: job.jobId }));
      open.append(el('small', {}, (job.type === 'upgrade' ? 'Обновление архива · ' : '') + (job.releaseId || job.jobId) + ' · ' + shortDate(job.time)));
      return el('li', {}, open);
    }));
    replace(view, el('h1', {}, 'Публикации'), state.capabilities.modules.history ?
      button('История выпусков', () => go({ screen: 'history' })) : null,
    state.capabilities.modules.export ? button('Скачать текущий образ', async () => {
      const job = await api('export.start', { body: {} });
      if (alive()) await go({ screen: 'export', job: job.jobId });
    }) : null,
    rows.length ? list : el('p', { class: 'cms-muted' }, 'Доступных выпусков пока нет.'));
  }

  async function showExport(id, alive) {
    const job = await api('export.get', { query: { id } });
    if (!alive()) return;
    const preparing = ['queued', 'building'].includes(job.state);
    const stateLabel = el('h2', {}, preparing ? 'Готовим ZIP' : job.state === 'export_ready' ? 'Архив доступен' : 'Ошибка выгрузки');
    const refresh = button('Обновить статус', async () => { clearTimeout(state.poll); await showExport(id, alive); });
    const actions = el('div', { class: 'cms-row' });
    const details = el('section', { class: 'cms-panel' }, stateLabel,
      el('p', {}, 'Выпуск ', el('code', {}, job.releaseId)),
      el('p', {}, 'Git ', el('code', {}, job.commitSha)),
      el('p', { class: 'cms-hint' }, 'Проверен по HTTP · ' + releaseDate(job.checkedAt)));
    replace(view, el('h1', {}, 'Образ сайта'), button('← Публикации', () => go({ screen: 'jobs' })), details, actions);

    if (preparing) {
      actions.append(refresh);
      state.poll = setTimeout(() => showExport(id, alive).catch((error) => { if (alive()) report(error); }), 2500);
    } else if (job.state === 'export_ready') {
      details.append(el('p', {}, 'Файлов сайта: ' + job.fileCount + ' · ' + (job.bytes / 1048576).toFixed(1) + ' МиБ'),
        el('p', {}, 'SHA-256 ', el('code', {}, job.sha256)));
      const url = new URL(endpoint);
      url.searchParams.set('r', 'cms.export.download');
      url.searchParams.set('ticket', job.downloadToken);
      const download = el('a', { href: url.href, download: '', class: 'cms-download-link', referrerpolicy: 'no-referrer' }, 'Скачать ZIP');
      actions.append(download, refresh);
      state.poll = setTimeout(() => {
        if (!alive()) return;
        stateLabel.textContent = 'Срок ссылки истёк';
        download.remove();
        refresh.textContent = 'Получить новую ссылку';
      }, Math.max(0, job.expiresAt - Date.now()));
    } else {
      details.append(el('p', { class: 'cms-error' }, errors[job.error] || 'Подготовить образ не удалось.'));
      if (job.detail?.files?.length) {
        const reason = { missing: 'файл недоступен', hash_mismatch: 'не совпал SHA-256 или размер' };
        details.append(el('ul', { class: 'cms-list' }, job.detail.files.map((file) =>
          el('li', {}, el('code', {}, file.path), ' · ' + (reason[file.reason] || file.reason)))));
      }
      if (state.capabilities.modules.export) actions.append(button('Подготовить заново', async () => {
        await api('export.start', { body: { jobId: id } });
        if (alive()) await showExport(id, alive);
      }));
    }
  }

  async function showJob(id, alive) {
    const job = await api('job.get', { query: { id } });
    if (!alive()) return;
    const awaiting = ['queued', 'building', 'committing', 'commit_unknown', 'live_pending'].includes(job.state);
    const verification = job.verification;
    const nav = el('div', { class: 'cms-row' },
      job.draftId ? button('← К черновику', () => go({ screen: 'edit', draft: job.draftId }))
        : button('← Публикации', () => go({ screen: 'jobs' })),
      button('Обновить статус', async () => { clearTimeout(state.poll); await showJob(id, alive); }));
    if (job.state === 'validated' && job.candidateId) nav.append(button('Открыть макет', () => go({ screen: 'preview', candidate: job.candidateId }), 'cms-primary'));
    if (state.capabilities.modules.history && job.releaseId && ['live_pending', 'live_verified', 'live_unconfirmed', 'superseded'].includes(job.state)) {
      nav.append(button('История выпуска', () => go({ screen: 'history', release: job.releaseId })));
    }
    if (job.type === 'publish' && ['queued', 'building'].includes(job.state) && has('cms.publish')) {
      nav.append(button('Отменить', async () => {
        if (!confirm('Отменить задачу выпуска?')) return;
        await api('job.cancel', { body: { jobId: id } });
        await showJob(id, alive);
      }));
    }
    replace(view, el('h1', {}, { preview: 'Проверка макета', upgrade: 'Обновление архива', publish: 'Публикация' }[job.type]), nav,
      el('section', { class: 'cms-panel', role: 'status' },
        el('h2', { class: job.state === 'live_verified' ? 'cms-good' : '' }, states[job.state] || job.state),
        el('p', { class: 'cms-muted' }, job.type === 'upgrade' ? 'Сайт v' + job.siteVersion : 'Ревизия ' + job.draftRevision,
          job.releaseId ? ' · ' + job.releaseId : ''),
        job.commitSha ? el('p', {}, 'Git ', el('code', {}, job.commitSha)) : null,
        job.error ? el('p', { class: 'cms-error' }, errors[job.error] || job.error) : null,
        verification ? el('p', {}, 'Проверено файлов: ' + verification.checked + ' · ' + shortDate(verification.checkedAt)) : null,
        verification?.mismatches?.length ? el('ul', { class: 'cms-list' },
          verification.mismatches.map((row) => el('li', {}, row.path + ' · ' + (
            { hash_mismatch: 'отдаётся другая версия', marker_mismatch: 'маркер ещё не обновился',
              http_unavailable: 'страница не отвечает', unexpected_status: 'неожиданный HTTP-статус' }[row.reason] || row.reason)))) : null));
    if (job.state === 'live_verified') {
      view.append(el('p', {}, el('a', { href: '/', target: '_blank', rel: 'noopener noreferrer' }, 'Открыть сайт')));
    }
    if (awaiting) state.poll = setTimeout(() => showJob(id, alive).catch((error) => { if (alive()) report(error); }), 2500);
  }

  function metadataPreview(panel, info) {
    if (!info?.title) {
      panel.hidden = true;
      return;
    }
    let image = null;
    try {
      const url = new URL(info['og:image']);
      if (url.pathname.startsWith('/images/')) image = url.pathname.slice('/images/'.length);
    } catch { /* A page may have no social image. */ }
    replace(panel,
      el('section', { class: 'cms-panel' }, el('h2', {}, 'Поиск'),
        el('p', { class: 'cms-hint' }, info.canonical),
        el('h3', {}, info.title), el('p', {}, info.description)),
      el('section', { class: 'cms-panel' }, el('h2', {}, 'Соцсети'),
        image && validImage(image) ? mediaThumb(image, { alt: info['og:image:alt'] || '', class: 'cms-social-image' }, true) : null,
        el('h3', {}, info['og:title'] || info.title), el('p', {}, info['og:description'] || info.description)));
    panel.hidden = false;
  }

  async function showPreview(id, alive) {
    const result = await api('preview.get', { query: { id } });
    if (!alive()) return;
    const files = result.changes.filter((row) => row.file.endsWith('.html'));
    const frame = el('iframe', { sandbox: '', title: 'Макет страницы', referrerpolicy: 'no-referrer' });
    const viewport = el('div', { class: 'cms-preview-viewport' }, frame);
    const seoChanged = result.comparison.some((item) => /^(seo|media)\./.test(item.field));
    const snippets = el('div', { class: 'cms-diff-pair', hidden: '' });
    const select = el('select', { 'aria-label': 'Страница макета' }, files.map((row) => {
      const route = '/' + row.file.replace(/(^|\/)index\.html$/, '$1');
      return el('option', { value: row.file }, (route.startsWith('/en/') ? 'EN ' : 'RU ') + route);
    }));
    let side = 'after';
    let previewEpoch = 0;
    let ticket = null;
    let approvedPreview = false;
    const frameNote = el('p', { class: 'cms-muted', role: 'status' });
    const sideButtons = {};
    const widthButtons = {};
    const body = { draftId: result.draftId, draftRevision: result.draftRevision, candidateId: result.id };
    const keyName = 'orgculture-cms-publish:' + result.id;
    const key = tabGet(keyName) || crypto.randomUUID();
    const publish = state.capabilities.modules.publish && has('cms.publish') ? button('Подтвердить и опубликовать', async () => {
      if(!approvedPreview||publish.disabled||side!=='after')return;
      publish.disabled = true;
      try {
        ticket ||= (await api('preview.ack', { body })).reviewToken;
        tabSet(keyName, key);
        const job = await api('publish.start', { key, body: { ...body, reviewToken: ticket } });
        await go({ screen: 'job', job: job.jobId });
      } catch (error) {
        if (['preview_required', 'preview_expired', 'head_changed'].includes(error.code)) ticket = null;
        if (alive()) report(error);
      } finally { publish.disabled = !approvedPreview; }
    }, 'cms-primary') : null;
    if (publish) publish.disabled = Boolean(files.length);
    async function loadFrame() {
      const count = ++previewEpoch;
      snippets.hidden = true;
      for (const [key, node] of Object.entries(sideButtons)) node.setAttribute('aria-pressed', String(key === side));
      if (!select.value) { approvedPreview = !files.length; if (publish) publish.disabled = !approvedPreview; return; }
      approvedPreview=false;if(publish)publish.disabled=true;
      const file = select.value;
      const change = files.find((row) => row.file === file);
      if ((side === 'before' && change?.kind === 'added') || (side === 'after' && change?.kind === 'removed')) {
        frame.removeAttribute('srcdoc');
        frameNote.textContent = 'В этой редакции страницы нет.';
        return;
      }
      approvedPreview = false;
      if (publish) publish.disabled = true;
      frameNote.textContent = 'Загружаем макет…';
      try {
        const { html, metadata } = await api('preview.get', { query: { id, file, side } });
        if (alive() && count === previewEpoch) {
          frame.srcdoc = html;
          if (seoChanged) metadataPreview(snippets, metadata);
          frameNote.textContent = '';
          approvedPreview = side==='after';
          if (publish) publish.disabled = !approvedPreview;
        }
      } catch (error) {
        if (alive() && count === previewEpoch) { frame.removeAttribute('srcdoc'); frameNote.textContent = error.message; }
      }
    }
    for (const [value, title] of [['before', 'До'], ['after', 'После']]) sideButtons[value] = button(title, () => { side = value; return loadFrame(); });
    for (const [value, title] of [[390, 'Телефон'], [1280, 'Компьютер']]) {
      widthButtons[value] = button(title, () => {
        viewport.classList.toggle('cms-preview-wide', value === 1280);
        for (const [width, node] of Object.entries(widthButtons)) node.setAttribute('aria-pressed', String(Number(width) === value));
      });
      widthButtons[value].setAttribute('aria-pressed', String(value === 390));
    }
    select.addEventListener('change', loadFrame);
    replace(view, el('div', { class: 'cms-row' }, button('← К черновику', () => go({ screen: 'edit', draft: result.draftId }))),
      el('h1', { class: 'cms-title-line' }, 'Предпросмотр'), el('p', { class: 'cms-muted' }, 'Ревизия ' + result.draftRevision),
      files.length ? el('div', { class: 'cms-panel' }, el('label', {}, 'Страница ', select),
        el('div', { class: 'cms-switch', role: 'group', 'aria-label': 'Вариант макета' }, Object.values(sideButtons)),
        el('div', { class: 'cms-switch', role: 'group', 'aria-label': 'Ширина макета' }, Object.values(widthButtons)),
        frameNote, snippets, viewport) : null,
      el('section', { class: 'cms-panel' }, el('h2', {}, 'Изменения в полях'), ...differences(result.comparison)),
      el('details', { class: 'cms-tools' }, el('summary', {}, 'Затронутые файлы'),
        el('ul', {}, result.changes.map((row) => el('li', {}, row.file)))),
      publish ? el('div', { class: 'cms-actions' }, publish) : el('p', { class: 'cms-muted' }, 'Публикация доступна публикатору и владельцу в режиме выпуска.'));
    await loadFrame();
  }

  window.addEventListener('beforeunload', (event) => {
    if (state.editor?.pending.size || state.editor?.saving) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  window.addEventListener('offline', () => {
    if (state.editor) syncStatus(state.editor, 'Нет связи. Изменения остались в этой вкладке.', 'error');
  });
  window.addEventListener('online', () => {
    if (state.editor?.pending.size && !state.editor.conflict && !state.editor.invalid.size) {
      syncStatus(state.editor, 'Связь восстановлена. Сохраняем черновик…');
      saveEditor(state.editor).catch(() => {});
    }
  });
  window.addEventListener('hashchange', () => {
    if (state.staff && state.token) go(readRoute(), { direct: true, back: true });
  });
  if (state.token) enter().catch((error) => { loginNote.textContent = error.message; });
  else api('capabilities').then((status) => {
    if (status.mode === 'disabled') loginNote.textContent = 'Редактор выключен в этой среде.';
  }).catch((error) => { loginNote.textContent = error.message; });
})();
