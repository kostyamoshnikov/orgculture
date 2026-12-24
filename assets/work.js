/* Personal workspace. No third-party requests, analytics or automatic messaging. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), view = $('#cms-view'), notice = $('#cms-alert');
  const S = {token:(()=>{try{return sessionStorage.getItem('orgculture-cms-session-v1');}catch{return null;}})(),staff:null,epoch:0,dirty:false,all:[],listPageCounts:new Map(),draftRequests:new Map(),filter:{type:'',status:'',q:''}};
  const TYPES={contact:'Контакты',organization:'Организации',project:'Проекты',deal:'Сделки',task:'Задачи',obligation:'Обязательства',note:'Заметки',communication:'Общение',event:'События',application:'Участники событий'};
  const WORK_STATUS={new:'Новая',contacted:'Связались',negotiating:'Переговоры',planned:'Запланировано',in_progress:'В работе',won:'Выиграно',lost:'Отказ',done:'Выполнено',canceled:'Отменено'};
  const EVENT_STATUS={planned:WORK_STATUS.planned,in_progress:'Идёт',done:'Состоялось',canceled:WORK_STATUS.canceled};
  const ANSWER={confirmed:'Участие подтверждено',declined:'Участие отклонено'};
  const APPLICATION_STATUS={new:'Заявка получена',...ANSWER};
  const INVITATION_STATUS={invited:'Приглашение учтено',...ANSWER,revoked:'Приглашение отозвано'};
  const PARTICIPANT_STATUS={...APPLICATION_STATUS,...INVITATION_STATUS};
  const STATUS={...WORK_STATUS,...INVITATION_STATUS};
  const ATTENDANCE={'':'Без отметки',attended:'Пришёл',no_show:'Не пришёл'};
  function statuses(type,source) {
    if (type==='event') return EVENT_STATUS;
    if (type!=='application') return WORK_STATUS;
    if (source==='invitation') return INVITATION_STATUS;
    return source==='application'?APPLICATION_STATUS:PARTICIPANT_STATUS;
  }
  const hasOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  const cloneData=value=>typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value));
  function uuid() {
    if (typeof crypto.randomUUID==='function') return crypto.randomUUID();
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64;
    bytes[8]=(bytes[8]&63)|128;
    const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  const dateText=v=>{if(!v)return '';const d=new Date(/^\d{4}-\d{2}-\d{2}$/.test(v)?v+'T12:00:00Z':v);return Number.isFinite(d.getTime())?(/^\d{4}-\d{2}-\d{2}$/.test(v)?d.toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'}):d.toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})):v;};
  function moscowInput(value) {
    if (!value) return '';
    if (value.length === 10) return value + 'T00:00';
    return new Date(value).toLocaleString('sv-SE', {timeZone:'Europe/Moscow'}).replace(' ', 'T').slice(0,16);
  }
  const node=(tag,attrs={},...children)=>{const n=document.createElement(tag);for(const [k,v]of Object.entries(attrs)){if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(v!==null&&v!==undefined)n.setAttribute(k,v);}for(const c of children.flat()){if(c!==null&&c!==undefined)n.append(typeof c==='string'?document.createTextNode(c):c);}return n;};
  function replaceContent(parent,...children) {
    children=children.filter(c=>c!==null&&c!==undefined);
    if (typeof parent.replaceChildren==='function') parent.replaceChildren(...children);
    else {
      parent.textContent='';
      parent.append(...children);
    }
  }
  const btn=(label,fn,cls='')=>{const b=node('button',{type:'button',class:cls},label);b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;b.setAttribute('aria-busy','true');try{await fn();}catch(e){error(e);}finally{b.disabled=false;b.removeAttribute('aria-busy');}});return b;};
  function onSubmit(form,fn){form.addEventListener('submit',async e=>{e.preventDefault();if(form.dataset.saving==='1')return;form.dataset.saving='1';form.setAttribute('aria-busy','true');const controls=[...form.querySelectorAll('button[type=submit]')],disabled=controls.map(b=>b.disabled);controls.forEach(b=>b.disabled=true);const fields=[...form.querySelectorAll('input,select,textarea,button[type=button]')],states=fields.map(n=>n.disabled);try{const pending=fn(e);fields.forEach(n=>n.disabled=true);await pending;}catch(e){error(e);}finally{delete form.dataset.saving;form.removeAttribute('aria-busy');controls.forEach((b,i)=>b.disabled=disabled[i]);fields.forEach((n,i)=>n.disabled=states[i]);}});}
  function edited(){S.dirty=true;}
  function canLeave(){if(!S.dirty)return true;if(!confirm('Есть несохранённые изменения. Перейти без них?'))return false;S.dirty=false;return true;}
  document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||!S.staff)return;if(S.dirty&&!canLeave()){e.preventDefault();e.stopPropagation();return;}if(a.closest('.desk-records .work-record-card'))S.listScroll={hash:S.listHash,y:window.scrollY};const u=new URL(a.href,location.href);if(u.pathname===location.pathname&&u.hash===location.hash&&a.getAttribute('href').startsWith('#')){e.preventDefault();route();}},true);
  view.addEventListener('input',e=>{if(e.target.closest('form')&&!e.target.closest('.work-filters')&&e.target.type!=='search')edited();});
  view.addEventListener('change',e=>{if(e.target.closest('form')&&!e.target.closest('.work-filters')&&e.target.type!=='search')edited();});
  view.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.target.closest('.work-filters')&&!['submit','button','checkbox','radio','file'].includes(e.target.type)){e.preventDefault();}});

  const link=(label,href)=>node('a',{href},label);
  const panel=(...c)=>node('section',{class:'cms-panel'},...c);
  const heading=t=>node('h1',{},t);
  const recordHref=id=>'#record&'+new URLSearchParams({id});
  function eventOptions(rows) {
    const events=rows.filter(r=>r.type==='event').sort((a,b)=>Number(eventPhase(a)==='past')-Number(eventPhase(b)==='past')||byTime(a,b));
    return Object.fromEntries([['','Выберите событие'],...events.map(r=>[r.id,r.title+' · '+dateText(r.start)])]);
  }
  function error(e){notice.hidden=false;notice.setAttribute('role','alert');notice.setAttribute('tabindex','-1');notice.textContent=e.message||String(e);notice.focus();notice.scrollIntoView({block:'nearest'});}
  function message(t){notice.hidden=false;notice.setAttribute('role','status');notice.textContent=t;}
  const endpoint=location.hostname==='127.0.0.1'?'/admin/site/':$('meta[name="orgculture-cms-api"]').content||new URL('../site/',location.href).href;
  async function api(route,body,params={}){
    const base=endpoint;
    const u=new URL(base,location.href);u.search=new URLSearchParams({r:'cms.'+route,...params});
    const r=await fetch(u,{method:body===undefined?'GET':'POST',headers:{...(S.token?{'X-Orgculture-Session':S.token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    const d=await r.json().catch(()=>{throw new Error('Сервер не вернул данные. Проверьте подключение к API.');});if(!r.ok){if(r.status===401&&route!=='session.start'&&route!=='session.end'){logout(false);$('#cms-login-note').textContent='Сессия завершена. Войдите ещё раз.';}if(d.reason==='confirmation_required')throw new Error('Отметить явку можно после подтверждения участия.');if(d.reason==='event_unavailable')throw new Error('Событие недоступно. Обновите список событий.');if(d.reason==='project_required')throw new Error('Для обязательства выберите связанный проект.');if(d.field==='end')throw new Error('Окончание должно быть позже или совпадать с началом.');const names={crm_conflict:'Карточка уже изменена. Обновите её перед сохранением.',forbidden:'Для этого действия недостаточно прав.',validation_failed:'Проверьте заполнение полей.',cms_read_only:'Сейчас доступен только просмотр.'};throw new Error((d.message||names[d.error]||d.error)+(d.field?' Поле: '+d.field:'')+(d.reason?' · '+d.reason:''));}return d;
  }
  const key=n=>'ok-work:'+S.staff.id+':'+n;
  function prefs(n,fallback){try{return JSON.parse(localStorage.getItem(key(n)))||fallback;}catch{return fallback;}}
  function savePrefs(n,v){try{localStorage.setItem(key(n),JSON.stringify(v));}catch{}}
  function input(form,label,value='',type='text'){
    const id='f-'+uuid(),n=node(type==='textarea'?'textarea':'input',{id,type:type==='textarea'?null:type,rows:type==='textarea'?5:null});n.value=value??'';
    n.addEventListener('input',()=>{if(type!=='search'&&!n.closest('.work-filters'))S.dirty=true;});form.append(node('div',{class:'cms-field'},node('label',{for:id},label),n));return n;
  }
  function select(form,label,values,value){const id='f-'+uuid(),n=node('select',{id});for(const [k,v]of Object.entries(values).sort(([a],[b])=>a===''?-1:b===''?1:0))n.append(node('option',{value:k},v));n.value=value??Object.keys(values)[0];n.addEventListener('change',()=>{if(!form.classList.contains('work-filters'))S.dirty=true;});form.append(node('div',{class:'cms-field'},node('label',{for:id},label),n));return n;}
  function download(name,value){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=node('a',{href:u,download:name});a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  function logout(remote=true){S.epoch++;if(remote)api('session.end',{}).catch(()=>{});S.token=null;S.staff=null;S.all=[];S.listHash=null;S.listScroll=null;S.routeHash=null;S.listPageCounts.clear();S.draftRequests.clear();S.filter={};S.media=null;replaceContent(view);notice.hidden=true;window.deskTouches.use('');try{sessionStorage.removeItem('orgculture-cms-session-v1');sessionStorage.removeItem('ok_admin');}catch{}$('#cms-app').hidden=true;$('#cms-auth').hidden=false;$('.cms-person').hidden=true;S.dirty=false;}
  async function enter(){const d=await api('session.info');S.staff=d.staff;S.permissions=d.permissions;S.cap=await api('capabilities');$('#cms-person').textContent=d.staff.login;$('#cms-app').hidden=false;$('#cms-auth').hidden=true;$('.cms-person').hidden=false;for(const a of document.querySelectorAll('.cms-nav a[href="#admin"],.cms-nav a[href="#orders"]'))a.hidden=d.staff.role!=='owner';
    $('#cms-login-note').textContent='';
    window.deskTouches.use(d.staff.id);await route();}
  onSubmit($('#cms-login'),async e=>{e.preventDefault();try{const d=await api('session.start',{login:$('#cms-login-name').value,password:$('#cms-login-password').value});$('#cms-login-password').value='';S.token=d.token;try{sessionStorage.removeItem('ok_admin');sessionStorage.setItem('orgculture-cms-session-v1',d.token);}catch{}await enter();}catch(e){$('#cms-login-note').textContent=e.message;}});
  $('#cms-logout').addEventListener('click',()=>{if(canLeave())logout();});
  window.addEventListener('beforeunload',e=>{if(S.dirty){e.preventDefault();e.returnValue='';}});
  const canWrite=()=>S.cap.mode!=='read_only'&&['owner','publisher','editor'].includes(S.staff.role);
  async function allCRM(filters={}){let items=[],cursor='';do{const d=await api('crm.list',undefined,{...filters,cursor});items.push(...d.items);cursor=d.nextCursor;}while(cursor);return items;}
  const isOwner=()=>S.staff?.role==='owner';
  const richCRM=()=>Boolean(S.cap?.modules?.crmAgenda);
  const dayKey=(v=new Date())=>!v?'':typeof v==='string'&&v.length===10?v:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date(v));
  const when=r=>dayKey(r.due||r.start);
  const displayDate=(v,options={day:'numeric',month:'long'})=>new Date(typeof v==='string'&&v.length===10?v+'T12:00:00Z':v).toLocaleDateString('ru-RU',{...options,timeZone:'Europe/Moscow'});
  const clock=v=>v&&v.length>10?moscowInput(v).slice(11):'';
  const money=n=>Number(n||0).toLocaleString('ru-RU')+' ₽';
  const openTask=r=>['task','obligation'].includes(r.type)&&!['done','canceled'].includes(r.status);
  const byTime=(a,b)=>when(a).localeCompare(when(b))||clock(a.start).localeCompare(clock(b.start));
  const newest=(a,b)=>b.updatedAt.localeCompare(a.updatedAt);
  const agenda=async()=>richCRM()?(await api('crm.agenda')).items:allCRM();
  const navLink=(label,href,css='')=>node('a',{href,class:css},label);
  const arrow=()=>node('span',{class:'desk-arrow','aria-hidden':'true'},'→');
  const kicker=t=>node('div',{class:'desk-kicker'},t);
  const caption=t=>node('p',{class:'cms-muted'},t);
  const row=(...kids)=>node('div',{class:'cms-row'},...kids);
  const empty=t=>node('p',{class:'desk-empty'},t);
  const headingRow=(title,...actions)=>node('div',{class:'desk-title'},heading(title),row(...actions));
  const slab=(...kids)=>node('section',{class:'desk-slab'},...kids);
  const metric=(name,n,href,tone='')=>node('a',{href,class:'desk-metric '+tone},node('span',{},name),node('strong',{},String(n)),arrow());
  const jump=(title,info,href)=>node('a',{class:'desk-jump',href},node('span',{},node('strong',{},title),node('small',{},info)),arrow());
  const sectionLine=(title,label,href)=>node('div',{class:'desk-line'},node('h2',{},title),label?navLink(label,href):null);
  const addButton=(label,kind,primary=false,defaults={})=>canWrite()?btn(label,()=>editCRM(null,kind,null,'application',defaults),primary?'cms-primary':''):null;
  function eventPhase(r){
    if(['canceled','done'].includes(r.status))return 'past';
    if(r.end&&(r.end.length===10?dayKey(r.end)<dayKey():Date.parse(r.end)<=Date.now()))return 'past';
    if(!r.end&&when(r)<dayKey())return 'past';
    if(r.start.length>10&&Date.parse(r.start)<=Date.now()&&(r.end||r.status==='in_progress'))return 'now';
    return 'upcoming';
  }
  function timeLine(r){
    const start=clock(r.start),end=clock(r.end);
    return [when(r)===dayKey()?'Сегодня':displayDate(when(r)),start+(r.end?' — '+(dayKey(r.end)!==when(r)?displayDate(r.end)+' ':'')+end:''),start?'МСК':''].filter(Boolean).join(' ');
  }
  async function changeStatus(r,status){
    const epoch=S.epoch;
    await api('crm.status',{id:r.id,requestId:uuid(),expectedRevision:r.revision,status});
    if(epoch!==S.epoch)return;
    const y=window.scrollY;
    await route();
    if(S.epoch===epoch+1&&notice.hidden){
      message('Статус сохранён.');
      window.scrollTo({top:y,behavior:'instant'});
    }
  }
  function taskLine(r){
    const late=when(r)<dayKey(),checked=richCRM()&&canWrite()&&r.canEdit&&openTask(r);
    const check=checked?btn('✓',()=>changeStatus(r,'done'),'desk-done'):null;
    check?.setAttribute('aria-label','Завершить задачу «'+r.title+'»');
    return node('div',{class:'desk-item'},check,node('a',{href:recordHref(r.id)},r.title),
      node('span',{class:late?'desk-late':'cms-muted'},when(r)===dayKey()?'Сегодня':displayDate(when(r),{day:'numeric',month:'short'})));
  }
  const PINS={crm:'CRM',calendar:'Афиша',content:'Материалы',settings:'Сайт',admin:'Админка',journal:'Касания',deals:'Сделки',team:'Команда'};
  function shortcuts(rows){
    const pins=prefs('pins',['crm','calendar','content']).filter(k=>hasOwn(PINS,k)&&(k!=='admin'||isOwner()));
    const lastId=prefs('last',{})?.id,last=rows.find(r=>r.id===lastId);
    const box=slab(sectionLine('Быстрый доступ'),last?jump(last.title,'Последняя карточка',recordHref(last.id)):null);
    const keys=row(...pins.map(p=>navLink(PINS[p],'#'+p,'desk-chip')),btn('Настроить',()=>{
      const choices=Object.keys(PINS).filter(p=>p!=='admin'||isOwner()).map(p=>{
        const t=node('input',{type:'checkbox',value:p});t.checked=pins.includes(p);
        return node('label',{},t,PINS[p]);
      });
      replaceContent(keys,node('fieldset',{},node('legend',{},'До четырёх разделов'),...choices),
        btn('Сохранить',()=>{const chosen=[...keys.querySelectorAll(':checked')].map(c=>c.value);
          if(chosen.length>4)throw new Error('Выберите до четырёх разделов.');
          savePrefs('pins',chosen);box.replaceWith(shortcuts(rows));}),btn('Отмена',()=>box.replaceWith(shortcuts(rows))));
    },'desk-plain'));
    box.append(keys);return box;
  }
  async function home(epoch){
    const [rows,summary]=await Promise.all([agenda(),isOwner()?api('admin.read',undefined,{section:'overview'}).catch(()=>null):null]);
    if(epoch!==S.epoch)return;
    const pending=rows.filter(openTask).sort(byTime),late=pending.filter(r=>when(r)<dayKey()),today=pending.filter(r=>when(r)===dayKey());
    const events=rows.filter(r=>r.type==='event'&&eventPhase(r)!=='past').sort(byTime);
    const next=events[0], contacts=rows.filter(r=>r.type==='contact');
    const stats=node('div',{class:'desk-metrics'},
      metric('На сегодня',today.length,'#crm&pending=1&from='+dayKey()+'&to='+dayKey()),
      metric('Просрочено',late.length,'#crm&overdue=1',late.length?'warn':''),
      metric('Контакты',contacts.length,'#crm&type=contact'),
      summary?metric('Новые заявки',summary.counts.leadsNew,'#leads&status=new'):metric('События',events.length,'#calendar'));
    const spotlight=node('a',{class:'desk-feature',href:next?recordHref(next.id):'#calendar'},
      kicker(next&&eventPhase(next)==='now'?'Идёт сейчас':'Ближайшее событие'),
      node('h2',{},next?.title||'В афише пока нет событий'),node('span',{},next?timeLine(next):'Перейти в календарь'),arrow());
    const list=slab(sectionLine('Задачи','Все '+pending.length+' →','#crm&pending=1'),
      ...(pending.length?pending.slice(0,6).map(taskLine):[empty('Открытых задач пока нет.')]));
    const orders=summary?slab(sectionLine('Заказы','Открыть →','#orders'),
      jump('Оплачено · '+summary.counts.paid,'Ждут оплаты · '+summary.counts.awaiting,'#orders'),
      ...attentionLinks(summary)):null;
    replaceContent(view,kicker(displayDate(new Date(),{weekday:'long',day:'numeric',month:'long'})+'  /  МСК'),
      headingRow('Сегодня',addButton('＋ Задача','task',true,{due:dayKey()}),addButton('＋ Контакт','contact')),
      stats,node('div',{class:'desk-split'},node('div',{class:'desk-stack'},spotlight,list),
        node('div',{class:'desk-stack'},isOwner()&&!summary?jump('Не удалось загрузить заказы','Повторить в админке','#admin'):orders,shortcuts(rows))));
  }
  function team(){
    replaceContent(view,kicker('Организованная Культурность'),heading('Команда'),
      caption(S.staff.login+' · '+({owner:'Владелец',publisher:'Публикатор',editor:'Редактор',viewer:'Наблюдатель'}[S.staff.role])+(S.cap.mode==='read_only'?' · Только просмотр':'')),
      node('div',{class:'desk-split'},
        slab(sectionLine('Работа'),jump('Задачи','Сроки и ответственные','#crm&pending=1'),jump('Сделки','Воронка и суммы','#deals'),
          jump('Общение','Звонки, встречи и письма','#crm&type=communication'),jump('Журнал касаний','Действия в интерфейсе','#journal'),
          isOwner()?jump('Админка','Заявки, доступ и резервные копии','#admin'):null),
        slab(sectionLine('Сайт'),jump('Материалы','Тексты, страницы и проекты','#content'),jump('Медиатека','Изображения и загрузки','#media'),
          jump('Настройки сайта','Меню, карта и общие элементы','#settings'),jump('Редактор и выпуск','Черновики и публикации','../site/'))));
  }
  function journal(period=7){
    const {rows,names,persistent}=window.deskTouches.report(period);
    const total=k=>rows.reduce((n,r)=>n+r[k],0);
    const buttons=[1,7,30].map(n=>{const b=btn(n===1?'Сегодня':n+' дней',()=>journal(n));b.setAttribute('aria-pressed',String(n===period));return b;});
    replaceContent(view,kicker('Команда / Интерфейс'),headingRow('Журнал касаний',...buttons),
      caption('Счётчики вашей работы с админкой и CRM '+(persistent?'в этом браузере за последние 30 дней.':'до закрытия вкладки.')+' Текст полей и имена клиентов не записываются.'),
      node('div',{class:'desk-metrics journal-metrics'},...Object.keys(names).map(k=>node('div',{class:'desk-metric'},node('span',{},names[k]),node('strong',{},String(total(k)))))),
      slab(sectionLine('По разделам'),...rows.map(r=>node('div',{class:'desk-count'},node('strong',{},r.label),node('span',{},'Нажатия · '+r.pointer+'   /   Клавиатура · '+r.keyboard+'   /   Переходы · '+r.view))),
        rows.length?null:empty('Действий пока нет.')),
      row(btn('Очистить мои счётчики',()=>{if(confirm('Очистить счётчики за все дни на этом устройстве?')){window.deskTouches.clear();journal(period);}}),link('История общения →','#crm&type=communication')));
  }
  function crmFilterLinks(params) {
    const filters = Object.entries({
      type: TYPES[params.get('type')],
      status: (params.get('type') ? statuses(params.get('type')) : STATUS)[params.get('status')],
      q: params.get('q') ? 'Поиск: ' + params.get('q') : '',
      deleted: params.get('deleted') === '1' ? 'В архиве' : '',
      pending: params.get('pending') === '1' ? 'Открытые задачи' : '',
      overdue: params.get('overdue') === '1' ? 'Просрочено' : '',
      from: params.get('from') ? 'С: ' + dateText(params.get('from')) : '',
      to: params.get('to') ? 'По: ' + dateText(params.get('to')) : '',
      link: params.get('link') ? 'Связанная карточка' : '',
      assignee: params.get('assignee') ? 'Ответственный' : ''
    }).filter(([, label]) => label);
    if (!filters.length) return null;

    const active = node('nav', {class:'cms-row work-active-filters', 'aria-label':'Применённые фильтры CRM'});
    for (const [key, label] of filters) {
      const next = new URLSearchParams(params);
      next.delete(key);
      const query=next.toString();
      active.append(node('a', {
        href: query ? '#crm&' + query : '#crm',
        'aria-label':'Снять фильтр «' + label + '»'
      }, label + ' ×'));
    }
    if (filters.length > 1) active.append(link('Сбросить все', '#crm'));
    return active;
  }

  function copyContact(value, kind) {
    const button = btn('Копировать', async () => {
      try {
        await navigator.clipboard.writeText(value);
        message('Контакт скопирован.');
      } catch {
        message('Выделите контакт в карточке и скопируйте его вручную.');
      }
    });
    button.setAttribute('aria-label', 'Копировать ' + kind + ' ' + value);
    return button;
  }

  async function crmList(epoch){
    const params=new URLSearchParams(location.hash.slice(1).replace(/^crm&?/,''));
    const filterKeys=['type','status','q','assignee','link','from','to','deleted','overdue','pending'];
    S.filter=Object.fromEntries(filterKeys.map(k=>[k,params.get(k)||'']));
    S.listHash=location.hash;const targetPages=S.listPageCounts.get(S.listHash)||1;
    const tasks=!!(S.filter.pending||S.filter.overdue);
    const form=node('form',{class:'work-filters desk-filters'});
    const type=select(form,'Раздел',tasks?{'':'Задачи и обязательства',task:'Задачи',obligation:'Обязательства'}:{'':'Все разделы',...TYPES},S.filter.type);
    const status=select(form,'Статус',{},''),q=input(form,'Поиск: имя, телефон, адрес',S.filter.q,'search');
    q.placeholder='Имя, телефон, адрес';
    function updateStatus(value){
      const choices={'':'Все статусы',...(type.value?statuses(type.value):tasks?WORK_STATUS:STATUS)};
      if(tasks){delete choices.done;delete choices.canceled;}
      replaceContent(status,...Object.entries(choices).map(([key,label])=>node('option',{value:key},label)));
      status.value=hasOwn(choices,value)?value:'';
    }
    updateStatus(S.filter.status);
    type.addEventListener('change',()=>updateStatus(status.value));
    const extra=node('details',{class:'desk-advanced'},node('summary',{},'Фильтры'));
    const fields=node('div',{class:'work-filters'});extra.append(fields);
    const deleted=select(fields,'Записи',{'':'Активные',1:'В архиве'},S.filter.deleted);
    const from=input(fields,'С даты',S.filter.from,'date'),to=input(fields,'По дату',S.filter.to,'date');
    const mine=select(fields,'Ответственный',{'':'Все сотрудники',[S.staff.id]:'Мои записи'},S.filter.assignee);
    const linked=select(fields,'Связь с карточкой',{'':'Все карточки'},'');
    const quick=(select,value)=>{if(value&&!select.value){select.append(node('option',{value},'Выбрано'));select.value=value;}};
    quick(mine,S.filter.assignee);quick(linked,S.filter.link);
    let loaded=false;
    extra.addEventListener('toggle',async()=>{
      if(!extra.open||loaded)return;
      loaded=true;
      try{
        const [items,staffData]=await Promise.all([agenda(),isOwner()?api('staff.list'):{items:[]}]);
        if(epoch!==S.epoch)return;
        for(const [field,choices] of [[mine,staffData.items.filter(s=>s.id!==S.staff.id).map(s=>[s.id,s.login])],[linked,items.sort((a,b)=>a.title.localeCompare(b.title,'ru')).map(r=>[r.id,r.title+' · '+TYPES[r.type]])]]){
          const value=field.value;
          for(const [id,label] of choices){const o=field.querySelector('option[value="'+id+'"]');if(o)o.textContent=label;else field.append(node('option',{value:id},label));}
          field.value=value;
        }
      }catch(e){loaded=false;if(epoch===S.epoch)error(e);}
    });
    fields.prepend(type.closest('.cms-field'),status.closest('.cms-field'));
    form.prepend(q.closest('.cms-field'));
    form.append(node('button',{type:'submit'},'Найти'),extra);
    fields.append(node('button',{type:'submit'},'Применить'));
    form.addEventListener('submit',e=>{
      e.preventDefault();
      if(from.value&&to.value&&from.value>to.value){error(new Error('Конечная дата раньше начальной.'));return;}
      const updated=new URLSearchParams(params);
      for(const [key,value] of Object.entries({type:type.value,status:status.value,q:q.value.trim(),deleted:deleted.value,from:from.value,to:to.value,link:linked.value,assignee:mine.value})){
        if(value)updated.set(key,value);else updated.delete(key);
      }
      const next=updated.size?'#crm&'+updated:'#crm';
      if(location.hash===next)route();else location.hash=next;
    });
    const list=node('div',{class:'work-grid desk-records'}), active=crmFilterLinks(params),result=caption('Загружаем…');
    const bar=node('nav',{class:'desk-strip','aria-label':'Быстрые разделы CRM'});
    for(const [href,label]of [['#crm','Все'],['#crm&type=contact','Контакты'],['#crm&type=organization','Организации'],['#crm&type=project','Проекты'],['#deals','Сделки'],['#crm&pending=1','Задачи'],['#crm&type=communication','Общение'],['#crm&deleted=1','Архив']]){
      const a=navLink(label,href,'desk-chip');if(href===location.hash)a.setAttribute('aria-current','page');bar.append(a);
    }
    const save=btn('Сохранить подборку',()=>{
      const name=prompt('Название подборки (раздел и статус)');
      if(name?.trim()){const saved=prefs('filters',[]).filter(x=>x.name!==name.trim().slice(0,60));
        saved.push({name:name.trim().slice(0,60),type:type.value,status:status.value,pending:S.filter.pending,overdue:S.filter.overdue});
        savePrefs('filters',saved);return route();}
    },'desk-plain');
    replaceContent(view,kicker(tasks?'CRM / Сроки':'Команда / База'),
      headingRow(tasks?'Задачи':'CRM',isOwner()?navLink('Заявки с сайта','#leads','desk-chip'):null,addButton('Добавить карточку',S.filter.type||(tasks?'task':'contact'),true)),
      bar,form,...(active?[active]:[]),node('div',{class:'desk-line'},result,save),list);
    const presets=row();
    for(const p of prefs('filters',[])){
      const f=new URLSearchParams();for(const k of ['type','status','pending','overdue'])if(p[k])f.set(k,p[k]);
      const del=btn('×',()=>{savePrefs('filters',prefs('filters',[]).filter(x=>x.name!==p.name));route();});
      del.setAttribute('aria-label','Удалить подборку '+p.name);
      presets.append(link(p.name,'#crm&'+f),del);
    }
    view.insertBefore(presets,list);
    let cursor='',loadedPages=0;
    async function more(){
      const d=await api('crm.list',undefined,{...S.filter,cursor});
      if(epoch!==S.epoch)return;
      cursor=d.nextCursor;loadedPages++;S.listPageCounts.set(S.listHash,loadedPages);
      const items=!richCRM()&&tasks?d.items.filter(openTask):d.items;
      for(const r of items)list.append(recordCard(r));
      load.hidden=!cursor;
      result.textContent='Показано '+list.childElementCount+(richCRM()||!tasks?' из '+d.total:'');
      if(!cursor&&!list.childElementCount)list.append(empty(params.size?'Ничего не найдено. Измените фильтры или сбросьте их.':'Пока нет карточек.'));
    }
    const load=btn('Показать ещё',more);load.hidden=true;view.append(load);
    await more();while(epoch===S.epoch&&cursor&&loadedPages<targetPages)await more();
    if(epoch===S.epoch&&S.listScroll?.hash===S.listHash){window.scrollTo({top:S.listScroll.y,behavior:'instant'});S.listScroll=null;}
  }
  function recordCard(r){
    const meta=[TYPES[r.type],r.city,r.due?displayDate(when(r)):r.start?timeLine(r):'',r.amount?money(r.amount):''].filter(Boolean).join(' · ');
    const state=statuses(r.type,r.participationSource)[r.status]||r.status;
    const c=panel(node('div',{class:'desk-line'},kicker(TYPES[r.type]),arrow()),
      node('a',{class:'work-card-link',href:recordHref(r.id)},r.title),
      node('span',{class:'desk-tag '+(openTask(r)&&when(r)<dayKey()?'desk-late':'')},state+(r.deleted?' · В архиве':'')),
      meta!==TYPES[r.type]?caption(meta.slice(TYPES[r.type].length+3)):null,
      r.email||r.phone?caption([r.email,r.phone].filter(Boolean).join(' · ')):r.description?caption(r.description.slice(0,130)):null);
    c.classList.add('work-record-card');return c;
  }
  function participantList(event,participants,epoch) {
    const canAdd=canWrite()&&!event.deleted;
    const section=panel(node('h2',{},'Участники события'),
      canAdd?node('div',{class:'cms-row'},
        btn('Добавить заявку',()=>editCRM(null,'application',event.id)),
        btn('Добавить приглашение',()=>editCRM(null,'application',event.id,'invitation'))):null);
    if (!participants.length) {
      section.append(node('p',{},'Участников пока нет.'));
      return section;
    }

    const summary=node('p',{class:'cms-muted','aria-live':'polite','aria-atomic':'true'});
    const filters=node('div',{class:'work-filters work-participant-filters'});
    const search=input(filters,'Имя, почта или телефон','','search');
    const source=select(filters,'Основание участия',{'':'Все',application:'По заявкам',invitation:'По приглашениям'},'');
    const status=select(filters,'Статус участия',{'':'Все',...PARTICIPANT_STATUS},'');
    const attendance=select(filters,'Явка',{'':'Все',attended:ATTENDANCE.attended,no_show:ATTENDANCE.no_show,unmarked:ATTENDANCE['']},'');
    const list=node('div');
    const pageSize=30,limits={application:pageSize,invitation:pageSize};
    const pending=new Map(), retries=new Map();
    participants.sort((a,b)=>a.title.localeCompare(b.title,'ru')||a.id.localeCompare(b.id));
    section.append(summary,filters,list);

    function rowFor(r) {
      const state=statuses(r.type,r.participationSource)[r.status];
      const name=node('a',{href:recordHref(r.id),'data-participant-id':r.id},r.title);
      const identity=node('div',{},name,node('p',{class:'cms-muted'},
        state+(r.status==='confirmed'?' · '+ATTENDANCE[r.attendance||'']:'')));
      const row=node('li',{class:'work-participant'},identity);
      if (r.status!=='confirmed'||!r.canEdit||!canWrite()) return row;

      const menu=node('select',{'aria-label':'Явка: '+r.title,'data-attendance-id':r.id},
        ...Object.entries(ATTENDANCE).map(([value,label])=>node('option',{value},label)));
      menu.value=pending.get(r.id)??r.attendance??'';
      menu.disabled=pending.has(r.id);
      menu.addEventListener('change',async()=>{
        if (pending.has(r.id)) return;
        const value=menu.value;
        const attempt=retries.get(r.id);
        const data=attempt?.attendance===value&&attempt.expectedRevision===r.revision ? attempt :
          {id:r.id,expectedRevision:r.revision,requestId:uuid(),attendance:value};
        pending.set(r.id,value);
        retries.set(r.id,data);
        menu.disabled=true;
        menu.setAttribute('aria-busy','true');
        try {
          const d=await api('crm.attendance',data);
          Object.assign(r,d.record);
          retries.delete(r.id);
          if (epoch===S.epoch) message('Явка сохранена.');
        } catch (e) {
          if (epoch===S.epoch) error(e);
        } finally {
          pending.delete(r.id);
          if (epoch===S.epoch) render({attendanceId:r.id});
        }
      });
      row.append(menu);
      return row;
    }

    function render({attendanceId,participantId}={}) {
      const confirmed=participants.filter(r=>r.status==='confirmed').length;
      const attended=participants.filter(r=>r.attendance==='attended').length;
      summary.textContent='В списке: '+participants.length+' · подтвердили: '+confirmed+' · пришли: '+attended;
      const query=search.value.trim().toLocaleLowerCase('ru'),digits=query.replace(/\D/g,'');
      const matches=participants.filter(r=>{
        const basis=r.participationSource||'application';
        if ((source.value&&basis!==source.value) || (status.value&&r.status!==status.value)) return false;
        if (attendance.value&&(r.status!=='confirmed'||(r.attendance||'unmarked')!==attendance.value)) return false;
        const phones=[r.phone,...(r.phones||[]).map(c=>c.value)];
        return !query || [r.title,r.email,...(r.emails||[]).map(c=>c.value),...phones]
          .some(value=>value?.toLocaleLowerCase('ru').includes(query)) ||
          digits.length>=4&&phones.some(value=>value?.replace(/\D/g,'').includes(digits));
      });
      replaceContent(list);
      for (const [basis,label] of [['application','По заявкам'],['invitation','По приглашениям']]) {
        const rows=matches.filter(r=>(r.participationSource||'application')===basis);
        if (!rows.length) continue;
        const limit=limits[basis];
        list.append(node('h3',{},label+' · '+rows.length),node('ul',{class:'work-participants'},...rows.slice(0,limit).map(rowFor)));
        if (rows.length>limit) list.append(btn('Показать ещё · '+label.toLocaleLowerCase('ru'),()=>{
          limits[basis]+=pageSize;
          render({participantId:rows[limit].id});
        }));
      }
      if (!matches.length) list.append(node('p',{},'По этим условиям участников нет.'));
      if (attendanceId) (list.querySelector('[data-attendance-id="'+attendanceId+'"]')||search).focus();
      if (participantId) list.querySelector('[data-participant-id="'+participantId+'"]')?.focus();
    }
    const filter=()=>{limits.application=pageSize;limits.invitation=pageSize;render();};
    search.addEventListener('input',filter);
    for (const control of [source,status,attendance]) control.addEventListener('change',filter);
    render();
    return section;
  }

  async function record(id,epoch){const d=await api('crm.get',undefined,{id});if(epoch!==S.epoch)return;const r=d.record;savePrefs('last',{id:r.id});
    const details=panel(node('h2',{},'Сведения'));for(const [name,label]of Object.entries({email:'Почта',phone:'Телефон',website:'Сайт',role:'Роль',roles:'Роли в организациях',organizationType:'Тип организации',city:'Город',due:'Срок',start:r.type==='event'?'Начало (МСК)':'Начало',end:r.type==='event'?'Окончание (МСК)':'Окончание',amount:'Сумма, ₽',terms:'Условия',capacity:'Вместимость',stage:r.type==='event'?'Площадка / адрес':'Площадка и техника',channel:'Канал общения',result:'Результат'}))if(r[name]&&!(name==='email'&&r.emails?.length)&&!(name==='phone'&&r.phones?.length)){const contact=name==='email'?link(r[name],'mailto:'+r[name]):name==='phone'&&/^\+?[\d\s().-]+$/.test(r[name])?link(r[name],'tel:'+r[name].replace(/[^+\d]/g,'')):name==='website'?link(r[name],r[name]):null;details.append(node('p',{class:'cms-row'},label+': ',contact||(r.type==='event'&&['start','end'].includes(name)?dateText(r[name]):String(r[name])),name==='email'||name==='phone'?copyContact(r[name],name==='email'?'почту':'телефон'):null));}
    for(const [kind,prefix]of [['emails','mailto:'],['phones','tel:']])for(const c of r[kind]||[]){const href=prefix+(kind==='emails'?c.value:c.value.replace(/[^+\d]/g,''));const inactive=['retired','bounced'].includes(c.status);const value=c.value+(c.extension?' доб. '+c.extension:'');details.append(node('p',{class:'cms-row'},inactive?c.value:link(c.value,href),c.extension?' доб. '+c.extension:'',c.label?' · '+c.label:'',' · '+({active:'Используется',unverified:'Уточнить',bounced:'Отказ доставки',retired:'Не использовать'}[c.status]||c.status),inactive?null:copyContact(value,kind==='emails'?'почту':'телефон')));}
    for(const u of [...r.socials,...r.documents])details.append(link(u,u));
    const applications = r.type==='event' ? d.related.filter(x=>x.type==='application'&&x.eventId===r.id) : [];
    const event = r.type==='application' ? d.related.find(x=>x.id===r.eventId) : null;
    const context = r.type==='event' ? participantList(r,applications,epoch) : r.type==='application' ? panel(
      node('h2',{},'Участие'),
      node('p',{},r.participationSource==='invitation'?'По приглашению':'По заявке'),
      r.status==='confirmed'?node('p',{},'Явка: '+ATTENDANCE[r.attendance||'']):null,
      event ? link(event.title+(event.deleted?' · В архиве':''),recordHref(event.id)) : node('p',{},'Событие недоступно.')) : null;
    const actions=row(r.sourceOrderId&&isOwner()?navLink('Заказ '+r.sourceOrderId,'#orders&id='+encodeURIComponent(r.sourceOrderId),'desk-chip'):null,r.canEdit&&canWrite()&&!r.deleted?btn('Редактировать',()=>editCRM(r),'cms-primary'):null,
      !r.deleted&&r.type!=='event'&&canWrite()?btn('Поставить задачу',()=>editCRM(null,'task',r.id)):null,
      r.canEdit&&canWrite()&&richCRM()&&!r.deleted&&['task','obligation'].includes(r.type)?btn(openTask(r)?'Завершить':'Вернуть в работу',()=>changeStatus(r,openTask(r)?'done':'in_progress')):null,
      r.canEdit&&canWrite()?btn(r.deleted?'Восстановить':'В архив',async()=>{
        const reason=r.deleted?'':prompt('Причина архивирования');if(!r.deleted&&!reason)return;
        await api(r.deleted?'crm.recover':'crm.delete',{id:r.id,expectedRevision:r.revision,requestId:uuid(),...(!r.deleted?{reason}:{})});
        if(S.epoch===epoch)await route();
      },'desk-plain'):null);
    const related=d.related.filter(x=>x.id!==event?.id&&!applications.includes(x)).sort(newest);
    const overview=node('div',{class:'desk-stack'},actions,r.description?slab(node('p',{class:'desk-note'},r.description)):null,
      details.childElementCount>1?details:null,r.type==='application'?context:null,
      slab(sectionLine('Ближайшая задача'),d.nextTask?recordCard(d.nextTask):caption('Открытых задач нет.')),
      slab(sectionLine('Связанные записи',!r.deleted?'Все →':'','#crm&link='+encodeURIComponent(r.id)),
        !r.deleted&&canWrite()?row(...['task','note','communication','deal'].filter(t=>t!=='task'||r.type==='event').map(t=>
          btn({task:'Поставить задачу',note:'Добавить заметку',communication:'Зафиксировать общение',deal:'Добавить сделку'}[t],()=>editCRM(null,t,r.id)))):null,
        node('div',{class:'work-grid'},...related.slice(0,6).map(recordCard))),
      node('details',{class:'desk-slab'},node('summary',{},'История изменений'),...d.events.map(e=>node('p',{},historyText(e,r)))));
    const here=r.type==='event';
    replaceContent(view,row(link('← Вернуться к CRM',S.listHash||'#crm'),here?link('Календарь','#calendar'):null),
      heading(r.title),caption(TYPES[r.type]+' · '+statuses(r.type,r.participationSource)[r.status]+(r.deleted?' · В архиве':'')));
    if(!here){view.append(overview);return;}
    const n=applications.length,inv=applications.filter(x=>x.participationSource==='invitation').length;
    const confirmed=applications.filter(x=>x.status==='confirmed').length,attended=applications.filter(x=>x.attendance==='attended').length;
    const stats=slab(sectionLine('Статистика участия'),
      ...[['Заявки',n-inv],['Приглашения',inv],['Подтвердили',confirmed],['Пришли',attended]].map(([name,value])=>
      node('div',{class:'desk-count'},node('span',{},name),node('strong',{},String(value)))),
      caption(confirmed?'Явка среди подтвердивших · '+Math.round(100*attended/confirmed)+'%':'Подтверждений пока нет.'));
    const tabs=node('nav',{class:'desk-strip','aria-label':'Карточка события'});
    const selected=new URLSearchParams(location.hash.split('&').slice(1).join('&')).get('tab')||'overview';
    for(const [key,label] of [['overview','Обзор'],['stats','Статистика'],['people','Участники']]){
      const a=navLink(label,recordHref(r.id)+'&tab='+key,'desk-chip');if(key===selected)a.setAttribute('aria-current','page');tabs.append(a);
    }
    view.append(tabs);
    if(selected==='stats')view.append(stats);
    else if(selected==='people')view.append(context);
    else {if(!r.deleted)overview.insertBefore(jump('Участники · '+n,'Подтвердили · '+confirmed+' / Пришли · '+attended,recordHref(r.id)+'&tab=people'),actions.nextSibling);view.append(overview,context);}
  }
  function historyText(entry,r) {
    if(entry.action==='status'&&entry.change)return [dateText(entry.at),WORK_STATUS[entry.change.from]+' → '+WORK_STATUS[entry.change.to],entry.actor===S.staff.id?'Вы':'Сотрудник'].join(' · ');
    const action={save:'Сохранено',delete:'В архив',restore:'Восстановлено',attendance:'Явка обновлена'}[entry.action]||entry.action;
    const detail=entry.participation;
    const status=detail&&statuses(r.type,r.participationSource)[detail.status];
    const attendance=detail?.status==='confirmed'?ATTENDANCE[detail.attendance]:null;
    return [dateText(entry.at),action,status,attendance,entry.actor===S.staff.id?'Вы':'Сотрудник',entry.reason].filter(Boolean).join(' · ');
  }

  function channelEditor(form,kind,old){
    const label=kind==='emails'?'Почта':'Телефоны',legacy=kind==='emails'?'email':'phone',rows=old?.[kind]||((old?.[legacy])?[{id:'ch-'+uuid(),value:old[legacy],label:'',primary:true,status:'active',extension:''}]:[]),area=node('div'),entries=[];
    const p=node('details',{class:'cms-panel',open:''},node('summary',{},label+' · несколько контактов'));p.append(area);form.append(p);
    function add(row){if(entries.length>=20)throw new Error('Допускается до 20 контактов каждого типа.');const box=panel(),value=input(box,kind==='emails'?'Адрес почты':'Номер телефона',row.value,kind==='emails'?'email':'tel'),purpose=input(box,'Назначение: например, пресса или бухгалтерия',row.label||''),status=select(box,'Состояние',{active:'Используется',unverified:'Нужно уточнить',bounced:'Отказ доставки',retired:'Больше не использовать'},row.status||'active'),primary=select(box,'Основной контакт',{no:'Нет',yes:'Да'},row.primary?'yes':'no'),extension=kind==='phones'?input(box,'Добавочный',row.extension||''):null;
      const entry={box,read:()=>({id:row.id,value:value.value,label:purpose.value,status:status.value,primary:primary.value==='yes',extension:extension?.value||''})};entries.push(entry);primary.addEventListener('change',()=>{if(primary.value==='yes')for(const e of entries)if(e!==entry)e.primary.value='no';});entry.primary=primary;box.append(btn('Убрать контакт',()=>{entries.splice(entries.indexOf(entry),1);box.remove();S.dirty=true;}));area.append(box);
    }rows.forEach(add);p.append(btn('Добавить '+(kind==='emails'?'адрес':'телефон'),()=>{add({id:'ch-'+uuid(),value:'',primary:entries.length===0});S.dirty=true;}));const read=()=>entries.map(e=>e.read());read.panel=p;return read;
  }
  async function editCRM(old,type='contact',related,initialSource='application',defaults={}){if(!canWrite()||!canLeave())return;const epoch=++S.epoch;const dataset=await agenda();if(epoch!==S.epoch)return;S.all=dataset;type=old?.type||type;const form=node('form',{class:'cms-fields'});const back=location.hash||'#home';
    const title=old?'Изменить карточку':type==='event'?'Новое событие':type==='application'?(initialSource==='invitation'?'Новое приглашение':'Новая заявка'):'Новая карточка';
    window.scrollTo({top:0,behavior:'instant'});replaceContent(view,link('← Назад',back),heading(title),form);form.classList.add('desk-edit');
    if(defaults.sourceOrderId)form.before(caption('Заказ '+defaults.sourceOrderId+' · Укажите действие, срок и ответственного. Контакты клиента останутся в заказе.'));
    const controls={};
    const kind=select(form,'Раздел',TYPES,type);kind.disabled=!!old||!!defaults.sourceOrderId;
    const event = select(form,'Событие',eventOptions(S.all),related||'');
    const source=select(form,'Основание участия',{application:'Заявка',invitation:'Приглашение'},old?.participationSource||initialSource);
    const labels={title:'Название / имя',description:'Описание / заметка',email:'Почта',phone:'Телефон',website:'Сайт (https://)',city:'Город',organizationType:'Тип организации',role:'Должность / роль',roles:'Роли в организациях',capacity:'Вместимость',stage:'Размеры сцены, техника, контакт и особенности',amount:'Сумма, ₽',terms:'Условия и обязательства сторон',channel:'Канал общения',result:'Результат общения'};
    for(const [name,label]of Object.entries(labels)){controls[name]=input(form,label,old?.[name]??defaults[name]??'', ['description','terms','stage','roles'].includes(name)?'textarea':['amount','capacity'].includes(name)?'number':name==='email'?'email':'text');if(name==='title')controls[name].required=true;}
    const channels={emails:channelEditor(form,'emails',old),phones:channelEditor(form,'phones',old)};
    if(channels){controls.email.closest('.cms-field').hidden=true;controls.phone.closest('.cms-field').hidden=true;}
    controls.status=select(form,'Статус',statuses(type,source.value),old?.status);
    const attendance=select(form,'Явка',ATTENDANCE,old?.attendance||'');
    function updateAttendance() {
      attendance.disabled=attendance.closest('.cms-field').hidden=kind.value!=='application'||controls.status.value!=='confirmed';
    }
    controls.status.addEventListener('change',updateAttendance);
    for(const [name,label]of [['due','Срок задачи'],['start','Начало'],['end','Окончание']]){
      const timed=type==='event'&&name!=='due';
      controls[name]=input(form,label+(timed?' (МСК)':''),timed?moscowInput(old?.[name])||defaults[name]||'':old?.[name]?.slice(0,10)||defaults[name]||'',timed?'datetime-local':'date');
    }
    for(const [name,label]of [['socials','Соцсети: по одной HTTPS-ссылке на строку'],['documents','Документы: по одной HTTPS-ссылке на строку']])controls[name]=input(form,label,(old?.[name]||[]).join('\n'),'textarea');
    const relations=node('fieldset',{},node('legend',{},'Связи с карточками'));const selected=[];
    const relationSearch=input(form,'Найти связанную карточку','','search');
    relationSearch.addEventListener('input',()=>{for(const row of relations.querySelectorAll('label'))row.hidden=!row.textContent.toLowerCase().includes(relationSearch.value.toLowerCase());});
    for(const r of S.all.filter(r=>r.id!==old?.id)){const c=node('input',{type:'checkbox'});c.checked=(old?.links||(type==='application'?[]:[related])).includes(r.id);relations.append(node('label',{},c,' '+r.title+' · '+TYPES[r.type]));selected.push([r.id,c]);}form.append(relations);
    let staff=[];if(S.staff.role==='owner')staff=(await api('staff.list')).items.filter(x=>x.active);else staff=[S.staff];if(epoch!==S.epoch)return;
    if(old?.assignee&&!staff.some(s=>s.id===old.assignee))staff.push({id:old.assignee,login:'Текущий ответственный'});
    controls.assignee=select(form,'Ответственный',Object.fromEntries(staff.map(s=>[s.id,s.login])),old?.assignee||S.staff.id);
    const share=node('fieldset',{},node('legend',{},'Доступ сотрудникам')),shared=[];share.hidden=!staff.some(s=>s.id!==S.staff.id)||!isOwner();for(const s of staff.filter(x=>x.id!==S.staff.id)){const c=node('input',{type:'checkbox'});c.checked=old?.sharedWith.includes(s.id)||false;share.append(node('label',{},c,' '+s.login));shared.push([s.id,c]);}form.append(share);
    function updateKind(){
      const t=kind.value,person=['contact','organization'].includes(t),sets={
        contact:['title','description','email','phone','city','role','roles','website','socials'],organization:['title','description','email','phone','website','city','organizationType','capacity','stage','socials'],project:['title','description','website','city','start','end','amount','terms','documents'],deal:['title','description','city','due','start','end','amount','terms','documents','result'],task:['title','description','due','start','end','result','documents'],obligation:['title','description','due','start','end','amount','terms','documents','result'],note:['title','description'],communication:['title','description','channel','result','start','documents'],
        event:['title','description','city','stage','start','end'],application:['title','description','email','phone']};
      const currentStatus=controls.status.value;
      const statusOptions=statuses(t,source.value);
      replaceContent(controls.status,...Object.entries(statusOptions).map(([value,label])=>node('option',{value},label)));
      controls.status.value=hasOwn(statusOptions,currentStatus)?currentStatus:Object.keys(statusOptions)[0];
      event.disabled=event.closest('.cms-field').hidden=t!=='application'||Boolean(old);
      event.required=!event.disabled;
      source.disabled=source.closest('.cms-field').hidden=t!=='application'||Boolean(old);
      controls.title.labels[0].textContent=t==='application'?'Имя участника':labels.title;
      updateAttendance();
      for(const [name,label] of [['start','Начало'],['end','Окончание']]){
        const control=controls[name],timed=t==='event';
        const nextType=timed?'datetime-local':'date';
        if (control.type!==nextType){
          const day=control.value.slice(0,10);
          control.type=nextType;
          control.value=day&&timed?day+'T00:00':day;
        }
        control.labels[0].textContent=label+(timed?' (МСК)':'');
      }
      controls.start.required=t==='event';
      controls.stage.labels[0].textContent=t==='event'?'Площадка / адрес':labels.stage;
      const allowed=new Set([...(sets[t]||[]),'status','assignee']);for(const [name,c]of Object.entries(controls)){const hidden=!allowed.has(name)||(person&&channels&&['email','phone'].includes(name));c.closest('.cms-field').hidden=hidden;c.disabled=Boolean(hidden);}
      if(channels){channels.emails.panel.hidden=!person;channels.phones.panel.hidden=!person;for(const n of [...channels.emails.panel.querySelectorAll('input,select'),...channels.phones.panel.querySelectorAll('input,select')])n.disabled=!person;}controls.due.required=['task','obligation'].includes(t);
    }kind.addEventListener('change',updateKind);source.addEventListener('change',updateKind);updateKind();
    const submit=node('button',{type:'submit',class:'cms-primary'},'Сохранить карточку');
    form.insertBefore(controls.status.closest('.cms-field'),event.closest('.cms-field'));
    form.insertBefore(controls.assignee.closest('.cms-field'),relationSearch.closest('.cms-field'));
    const saveBar=row(submit,link('Отмена',back));saveBar.classList.add('desk-save');form.append(saveBar);const id=old?.id||'cr-'+uuid(),requestId=uuid();
    onSubmit(form,async e=>{e.preventDefault();submit.disabled=true;try{const value={};for(const [k,n]of Object.entries(controls)){if(n.disabled){if(old&&hasOwn(old,k))value[k]=old[k];continue;}value[k]=['amount','capacity'].includes(k)?Number(n.value||0):['socials','documents'].includes(k)?n.value.split('\n').map(x=>x.trim()).filter(Boolean):n.value;}if(channels&&['organization','contact'].includes(kind.value)){value.emails=channels.emails();value.phones=channels.phones();}
    if(kind.value==='event')for(const field of ['start','end']){
      if(value[field])value[field]=new Date(value[field]+'+03:00').toISOString();
    }
    if (kind.value==='application') {
      if (!old) Object.assign(value,{eventId:event.value,participationSource:source.value});
      if (!attendance.disabled) value.attendance=attendance.value;
    }
    if(defaults.sourceOrderId&&richCRM()&&kind.value==='task')value.sourceOrderId=defaults.sourceOrderId;
    value.links=selected.filter(([,c])=>c.checked).map(([id])=>id);value.sharedWith=S.staff.role==='owner'?shared.filter(([,c])=>c.checked).map(([id])=>id):(old?.sharedWith||[]);const d=await api('crm.save',{id,type:kind.value,expectedRevision:old?.revision||0,requestId,record:value});if(epoch===S.epoch){S.dirty=false;const next=recordHref(d.record.id);if(location.hash===next)await route();else location.hash=next;}}catch(e){error(e);}finally{submit.disabled=false;}});S.dirty=false;
  }
  async function calendar(epoch,params){
    const rows=(await agenda()).filter(r=>r.due||r.start).sort(byTime);
    if(epoch!==S.epoch)return;
    const today=dayKey(),date=params.get('date')||'';
    const selected=/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))?date:'';
    const month=/^\d{4}-(0[1-9]|1[012])$/.test(params.get('month'))?params.get('month'):(selected||today).slice(0,7);
    const [y,m]=month.split('-').map(Number);
    const shift=i=>'#calendar&month='+new Date(Date.UTC(y,m-1+i,1)).toISOString().slice(0,7);
    const days=node('div',{class:'desk-days'},...['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>node('small',{},d)));
    for(let i=(new Date(month+'-01T12:00Z').getUTCDay()+6)%7;i>0;i--)days.append(node('span'));
    const counts=new Map();
    for(const r of rows)counts.set(when(r),(counts.get(when(r))||0)+1);
    for(let i=1;i<=new Date(Date.UTC(y,m,0)).getUTCDate();i++){
      const date=month+'-'+String(i).padStart(2,'0'),n=counts.get(date)||0;
      days.append(node('a',{href:'#calendar&date='+date,class:(n?'busy ':'')+(date===today?'today ':'')+(date===selected?'selected':''),
        'aria-label':displayDate(date)+' · записей '+n,'aria-current':date===selected?'date':null},String(i)));
    }
    const monthPanel=slab(node('div',{class:'desk-line'},node('a',{href:shift(-1),'aria-label':'Предыдущий месяц'},'←'),
      node('h2',{},displayDate(month+'-01',{month:'long',year:'numeric'})),node('a',{href:shift(1),'aria-label':'Следующий месяц'},'→')),
      days,row(navLink('Сегодня','#calendar&date='+today,'desk-chip'),navLink('Все даты','#calendar','desk-chip')));
    const past=params.get('period')==='past';
    const periodRows=rows.filter(r=>selected?when(r)===selected:params.has('month')?when(r).startsWith(month):
      (r.type==='event'?eventPhase(r)==='past':when(r)<today)===past);
    if(past)periodRows.reverse();
    const list=slab(sectionLine(selected?displayDate(selected):params.has('month')?'Весь месяц':past?'Прошедшие':'Ближайшие'),
      row(navLink('Ближайшие','#calendar','desk-chip'),navLink('Прошедшие','#calendar&period=past','desk-chip'),navLink('Все события','#crm&type=event','desk-chip')));
    const area=node('div');
    function draw(filter=''){
      const found=periodRows.filter(r=>!filter||(filter==='task'?['task','obligation'].includes(r.type):r.type===filter));
      let limit=0;
      replaceContent(area);
      const more=btn('Показать ещё',append);
      function append(){
        more.remove();
        for(const r of found.slice(limit,limit+40)){
          const tag=r.type==='event'&&eventPhase(r)==='now'?'Идёт сейчас':statuses(r.type,r.participationSource)[r.status];
          area.append(jump(r.title,timeLine(r)+' · '+tag,recordHref(r.id)));
        }
        limit+=40;
        if(found.length>limit)area.append(more);
      }
      append();
      if(!found.length)area.append(empty('На эти даты записей нет.'));
    }
    const filters=node('div',{class:'work-filters'});
    const type=select(filters,'Показывать',{'':'Все записи',event:'События',task:'Задачи и обязательства',deal:'Сделки',project:'Проекты'},'');
    type.addEventListener('change',()=>draw(type.value));
    draw();list.append(filters,area);
    replaceContent(view,kicker('Внутренний календарь / МСК'),
      headingRow('Афиша',addButton('Создать событие','event',true,selected?{start:selected+'T18:00'}:{}),addButton('＋ Задача','task',false,{due:selected||today})),
      node('div',{class:'desk-split calendar-split'},monthPanel,list));
  }
  async function deals(epoch){
    const rows=await allCRM({type:'deal'});
    if(epoch!==S.epoch)return;
    const lanes=[['Новые',['new']],['Переговоры',['contacted','negotiating']],['В работе',['planned','in_progress']],['Успешные',['won','done']],['Закрытые',['lost','canceled']]];
    const total=rs=>money(rs.reduce((n,r)=>n+r.amount,0));
    const board=node('div',{class:'desk-board'});
    for(const [label,states] of lanes){
      const group=rows.filter(r=>states.includes(r.status));
      const col=slab(kicker(label+' · '+group.length),node('h2',{},total(group)));
      for(const r of group){
        const card=node('div',{class:'desk-deal'},navLink(r.title,recordHref(r.id)),
          node('strong',{},money(r.amount)),r.due?caption('До '+displayDate(r.due)):null);
        if(richCRM()&&canWrite()&&r.canEdit){
          const sel=node('select',{'aria-label':'Этап сделки «'+r.title+'»'},...Object.entries(WORK_STATUS).map(([k,v])=>node('option',{value:k},v)));
          sel.value=r.status;
          sel.addEventListener('change',async()=>{sel.disabled=true;try{await changeStatus(r,sel.value);}catch(e){sel.disabled=false;sel.value=r.status;if(epoch===S.epoch)error(e);}});
          card.append(sel);
        }else card.append(caption(WORK_STATUS[r.status]));
        col.append(card);
      }
      if(!group.length)col.append(empty('Нет сделок'));
      board.append(col);
    }
    replaceContent(view,kicker('CRM / Воронка'),headingRow('Сделки',navLink('Списком','#crm&type=deal','desk-chip'),addButton('＋ Сделка','deal',true)),
      caption('В работе с учётом переговоров и новых сделок · '+total(rows.filter(r=>!['won','done','lost','canceled'].includes(r.status)))),board);
  }
  async function content(epoch){let rows=[],cursor='';do{const d=await api('entities.list',undefined,{cursor});rows.push(...d.items);cursor=d.nextCursor;}while(cursor);if(epoch!==S.epoch)return;
    replaceContent(view,heading('Материалы сайта'),link('Черновики, макет, история и выпуск →','../site/#tab=drafts'),node('div',{class:'cms-row'},...['text','project','page'].map(k=>canWrite()?btn('Создать '+{text:'текст',project:'проект',page:'страницу'}[k],()=>editContent(null,k)):null)));
    const list=node('div',{class:'work-grid'});for(const r of rows.filter(r=>['text','project','page'].includes(r.kind)))list.append(panel(btn(r.title?.ru||r.slug,async()=>{const epoch=S.epoch;const d=await api('entity.get',undefined,{id:r.id});if(epoch===S.epoch)await editContent(d,r.kind);}),node('p',{},r.id+(r.state==='withdrawn'?' · Снят':''))));view.append(list);
  }
  function bilingualFields(form,label,value={},type='text'){return Object.fromEntries(['ru','en'].map(lang=>[lang,input(form,label+' · '+lang.toUpperCase(),value[lang]||'',type)]));}
  const readBi=c=>({ru:c.ru.value,en:c.en.value});
  function blockEditor(form,rows=[]){const blocks=cloneData(rows),area=node('div'),editors=[];form.append(node('h2',{},'Составные блоки'),area);
    function add(b){const p=panel(),title=b.type==='text'?bilingualFields(p,'Заголовок',b.title||{}):null,body=b.type!=='buttons'?bilingualFields(p,b.type==='photo'?'Подпись':'Текст',b.type==='photo'?b.caption:b.body||{},'textarea'):null;const visible=select(p,'Показывать',{'yes':'Да','no':'Нет'},b.visible?'yes':'no');let image,alt,mode,links;
      if(b.type==='photo'){image=mediaSelect(p,'Фотография',b.image||'');alt=bilingualFields(p,'Описание фотографии',b.alt||{});mode=select(p,'Размещение',{cover:'Заполнить',whole:'Целиком'},b.mode||'whole');}
      if(b.type==='buttons')links=linkEditor(p,b.links||[]);
      const entry={id:b.id,type:b.type,p,read:()=>({id:b.id,type:b.type,visible:visible.value==='yes',...(b.type==='text'?{title:readBi(title),body:readBi(body)}:b.type==='photo'?{image:image.value,alt:readBi(alt),caption:readBi(body),mode:mode.value}:{links:links()})})};editors.push(entry);p.prepend(node('h3',{},({text:'Текст',photo:'Фото',buttons:'Кнопки'}[b.type])));p.append(btn('Выше',()=>{const i=editors.indexOf(entry);if(i>0){[editors[i-1],editors[i]]=[editors[i],editors[i-1]];replaceContent(area,...editors.map(x=>x.p));S.dirty=true;}}),btn('Удалить блок',()=>{editors.splice(editors.indexOf(entry),1);p.remove();S.dirty=true;}));area.append(p);}
    for(const b of blocks)add(b);form.append(node('div',{class:'cms-row'},...['text','photo','buttons'].map(t=>btn('Добавить '+{text:'текст',photo:'фото',buttons:'кнопки'}[t],()=>{if(editors.length>=20)throw new Error('Допускается до 20 блоков.');add({id:'block-'+uuid(),type:t,visible:true,title:{ru:'',en:''},body:{ru:'',en:''},caption:{ru:'',en:''},alt:{ru:'',en:''},links:[]});S.dirty=true;}))));return ()=>editors.map(e=>e.read());
  }
  function linkEditor(form,rows=[],limit=8){const area=node('div'),editors=[];form.append(area);function add(row){if(editors.length>=limit)throw new Error('Достигнут предел ссылок.');const p=panel(),labels=bilingualFields(p,'Подпись ссылки',row.label),href=input(p,'Адрес: /pages/example/ или https://…',row.href||'');const visible=select(p,'Показывать',{yes:'Да',no:'Нет'},row.visible===false?'no':'yes');const entry={p,read:()=>({id:row.id,label:readBi(labels),href:href.value,visible:visible.value==='yes'})};editors.push(entry);p.append(btn('Выше',()=>{const i=editors.indexOf(entry);if(i){[editors[i-1],editors[i]]=[editors[i],editors[i-1]];replaceContent(area,...editors.map(x=>x.p));S.dirty=true;}}),btn('Убрать ссылку',()=>{editors.splice(editors.indexOf(entry),1);p.remove();S.dirty=true;}));area.append(p);}for(const row of rows)add(row);form.append(btn('Добавить ссылку',()=>{add({id:'link-'+uuid(),label:{ru:'',en:''},href:''});S.dirty=true;}));return ()=>editors.map(e=>e.read());}
  async function saveDraft(base,operations,epoch=S.epoch){const fingerprint=JSON.stringify({base,operations});if(!S.draftRequests.has(fingerprint))S.draftRequests.set(fingerprint,{schemaVersion:1,draftId:'df-'+uuid(),expectedDraftRevision:0,baseReleaseId:base,operations:operations.map(o=>({opId:'op-'+uuid(),op:'set',...o}))});const payload=S.draftRequests.get(fingerprint),draftId=payload.draftId;const d=await api('draft.save',payload);if(epoch!==S.epoch)return d;S.dirty=false;message('Черновик сохранён. Проверьте обе языковые версии перед выпуском.');view.querySelector('[data-saved-draft]')?.remove();const savedPanel=panel(link('Открыть черновик и проверить макет →','../site/#draft='+encodeURIComponent(draftId)+'&entity='+encodeURIComponent(operations[0].target)));savedPanel.dataset.savedDraft=draftId;view.append(savedPanel);return d;}
  async function editContent(entity,kind){if(!canLeave())return;const epoch=++S.epoch;S.media=(await api('media.list')).items;if(epoch!==S.epoch)return;const old=entity?.fields?.record?.value;const f=node('form',{class:'cms-fields'});replaceContent(view,link('← Материалы','#content'),heading(old?'Изменить материал':'Новый материал'),f);const slug=input(f,'Адрес латиницей: только буквы, цифры и дефис',old?.slug||'');slug.pattern='[a-z0-9]+(-[a-z0-9]+)*';slug.required=true;slug.disabled=!!old;
    const state=select(f,'Публикация',{published:'Опубликовать',withdrawn:'Снять с публикации'},old?.state||'published');const local={};
    for(const lang of ['ru','en']){const p=panel(node('h2',{},lang.toUpperCase())),l=old?.locale?.[lang]||{};local[lang]={title:input(p,'Заголовок',l.title||''),kicker:input(p,'Краткое описание',l.kicker||'','textarea'),paragraphs:input(p,'Текст: абзацы через пустую строку',(l.paragraphs||[]).join('\n\n'),'textarea'),link:input(p,'Внешняя ссылка',l.link||''),link_label:input(p,'Подпись внешней ссылки',l.link_label||'')};
      if(kind==='text')local[lang].tag=select(p,'Категория',lang==='ru'?Object.fromEntries(['фильм','спектакль','альбом','балет','заметки','концерт','лекция','пространство','сериал','читка','эссе'].map(x=>[x,x])):Object.fromEntries(['Film','Play','Album','Ballet','Notes','Concert','Lecture','Space','Series','Reading','Essay'].map(x=>[x,x])),l.tag||'');
      if(kind==='project'){local[lang].role=input(p,'Роль',l.role||'');local[lang].period=input(p,'Период',l.period||'');local[lang].facts=input(p,'Факты: подпись | значение, по одному на строку',(l.facts||[]).map(x=>x.join(' | ')).join('\n'),'textarea');}f.append(p);}
    const cover=mediaSelect(f,'Обложка',old?.cover||''),social=mediaSelect(f,'Изображение для соцсетей',old?.socialImage||''),order=input(f,'Порядок',old?.order||0,'number');f.append(link('Открыть медиатеку и загрузку в редакторе','../site/'));
    const getBlocks=blockEditor(f,old?.blocks||[]),getLinks=linkEditor(f,old?.links||[],6);
    let incoming;const incomingId='menu-'+uuid();if(!old&&kind==='page'){incoming=bilingualFields(f,'Подпись новой страницы в меню (обязательно)',{ru:'',en:''});for(const c of Object.values(incoming)){c.required=true;c.maxLength=80;}}
    if(!canWrite()){f.querySelectorAll('input,textarea,select,button').forEach(x=>x.disabled=true);return;}
    f.append(node('button',{type:'submit',class:'cms-primary'},'Сохранить черновик'));
    onSubmit(f,async e=>{e.preventDefault();try{const id=kind+':'+slug.value,record={...(old||{}),id,kind,slug:slug.value,state:state.value,cover:cover.value||null,socialImage:social.value||null,order:Number(order.value),blocks:getBlocks(),links:getLinks(),locale:{}};
      for(const [lang,c]of Object.entries(local)){const l={...(old?.locale?.[lang]||{}),slug:slug.value};for(const [k,n]of Object.entries(c))l[k]=k==='paragraphs'?n.value.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean):k==='facts'?n.value.split('\n').filter(Boolean).map(x=>x.split('|').map(v=>v.trim())):n.value||(['link','link_label'].includes(k)?null:'');record.locale[lang]=l;}
      const incomingLabel=incoming?readBi(incoming):null;const pageSlug=record.slug;const cap=await api('capabilities'),ops=[{target:id,field:'record',value:record}];if(incoming){const cfg=await api('entity.get',undefined,{id:'settings:site'}),settings=cfg.fields.content.value;if(!settings.menu.length)settings.menu=[{id:'menu-texts',label:{ru:'Тексты',en:'Texts'},href:'/texts/',visible:true}];settings.menu.push({id:incomingId,label:incomingLabel,href:'/pages/'+pageSlug+'/',visible:true});ops.push({target:'settings:site',field:'content',value:settings});}await saveDraft(cap.base.releaseId,ops,epoch);
    }catch(e){error(e);}});S.dirty=false;
  }
  function cultureCsv(text) {
    const clean = text.replace(/^\uFEFF/, '');
    const separator = clean.split(/\r?\n/, 1)[0].includes(';') ? ';' : ',';
    const records = [];
    let row = [], field = '', quoted = false, afterQuote = false;
    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      if (quoted) {
        if (ch === '"' && clean[i + 1] === '"') { field += '"'; i += 1; }
        else if (ch === '"') { quoted = false; afterQuote = true; }
        else field += ch;
      } else if (ch === separator || ch === '\r' || ch === '\n') {
        row.push(field.trim()); field = ''; afterQuote = false;
        if (ch !== separator) {
          if (row.some(Boolean)) records.push(row);
          row = [];
          if (ch === '\r' && clean[i + 1] === '\n') i += 1;
        }
      } else if (ch === '"' && !field && !afterQuote) quoted = true;
      else if (afterQuote || ch === '"') throw new Error('Неверные кавычки в CSV.');
      else field += ch;
    }
    if (quoted) throw new Error('В CSV осталась незакрытая кавычка.');
    row.push(field.trim());
    if (row.some(Boolean)) records.push(row);
    const header = records.shift() || [];
    if (new Set(header).size !== header.length || !['ID','Раздел','Название','Год'].every(key => header.includes(key)) ||
        !header.some(key => ['Автор','Автор/режиссёр/исполнитель'].includes(key)) || !records.length || records.length > 1000) {
      throw new Error('Нужен CSV карты с заголовками и числом записей от 1 до 1 000.');
    }
    const ids = new Set();
    const items = records.map((values, i) => {
      if (values.length !== header.length) throw new Error('Проверь число столбцов в записи ' + (i + 2));
      const data = Object.fromEntries(header.map((key, j) => [key, values[j]]));
      const tidy = value => (value || '').replace(/\s+/g, ' ').trim();
      const item = { id: tidy(data.ID).toLowerCase(), category: tidy(data['Раздел']), title: tidy(data['Название']),
        creator: tidy(data['Автор'] || data['Автор/режиссёр/исполнитель']), year: Number(data['Год']),
        route: tidy(data['Линия интереса'] || 'Без маршрута'),
        reason: tidy(data['Почему'] || data['Почему начать с этого'] || data['Краткое описание']),
        source: tidy(data['Источник данных'] || data['Источник']), review: tidy(data['Рецензия']) };
      if (!['films','series','books','albums','tracks'].includes(item.category) || !item.id.startsWith(item.category + '-') ||
          !/^[a-z0-9]+(?:-[a-z0-9]+){1,7}$/.test(item.id) || item.id.length > 55 || ids.has(item.id) ||
          !item.title || !item.creator || !item.reason || !Number.isInteger(item.year) || item.year < 1000 || item.year > 2100) {
        throw new Error('Проверь ID, формат, автора, год и описание в записи ' + (i + 2));
      }
      ids.add(item.id);
      return item;
    });
    const columns = {
      route: header.includes('Линия интереса'),
      source: header.includes('Источник данных') || header.includes('Источник'),
      review: header.includes('Рецензия')
    };
    return {items, columns};
  }


  function cultureImportPlan(publishedById, rows, selected, mode, columns) {
    const next = mode === 'merge' ? new Map(publishedById) : new Map();
    let added = 0, updated = 0;
    for (const row of rows) {
      if (!selected.has(row.id)) continue;
      const current = publishedById.get(row.id);
      const item = {...row};
      if (current && mode === 'merge') {
        for (const [field, present] of Object.entries(columns)) {
          if (!present) item[field] = current[field];
        }
      }
      if (!current) added += 1;
      else if (Object.keys(item).some(field => item[field] !== current[field])) updated += 1;
      next.set(row.id, item);
    }
    const originalIds = [...publishedById.keys()];
    const removed = originalIds.filter(id => !next.has(id)).length;
    const value = [...next.values()];
    const orderChanged = mode === 'replace' && !added && !removed &&
      value.some((row, index) => row.id !== originalIds[index]);
    return {value, added, updated, removed, orderChanged};
  }

  async function cultureEditor() {
    if (!canLeave()) return;
    const epoch = ++S.epoch;
    const target = 'section:culture';
    const entity = await api('entity.get', undefined, {id:target});
    let published = entity.fields.content.value;
    if (published === null) {
      const response = await fetch('../../assets/culture-map.json', {cache:'no-store'});
      if (!response.ok) throw new Error('Текущую подборку не удалось прочитать.');
      published = (await response.json()).items;
    }
    if (!Array.isArray(published)) throw new Error('Текущий каталог вернулся в неизвестном формате.');
    if (epoch !== S.epoch) return;

    const publishedById = new Map(published.map(row => [row.id, row]));
    const form = node('form', {class:'cms-fields'});
    const summary = node('p', {class:'cms-muted', 'aria-live':'polite'});
    const preview = node('div', {class:'work-grid'});
    const writable = canWrite();
    let items = published;
    let columns = {};
    let selected = new Set(publishedById.keys());
    let imported = false, pending = false, importId = 0;
    const mode = writable ? select(form, 'Способ сохранения', {
      merge:'Добавить и обновить выбранные',
      replace:'Заменить карту выбранными'
    }, 'merge') : null;
    const submit = writable ? node('button', {type:'submit', class:'cms-primary'}, 'Сохранить черновик карты') : null;
    const file = writable ? node('input', {type:'file', accept:'.csv,text/csv'}) : null;
    const plan = () => cultureImportPlan(publishedById, items, selected, mode?.value || 'merge', columns);

    function showSummary() {
      if (!writable) {
        summary.textContent = 'Карточек в карте: ' + published.length;
        return;
      }
      const changes = plan();
      summary.textContent = 'Выбрано ' + selected.size + ' · новых ' + changes.added +
        ' · обновится ' + changes.updated + ' · снимется ' + changes.removed +
        ' · всего после выпуска ' + changes.value.length +
        (changes.orderChanged ? ' · порядок изменится' : '');
      submit.disabled = pending || !changes.value.length ||
        !(changes.added || changes.updated || changes.removed || changes.orderChanged);
    }

    function draw() {
      replaceContent(preview, ...items.map(row => {
        const check = node('input', {type:'checkbox'});
        check.checked = selected.has(row.id);
        check.disabled = !writable;
        check.addEventListener('change', () => {
          if (check.checked) selected.add(row.id); else selected.delete(row.id);
          S.dirty = true;
          showSummary();
        });
        const previous = publishedById.get(row.id);
        const badge = imported ? node('p', {class:'cms-muted'}, previous ? 'Есть в карте' : 'Новая карточка') : null;
        return panel(node('label', {class:'cms-row'}, check, node('strong', {}, row.title)), badge,
          node('p', {class:'cms-muted'}, row.creator + ' · ' + row.year + ' · ' + row.route),
          node('p', {}, row.reason), row.source ? node('p', {class:'cms-muted'}, row.source) : null,
          row.review ? node('p', {class:'cms-muted'}, row.review) : null);
      }));
      showSummary();
    }

    if (writable) {
      const hint = node('p', {class:'cms-muted'});
      function showMode() {
        hint.textContent = mode.value === 'merge'
          ? 'Порядок карты сохранится. Совпавшие ID обновятся, новые появятся в конце.'
          : 'В новую редакцию войдут выбранные карточки. Остальные будут сняты при публикации.';
        showSummary();
      }
      mode.addEventListener('change', () => {S.dirty = true; showMode();});
      file.addEventListener('change', async () => {
        const input = file.files[0];
        if (!input) return;
        file.value = '';
        const attempt = ++importId;
        pending = true;
        showSummary();
        try {
          if (input.size > 700000) throw new Error('Загрузи CSV размером до 700 КБ.');
          const next = cultureCsv(await input.text());
          if (epoch !== S.epoch || attempt !== importId) return;
          items = next.items;
          columns = next.columns;
          selected.clear();
          imported = true;
          S.dirty = true;
          draw();
          message('CSV открыт. Отметь карточки для черновика.');
        } catch (errorValue) {
          if (epoch === S.epoch && attempt === importId) error(errorValue);
        } finally {
          if (attempt === importId) {pending = false; showSummary();}
        }
      });
      const all = btn('Выбрать все', () => {
        selected = new Set(items.map(row => row.id)); S.dirty = true; draw();
      });
      form.append(node('label', {}, 'Открыть CSV', file), hint, all, summary, preview, submit);
      showMode();
      onSubmit(form, async () => {
        const {value, added, updated, removed, orderChanged} = plan();
        if (pending || !value.length || !(added || updated || removed || orderChanged)) return;
        if (new TextEncoder().encode(JSON.stringify(value)).length + 1024 > (S.cap.limits?.requestBytes || 65536)) {
          throw new Error('Черновик карты превышает лимит запроса. Проверь объём итоговой подборки.');
        }
        await saveDraft(entity.baseReleaseId, [{target, field:'content', value}], epoch);
      });
    } else {
      form.append(summary, preview);
    }
    replaceContent(view, link('← Общие элементы','#settings'), heading('Культурная карта'), form);
    draw();
  }

  async function editorial(target){
    if(!canLeave())return;const epoch=++S.epoch;const d=await api('entity.get',undefined,{id:target});if(epoch!==S.epoch)return;const value=cloneData(d.fields.content.value),f=node('form',{class:'cms-fields'});
    replaceContent(view,link('← Общие элементы','#settings'),heading({'section:faq':'Вопросы и ответы','section:mentions':'Упоминания','section:context':'Контекст текстов','section:home-production':'Блок работы на главной'}[target]),f);
    const readers=[];
    if(target==='section:faq'){
      const area=node('div');f.append(area);
      function add(row){const p=panel(),q={},lead={},points={};if(row.prices)p.append(node('p',{class:'cms-muted'},'Цены в этом ответе берутся из каталога услуг.'));if(row.needs_account)p.append(node('p',{class:'cms-muted'},'Вопрос виден после подключения кабинета.'));for(const lang of ['ru','en']){q[lang]=input(p,'Вопрос · '+lang.toUpperCase(),row['q_'+lang]||'');lead[lang]=input(p,'Ответ · '+lang.toUpperCase(),row['lead_'+lang]||'','textarea');points[lang]=input(p,'Пункты ответа: один на строку · '+lang.toUpperCase(),(row['points_'+lang]||[]).map(x=>Array.isArray(x)?x[1]:x).join('\n'),'textarea');}
        const entry={p,read:()=>({...row,...Object.fromEntries(['ru','en'].flatMap(l=>[['q_'+l,q[l].value],['lead_'+l,lead[l].value],['points_'+l,points[l].value.split('\n').filter(Boolean).map((v,i)=>Array.isArray(row['points_'+l]?.[i])?['account',v]:v)]]))})};readers.push(entry);p.append(btn('Выше',()=>{const i=readers.indexOf(entry);if(i){[readers[i-1],readers[i]]=[readers[i],readers[i-1]];replaceContent(area,...readers.map(x=>x.p));}}),btn('Снять вопрос',()=>{readers.splice(readers.indexOf(entry),1);p.remove();}));area.append(p);}
      value.forEach(add);f.append(btn('Добавить вопрос',()=>add({id:'faq-'+uuid(),q_ru:'',q_en:'',lead_ru:'',lead_en:'',points_ru:[],points_en:[],links_ru:[],links_en:[]})));
    }else if(target==='section:mentions'){
      const area=node('div');f.append(area);function add(row){const p=panel(),controls={};for(const lang of ['ru','en'])for(const k of ['title','source','subject','author','note'])controls[k+'_'+lang]=input(p,({title:'Название',source:'Источник',subject:'О чём',author:'Автор',note:'Примечание'}[k])+' · '+lang.toUpperCase(),row[k+'_'+lang]||'',k==='note'?'textarea':'text');controls.url=input(p,'Ссылка',row.url||'');controls.date=input(p,'Дата материала',row.date||'','date');controls.checked=input(p,'Дата проверки',row.checked||'','date');controls.kind=select(p,'Категория',{press:'СМИ',venue:'Площадка',project:'Проект',author:'Автор'},row.kind||'press');controls.publish=select(p,'Видимость',{yes:'Опубликовано',no:'Скрыто'},row.publish?'yes':'no');const entry={read:()=>({...row,...Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,k==='publish'?c.value==='yes':c.value]))})};readers.push(entry);area.append(p);}value.mentions.forEach(add);f.append(btn('Добавить упоминание',()=>{const max=Math.max(0,...value.mentions.map(r=>Number(r.id.split('-')[1])));const id='OKM-'+String(max+readers.length-value.mentions.length+1).padStart(3,'0');add({id,publish:false});}));
    }else if(target==='section:home-production'){
      for(const lang of ['ru','en']){const p=panel(node('h2',{},lang.toUpperCase())),r=value[lang],controls={};for(const k of ['h2','lede','projects_label','more','brief','faq'])controls[k]=input(p,({h2:'Заголовок',lede:'Вводный текст',projects_label:'Подпись проектов',more:'Подробнее',brief:'Бриф',faq:'FAQ'}[k]),r[k],k==='lede'?'textarea':'text');controls.services=input(p,'Направления: название | описание',r.services.map(x=>x.join(' | ')).join('\n'),'textarea');readers.push({read:()=>[lang,Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,k==='services'?c.value.split('\n').filter(Boolean).map(x=>x.split('|').map(v=>v.trim())):c.value]))]});f.append(p);}
    }else{
      for(const [slug,r] of Object.entries(value)){if(slug.startsWith('_'))continue;const p=node('details',{class:'cms-panel'},node('summary',{},slug)),controls={};for(const [k,v]of Object.entries(r))controls[k]=input(p,k,v,k.startsWith('fact')?'textarea':'text');readers.push({read:()=>[slug,Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,c.value]))]});f.append(p);}
    }
    f.append(node('button',{type:'submit',class:'cms-primary'},'Сохранить черновик'));if(!canWrite())f.querySelectorAll('button,input,textarea,select').forEach(x=>x.disabled=true);
    onSubmit(f,async e=>{e.preventDefault();try{let next;if(target==='section:faq')next=readers.map(r=>r.read());else if(target==='section:mentions')next={...value,mentions:readers.map(r=>r.read())};else next={...value,...Object.fromEntries(readers.map(r=>r.read()))};await saveDraft(d.baseReleaseId,[{target,field:'content',value:next}]);}catch(e){error(e);}});S.dirty=false;
  }
  function mediaSelect(form,label,value){const options={'':'Без изображения'};for(const item of S.media||[]){if(item.cover){options[item.cover]=item.name+' · обложка';if(item.socialImage)options[item.socialImage]=item.name+' · соцсети';}else options[item.name]=item.name;}if(value&&!hasOwn(options,value))options[value]='Текущий кадр';return select(form,label,options,value);}
  async function materialList(){let rows=[],cursor='';do{const d=await api('entities.list',undefined,{cursor});rows.push(...d.items);cursor=d.nextCursor;}while(cursor);return rows.filter(x=>['text','project'].includes(x.kind)&&x.state!=='withdrawn');}
  function collectionEditor(form,label,value,limit,kind){
    const p=panel(node('h2',{},label)),mode=select(p,'Способ подбора',{auto:'Автоматически',manual:'Вручную'},value===null?'auto':'manual'),items=[...(value||[])],area=node('div');
    const byId=Object.fromEntries(S.materials.filter(x=>x.kind===kind).map(x=>[x.id,x.title.ru]));const choose=select(p,'Материал',byId);p.append(btn('Добавить в подборку',()=>{if(!choose.value)return;if(items.length>=limit)throw new Error('Допускается до '+limit+' материалов.');if(!items.includes(choose.value)){items.push(choose.value);mode.value='manual';render();S.dirty=true;}}),area);form.append(p);
    function render(){replaceContent(area,...items.map((id,i)=>panel(node('p',{},byId[id]||'Недоступный материал'),btn('Выше',()=>{if(i){[items[i-1],items[i]]=[items[i],items[i-1]];render();S.dirty=true;}}),btn('Убрать',()=>{items.splice(i,1);render();S.dirty=true;}))));}render();return()=>mode.value==='auto'?null:[...items];
  }
  async function settings(epoch){S.media=(await api('media.list')).items;S.materials=await materialList();const d=await api('entity.get',undefined,{id:'settings:site'});if(epoch!==S.epoch)return;const value=d.fields.content.value,f=node('form',{class:'cms-fields'});replaceContent(view,heading('Общие элементы сайта'),node('div',{class:'cms-row'},...Object.entries({'section:faq':'Вопросы и ответы','section:mentions':'Упоминания','section:context':'Контекст текстов','section:home-production':'Блок работы на главной'}).map(([id,label])=>btn(label,()=>editorial(id)))),node('p',{class:'cms-muted'},'Изменения публикуются вместе с черновиком после проверки макета.'),f);
    view.querySelector('.cms-row').append(btn('Культурная карта', cultureEditor));
    const m=panel(node('h2',{},'Главное меню'));f.append(m);const menu=linkEditor(m,value.menu,10);
    const mobile=panel(node('h2',{},'Меню на телефоне')),mobileMode=select(mobile,'Порядок',{same:'Повторять главное меню',custom:'Свой порядок'},value.mobileMenu===null?'same':'custom'),mobileItems=[...(value.mobileMenu||value.menu.map(x=>x.id))],mobileArea=node('div');mobile.append(mobileArea);f.append(mobile);
    function drawMobile(){replaceContent(mobileArea,...mobileItems.map((id,i)=>panel(node('p',{},menu().find(x=>x.id===id)?.label.ru||'Новый пункт'),btn('Выше',()=>{if(i){[mobileItems[i-1],mobileItems[i]]=[mobileItems[i],mobileItems[i-1]];drawMobile();S.dirty=true;}}),btn('Скрыть на телефоне',()=>{mobileItems.splice(i,1);drawMobile();S.dirty=true;}))));}drawMobile();mobile.append(btn('Добавить недостающие пункты меню',()=>{for(const row of menu())if(!mobileItems.includes(row.id))mobileItems.push(row.id);mobileMode.value='custom';drawMobile();S.dirty=true;}));
    const contacts=panel(node('h2',{},'Публичные контакты'));f.append(contacts);const readContacts=linkEditor(contacts,value.contacts,8);
    const cols=[];for(let i=0;i<4;i++){const old=value.footer[i],p=panel(node('h2',{},'Колонка подвала '+(i+1)));const title=bilingualFields(p,'Заголовок',old?.title||{}),links=linkEditor(p,old?.links||[],8);f.append(p);cols.push({old,title,links});}
    const sections=[];for(const name of ['home','about','production','manifesto','recommendations','contacts','press']){const old=value.sections[name]||{title:{},lead:{},blocks:[]},p=node('details',{class:'cms-panel'},node('summary',{},({home:'Главная',about:'Автор',production:'Продюсирование',manifesto:'Манифест',recommendations:'Рекомендации',contacts:'Контакты',press:'Пресс-кит'}[name])));f.append(p);sections.push({name,title:bilingualFields(p,'Дополнительный заголовок',old.title),lead:bilingualFields(p,'Вводный текст',old.lead,'textarea'),blocks:blockEditor(p,old.blocks)});}
    const collections={};for(const [k,label]of Object.entries({homeTexts:'Тексты на главной',homeRecommendations:'Рекомендации на главной',projects:'Проекты в подборке'}))collections[k]=collectionEditor(f,label,value.collections[k],k==='projects'?50:3,k==='projects'?'project':'text');
    const banner=panel(node('h2',{},'Информационная плашка'));f.append(banner);const enabled=select(banner,'Показывать плашку',{no:'Нет',yes:'Да'},value.banner?'yes':'no'),body=bilingualFields(banner,'Текст',value.banner?.body||{},'textarea'),label=bilingualFields(banner,'Подпись ссылки',value.banner?.label||{}),href=input(banner,'Ссылка',value.banner?.href||''),pages=node('fieldset',{},node('legend',{},'Где показывать'));const bannerChecks=[];for(const [id,name]of Object.entries({home:'Главная',about:'Автор',production:'Продюсирование',manifesto:'Манифест',recommendations:'Рекомендации',contacts:'Контакты',press:'Пресс-кит'})){const c=node('input',{type:'checkbox'});c.checked=value.banner?.pages.includes(id)||false;pages.append(node('label',{},c,' '+name));bannerChecks.push([id,c]);}banner.append(pages);
    f.append(node('button',{type:'submit',class:'cms-primary'},'Сохранить черновик сайта'));if(!canWrite())f.querySelectorAll('input,textarea,select,button').forEach(x=>x.disabled=true);
    onSubmit(f,async e=>{e.preventDefault();try{const c={...value,menu:menu(),mobileMenu:mobileMode.value==='same'?null:mobileItems.filter(id=>menu().some(x=>x.id===id)),contacts:readContacts(),footer:cols.filter(x=>x.title.ru.value||x.title.en.value).map(x=>({id:x.old?.id||'col-'+uuid(),title:readBi(x.title),links:x.links()})),sections:Object.fromEntries(sections.filter(x=>x.title.ru.value||x.title.en.value||x.lead.ru.value||x.lead.en.value||x.blocks().length).map(x=>[x.name,{title:readBi(x.title),lead:readBi(x.lead),blocks:x.blocks()}])),collections:Object.fromEntries(Object.entries(collections).map(([k,v])=>[k,v()])),banner:enabled.value==='yes'?{body:readBi(body),label:readBi(label),href:href.value,pages:bannerChecks.filter(([,c])=>c.checked).map(([id])=>id)}:null};await saveDraft(d.baseReleaseId,[{target:'settings:site',field:'content',value:c}]);}catch(e){error(e);}});S.dirty=false;
  }
  async function staff(){
    if(!canLeave())return;const epoch=++S.epoch;
    if(S.staff.role!=='owner')throw new Error('Доступ владельца.');
    const d=await api('staff.list');if(epoch!==S.epoch)return;const f=node('form',{class:'cms-fields'}),formTitle=node('h2',{},'Добавить сотрудника');
    replaceContent(view,link('← Админка','#admin'),heading('Сотрудники и доступ'),...d.items.map(s=>panel(node('h2',{},s.login),node('p',{},({owner:'Владелец',publisher:'Публикатор',editor:'Редактор',viewer:'Наблюдатель'}[s.role]||s.role)+' · '+(s.active?'Доступ открыт':'Заблокирован')),s.role!=='owner'?btn(s.active?'Заблокировать':'Разблокировать',async()=>{await api('staff.update',{login:s.login,expectedRightsVersion:s.rightsVersion,active:!s.active});await staff();}):null,s.role!=='owner'?btn('Сменить роль или пароль',()=>edit(s)):null)),panel(formTitle,f));
    function edit(s){if(!canLeave())return;formTitle.textContent=s?'Изменить доступ сотрудника':'Добавить сотрудника';replaceContent(f);const login=input(f,'Логин',s?.login||''),role=select(f,'Права',{viewer:'Наблюдатель',editor:'Редактор',publisher:'Публикатор'},s?.role||'viewer'),password=input(f,'Пароль: минимум 12 символов','','password');login.disabled=!!s;login.required=true;password.required=!s;password.minLength=12;
      f.append(node('button',{type:'submit',class:'cms-primary'},'Сохранить доступ'));f.onsubmit=async e=>{e.preventDefault();if(f.dataset.saving==='1')return;f.dataset.saving='1';try{await api('staff.update',{login:login.value,expectedRightsVersion:s?.rightsVersion||0,role:role.value,...(password.value?{password:password.value}:{})});S.dirty=false;await staff();}catch(e){error(e);}finally{delete f.dataset.saving;}};
    }edit(null);if(!canWrite()){view.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);f.hidden=true;formTitle.hidden=true;}S.dirty=false;
  }
  function attentionLinks(d){
    const labels={npd_todo:'Нужен чек НПД',npd_cancel_todo:'Аннулировать чек',leads_new:'Новые заявки',amount_mismatch:'Расхождение суммы'};
    return d.attention.slice(0,5).map(x=>jump(labels[x.kind]||'Проверить заказ',String(x.id||x.count||''),x.kind==='leads_new'?'#leads&status=new':'../#order='+encodeURIComponent(x.id)));
  }
  async function admin(epoch){
    const d=await api('admin.read',undefined,{section:'overview'});
    if(epoch!==S.epoch)return;
    const c=d.counts;
    const manage=slab(sectionLine('Управление'),jump('Сотрудники и доступ','Роли и доступ к проекту','#staff'),jump('Кабинеты','Клиенты сайта','#clients'),
      jump('Посещаемость','Статистика сайта','../#stats'),jump('Журнал касаний','Статистика ваших действий','#journal'));
    const backups=node('details',{class:'desk-slab'},node('summary',{},'Резервные копии CRM'),
      caption('Копия содержит личные данные. Храните её в закрытом месте.'),
      row(btn('Скачать резервную копию CRM',async()=>download('orgculture-crm-backup.json',await api('crm.backup'))),
        canWrite()?btn('Восстановить CRM из копии',restoreCRM):null));
    replaceContent(view,kicker('Команда / Владелец'),headingRow('Админка',navLink('Счета и чеки →','../','desk-chip')),
      node('div',{class:'desk-metrics'},metric('Новые заявки',c.leadsNew,'#leads&status=new'),metric('Все заказы',c.orders,'#orders'),metric('Ждут оплаты',c.awaiting,'#orders&status=awaiting_payment'),metric('Оплачены',c.paid,'#orders&status=paid')),
      node('div',{class:'desk-split'},node('div',{class:'desk-stack'},slab(sectionLine('Требует внимания'),
        d.standby?caption('Резервный сервер. Данные могут быть устаревшими.'):null,
        d.paymentsMode!=='live'?caption(d.paymentsMode==='test'?'Платежи в тестовом режиме.':'Приём платежей отключён.'):null,
        ...attentionLinks(d),!d.attention.length?empty('Срочных действий нет.'):null,d.attention.length>5?link('Весь список →','../#overview'):null),
        slab(jump('Все заявки с сайта','Связать с событием или перенести в CRM','#leads'),jump('Заказы','Счета, оплата и возвраты','#orders'))),node('div',{class:'desk-stack'},manage,backups)));
  }
  function restoreCRM(){
    const f=node('input',{type:'file',accept:'application/json'});
    f.addEventListener('change',async()=>{
      try{
        if(!f.files.length)return;
        const backup=JSON.parse(await f.files[0].text()),cur=await api('crm.list');
        if(!confirm('Восстановить CRM из выбранной копии? Текущие карточки будут заменены.'))return;
        const raw=new TextEncoder().encode(JSON.stringify(backup));
        const digest=await crypto.subtle.digest('SHA-256',raw),sha256=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join(''),id='imp-'+uuid();
        const upload=await api('crm.import.start',{id,bytes:raw.length,sha256,expectedRevision:cur.revision});
        for(let i=0;i<upload.parts;i++){
          const bytes=raw.slice(i*upload.partBytes,(i+1)*upload.partBytes);
          let text='';for(const b of bytes)text+=String.fromCharCode(b);
          await api('crm.import.part',{id,index:i,data:btoa(text)});message('Восстановление копии: '+(i+1)+' / '+upload.parts);
        }
        await api('crm.import.finish',{id});message('CRM восстановлена.');
      }catch(e){error(e);}
    });f.click();
  }
  const ORDER_LABELS={awaiting_payment:'Ждут оплаты',paid:'Оплачены',refunded:'Возвраты',canceled:'Отменены'};
  async function adminList(section,epoch,params){
    const orders=section==='orders',leads=section==='leads';
    const [d,events,tasks]=await Promise.all([api('admin.read',undefined,{section}),leads&&canWrite()?allCRM({type:'event'}):[],orders&&richCRM()?agenda():[]]);
    if(epoch!==S.epoch)return;
    const rows=d[section]||[],choices=eventOptions(events),byOrder=new Map();
    for(const task of tasks)if(task.sourceOrderId){
      if(!byOrder.has(task.sourceOrderId))byOrder.set(task.sourceOrderId,[]);
      byOrder.get(task.sourceOrderId).push(task);
    }
    const filters=node('div',{class:'work-filters'}),search=input(filters,'Поиск','','search');
    search.placeholder=orders?'Заказ, клиент, почта':'Имя, контакты, проект';
    const filter=section==='clients'?null:select(filters,'Статус',{'':'Все',...(leads?{new:'Новые',done:'Отработанные'}:ORDER_LABELS)},params.get('status')||'');
    const results=node('div',{class:'desk-stack'}),count=caption('');
    const lastId=prefs('lastOrder',''),last=orders?rows.find(r=>r.id===lastId):null;
    replaceContent(view,kicker('Админка / Владелец'),headingRow({orders:'Заказы',leads:'Заявки',clients:'Кабинеты'}[section],
      navLink('Админка','#admin','desk-chip'),orders&&canWrite()?navLink('＋ Новый счёт','../#new','desk-chip'):leads?navLink('Обработать заявки','../#leads','desk-chip'):null),
      ...(last?[jump('Последний заказ · '+last.id,last.title,'../#order='+encodeURIComponent(last.id))]:[]),filters,count,results);
    function item(r){
      const p=slab(sectionLine(r.title||r.name||r.email||r.id,orders?money(r.amount):'',orders?'../#order='+encodeURIComponent(r.id):''));
      const date=r.at||r.createdAt;
      p.append(caption([orders?r.id:'',date?dateText(date):'',orders?ORDER_LABELS[r.status]:leads?(r.status==='new'?'Новая':'Отработана'):'Заказов · '+r.orders].filter(Boolean).join(' · ')));
      const contacts=[orders?r.name:'',r.email||r.contact].filter(Boolean);
      if(contacts.length)p.append(row(contacts.join(' · '),copyContact(contacts.at(-1),'контакт')));
      if(orders){
        const receipt={done:'отмечен',todo:'нужно выдать',cancel_todo:'нужно аннулировать',canceled:'аннулирован',not_needed:'не требуется'}[r.npd?.status]||'нет отметки';
        const mail=[...(r.history||[])].reverse().find(h=>/^invoice_(sent|mail_failed)$/.test(h.what));
        p.append(caption('Чек НПД · '+receipt+'   /   '+(mail?.what==='invoice_mail_failed'?'Ошибка отправки счёта':mail?'Счёт отправлен, доставка не подтверждена':'Нет подтверждения доставки письма')));
        const href='../#order='+encodeURIComponent(r.id);
        const detail=navLink('Открыть заказ →',href,'desk-chip');
        p.addEventListener('click',e=>{if(e.target.closest('a')?.getAttribute('href')===href)savePrefs('lastOrder',r.id);});
        p.append(row(detail,addButton('Поставить задачу','task',false,{title:richCRM()?'Проверить заказ':'Проверить заказ '+r.id,due:dayKey(),sourceOrderId:r.id})));
        for(const task of byOrder.get(r.id)||[])p.append(jump(task.title,'Задача · '+WORK_STATUS[task.status]+' · '+displayDate(task.due),recordHref(task.id)));
      }
      if(leads){
        if(r.project||r.dates||r.budget)p.append(caption([r.project,r.dates,r.budget].filter(Boolean).join(' · ')));
        if(r.task||r.brief)p.append(node('p',{},r.task||r.brief));
        if(canWrite()){
          async function importLead(eventId){
            const result=await api('crm.lead-import',{leadId:r.id,...(eventId?{eventId}:{})});
            if(epoch!==S.epoch)return;
            S.dirty=false;location.hash=recordHref(result.record.id);
          }
          p.append(btn('Перенести в CRM',()=>importLead(),'cms-primary'));
          if(events.length){
            const form=node('form',{class:'work-filters'});
            const event=select(form,'Событие',choices,'');event.required=true;
            form.append(node('button',{type:'submit'},'Привязать к событию'));
            onSubmit(form,()=>importLead(event.value));p.append(form);
          }
        }
      }
      return p;
    }
    const picked=params.get('id');
    function draw(){
      const q=search.value.trim().toLowerCase();
      const found=rows.filter(r=>(!filter?.value||r.status===filter.value)&&[r.id,r.title,r.name,r.email,r.contact,r.project,r.task,r.brief].some(x=>x&&x.toLowerCase().includes(q)));
      if(picked)found.sort((a,b)=>Number(b.id===picked)-Number(a.id===picked));
      count.textContent='Найдено · '+found.length;
      replaceContent(results);
      let offset=0;
      const more=btn('Показать ещё',show);
      function show(){more.remove();for(const r of found.slice(offset,offset+30))results.append(item(r));offset+=30;if(found.length>offset)results.append(more);}
      show();if(picked&&!rows.some(r=>r.id===picked))results.prepend(caption('Запись по ссылке недоступна. Ниже показан общий список.'));
      if(!found.length)results.append(empty(rows.length?'Измените поиск или статус.':'Записей пока нет.'));
    }
    search.addEventListener('input',draw);filter?.addEventListener('change',draw);draw();
  }
  async function mediaCenter(epoch,archived=false){
    const d=await api(archived?'media.archives':'media.list');if(epoch!==S.epoch)return;
    const list=node('div',{class:'work-grid'}),q=node('input',{type:'search','aria-label':'Поиск изображений',placeholder:'Имя фотографии'});
    replaceContent(view,heading(archived?'Архив загрузок':'Медиатека'),node('p',{class:'cms-muted'},'Использования, оригиналы и обратимый архив загрузок. Файлы прежних выпусков сохраняются.'),q,node('div',{class:'cms-row'},btn('Все изображения',()=>mediaCenter(++S.epoch,false)),canWrite()?btn('Архив загрузок',()=>mediaCenter(++S.epoch,true)):null,link('Загрузить фото в редакторе →','../site/')),list);
    async function draw(){replaceContent(list);for(const item of d.items.filter(x=>x.name.toLocaleLowerCase().includes(q.value.toLocaleLowerCase()))){
      const name=item.cover||item.name,img=node('img',{alt:'',loading:'lazy',style:'width:100%;height:10rem;object-fit:contain'}),card=panel(img,node('h2',{},item.name),btn('Сведения и использования',()=>mediaInfo(name,S.epoch)));
      list.append(card);if(name.startsWith('editorial/'))api('media.preview',undefined,{name}).then(d=>{if(/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.data))img.src=d.data;}).catch(()=>{});else img.src='../../images/'+encodeURIComponent(name);
    }if(!list.childNodes.length)list.append(node('p',{},'Изображений нет.'));}
    q.addEventListener('input',draw);await draw();S.dirty=false;
  }
  async function mediaInfo(name,epoch){
    const d=await api('media.info',undefined,{name});if(epoch!==S.epoch)return;
    const details=panel(node('h2',{},'Где используется'));
    for(const u of d.usage.items){const text=u.kind==='draft'?'Черновик · ревизия '+u.revision:'Сохранённый снимок сайта';details.append(node('p',{},text+' · '+(u.target||u.field)));if(u.kind==='draft')details.append(link('Открыть черновик','../site/#draft='+encodeURIComponent(u.id)+(u.target?'&entity='+encodeURIComponent(u.target):'')));}
    if(d.usage.restricted)details.append(node('p',{},'Есть использования, недоступные вашей учётной записи. Удаление заблокировано.'));
    if(!d.usage.inUse)details.append(node('p',{},'Сохранённых использований не найдено.'));
    replaceContent(view,btn('← Медиатека',()=>mediaCenter(++S.epoch)),heading('Изображение'),node('p',{class:'cms-muted'},d.name),details);
    for(const original of d.originals){const p=panel(node('h2',{},'Оригинал'));
      if(!original.canManage&&!original.canDownload){p.append(node('p',{},'Оригинал доступен загрузившему сотруднику и владельцу.'));view.append(p);continue;}
      p.append(node('p',{},original.name+' · '+original.bytes+' байт'),node('p',{class:'cms-muted'},'SHA-256: '+original.sha256));
      if(original.canDownload)p.append(btn('Скачать оригинал',async()=>{const ticket=await api('media.original',undefined,{id:original.id}),base=endpoint,u=new URL(base,location.href);u.search=new URLSearchParams({r:'cms.media.original.download',ticket:ticket.ticket});const a=node('a',{href:u.href,target:'_blank',rel:'noopener noreferrer'});a.click();}));
      if(original.canManage&&canWrite()){
        if(d.usage.inUse&&!original.archived)p.append(node('p',{},'Загрузка нужна черновику или истории. Убрать её из выбора нельзя.'));
        else p.append(btn(original.archived?'Вернуть в выбор':'Убрать из выбора',async()=>{const reason=prompt(original.archived?'Причина восстановления':'Причина переноса в архив');if(!reason)return;await api('media.archive',{id:original.id,expectedRevision:original.revision,archived:!original.archived,reason});await mediaInfo(name,S.epoch);}));
      }view.append(p);
    }
  }

  async function route(){
    if(!S.staff)return;
    if(S.routeHash!==location.hash&&!canLeave()){history.pushState(null,'',S.routeHash||'#home');return;}
    S.routeHash=location.hash;
    const epoch=++S.epoch;notice.hidden=true;S.dirty=false;
    const [raw,...rest]=location.hash.slice(1).split('&'),screen=raw||'home',params=new URLSearchParams(rest.join('&'));
    const tasks=screen==='crm'&&(params.get('pending')||params.get('overdue'));
    const parent=({record:'crm',staff:'admin',leads:'admin',clients:'admin'}[screen]||screen);
    const main=({deals:'crm',journal:'team',admin:'team',media:'team',settings:'team',content:'team'}[parent]||parent);
    for(const a of document.querySelectorAll('.cms-nav a[href^="#"]')){
      const active=a.hash===(tasks?'#crm&pending=1':'#'+parent);
      if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
      a.classList.toggle('desk-parent',a.hash==='#'+main);
    }
    if(['content','settings','media'].includes(screen)&&S.cap?.modules?.composer===false){
      replaceContent(view,heading('Редактор сайта'),caption('Редактор будет доступен после синхронизации с опубликованной версией.'),link('К рабочим разделам →','#home'));return;
    }
    window.deskTouches.open(tasks?'task':screen);
    window.scrollTo({top:0,behavior:'instant'});
    replaceContent(view,node('p',{},'Загружаем…'));
    try{
      if(['admin','staff','orders','leads','clients'].includes(screen)&&!isOwner()){
        replaceContent(view,heading('Раздел владельца'),link('К рабочим разделам →','#team'));return;
      }
      if(screen==='crm')await crmList(epoch);
      else if(screen==='record')await record(params.get('id'),epoch);
      else if(screen==='calendar')await calendar(epoch,params);
      else if(screen==='deals')await deals(epoch);
      else if(screen==='journal')journal();
      else if(screen==='team')team();
      else if(screen==='content')await content(epoch);
      else if(screen==='settings')await settings(epoch);
      else if(screen==='media')await mediaCenter(epoch);
      else if(screen==='admin')await admin(epoch);
      else if(screen==='staff')await staff();
      else if(['orders','leads','clients'].includes(screen))await adminList(screen,epoch,params);
      else await home(epoch);
    }catch(e){
      if(epoch===S.epoch){replaceContent(view,btn('Повторить',route),link(' К обзору','#home'));error(e);}
    }
  }
  window.addEventListener('hashchange',route);
  if(S.token)enter().catch(e=>{$('#cms-login-note').textContent=e.message;});
})();
