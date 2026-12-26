(() => {
  'use strict';
  const form = document.getElementById('brief-form');
  const recipient = document.querySelector('.contact-direct a[href^="mailto:"]');
  if (!form || !recipient) return;
  const en = document.documentElement.lang === 'en';
  const byId = key => document.getElementById('brief-' + key);
  const val = key => document.getElementById(key).value.trim();
  const status = byId('status'), submit = byId('submit'), consent = byId('consent');
  const email = recipient.getAttribute('href').split('?')[0];
  const subject = en ? 'Project brief' : 'Бриф по проекту';
  const keys = ['name','who','contact','project','dates','budget','task'];
  const labels = en ? ['Name','Role','Contact','Project','Dates','Budget','Task'] :
    ['Имя','Кто обращается','Как связаться','Проект','Сроки','Бюджет','Задача'];
  var MEM_KEYS = { name: 'ok_brief_name', contact: 'ok_brief_contact' };
  function memAllowed() {
    try { return localStorage.getItem('ok_cookie_consent') === '1'; }
    catch (e) { return false; }
  }
  function memRestore() {
    if (!memAllowed()) return;
    try {
      Object.keys(MEM_KEYS).forEach(function(k) {
        var el = document.getElementById('brief-' + k);
        var saved = localStorage.getItem(MEM_KEYS[k]);
        if (el && saved && !el.value) el.value = saved;
      });
    } catch (e) {}
  }
  function memSave() {
    if (!memAllowed()) return;
    try {
      Object.keys(MEM_KEYS).forEach(function(k) {
        var v = val('brief-' + k);
        if (v) localStorage.setItem(MEM_KEYS[k], v);
      });
    } catch (e) {}
  }
  var briefStarted = false;
  var briefForm = document.getElementById('brief-form');
  if (briefForm) {
    briefForm.addEventListener('input', function () {
      if (briefStarted) return;
      briefStarted = true;
      if (window.okTrack) window.okTrack('brief_start');
    }, true);
  }

  const services = {
  "site": {
    "ru": "Разработка сайта",
    "en": "Website development",
    "price": 30000
  },
  "bots": {
    "ru": "Бот для Telegram или VK",
    "en": "Telegram or VK bot",
    "price": 10000
  },
  "autopost": {
    "ru": "Автопостинг через Telegram",
    "en": "Scheduled posts via Telegram",
    "price": 10000
  },
  "analytics": {
    "ru": "Аналитика сайта",
    "en": "Website analytics",
    "price": 5000
  },
  "smm": {
    "ru": "Ведение и продвижение",
    "en": "Social media management and promotion",
    "price": 30000
  }
};
  const service = new URLSearchParams(location.search).get('service');
  if (Object.hasOwn(services,service)) {
    const item = services[service];
    const title = item[en ? 'en' : 'ru'];
    const fee = (en ? '₽' : '') + item.price.toLocaleString(en ? 'en-US' : 'ru-RU') +
      (en ? '' : ' ₽') + (service === 'smm' ? (en ? ' per month' : ' в месяц') : '');
    if (byId('package')) {
      if (byId('order')) byId('order').href = '../pay/?service=' + encodeURIComponent(service);
      byId('package-title').textContent = title + ' · ' + fee;
      byId('package').hidden = false;
      byId('project-field').hidden = true;
      byId('budget-field').hidden = true;
      byId('budget').value = fee;
      labels[5] = en ? 'Package fee' : 'Цена пакета';
    }
    byId('project').value = title;
    byId('project').readOnly = true;
    labels[3] = en ? 'Service' : 'Услуга';
    document.querySelector('label[for="brief-project"]').textContent = labels[3];
    document.querySelectorAll('a.lang-switch').forEach(a=>{let u=new URL(a.href);u.searchParams.set('service',service);u.hash='brief-form';a.href=u.href});
  }
  memRestore();
  ['brief-name', 'brief-contact'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', memSave);
  });
  const panel = document.createElement('div');
  panel.className = 'brief-field ym-disable-keys';
  panel.hidden = true;
  panel.style.marginTop = '16px';
  const title = document.createElement('label');
  title.htmlFor = 'brief-ready';
  title.textContent = (en ? 'Draft for ' : 'Черновик для ') + email.slice(7);
  const text = document.createElement('textarea');
  text.id = title.htmlFor;
  text.rows = 7;
  text.readOnly = true;
  text.className = 'ym-disable-keys';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;margin:14px 0';
  const open = document.createElement('button'), copy = document.createElement('button');
  open.type = copy.type = 'button';
  open.className = 'btn-line';
  copy.className = 'btn-line btn-line-ghost';
  open.textContent = en ? 'Open email app' : 'Открыть почту';
  copy.textContent = en ? 'Copy text' : 'Скопировать текст';
  actions.append(open, copy);
  panel.append(title, text, actions);
  // Explicit opt-in once the verified account backend supports durable receipts.
  const endpoint=window.OK_BRIEF_API || window.OK_ACCOUNT?.api;
  if (endpoint==='https://functions.yandexcloud.net/d4eu91vsks0b2rov3moo' && crypto.randomUUID) {
    const api=route=>endpoint+'?r='+route;
    const options=()=>({credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
    const send=document.createElement('button');
    send.type='button';send.className='btn-line';
    send.textContent=en?'Submit brief online':'Отправить через сайт';
    let prev='',requestId='',busy=false,receipt='';
    fetch(api('health'),options()).then(r=>r.ok?r.json():null).then(info=>{
      if(info?.leadReceipt===1) actions.prepend(send);
    }).catch(()=>{});
    send.addEventListener('click',async ()=>{
      if (busy||!allowed()||draft()!==text.value) return;
      const fields=Object.fromEntries(keys.map(k=>[k,val('brief-'+k)]));
      const key=JSON.stringify(fields);
      if (prev!==key) {prev=key;requestId=new Date().toISOString().slice(0,10)+'-'+crypto.randomUUID();receipt=''}
      busy=send.disabled=true;
      try {
        if (!receipt) {
          const r=await fetch(api('leads.brief'),{...options(),method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({...fields,consent:true,requestId,lang:en?'en':'ru',website:''})});
          const data=r.ok&&await r.json();
          if(!data?.ok || !/^\d{4}-\d{2}-\d{2}-[0-9a-f]{12}$/.test(data.id)) throw Error();
          receipt=data.id;
          if (!data.duplicate) window.okTrack?.('brief_submit');
        }
        if(!panel.hidden&&text.value===draft()) status.textContent=(en?'Saved. Reference ':'Заявка сохранена. Номер ')+receipt;
      } catch {
        if(!panel.hidden)status.textContent=en?'No confirmation. Retry or use email.':'Нет подтверждения. Повторите попытку или напишите на почту.';
      } finally {busy=send.disabled=false}
    });
  }
  status.before(panel);
  const reset = () => {
    submit.disabled = !consent.checked;
    panel.hidden = true;
    panel.style.display = 'none';
    text.value = '';
    status.textContent = '';
  };
  function changed(e) { if (!panel.contains(e.target)) reset(); }
  form.addEventListener('input', changed);
  form.addEventListener('change', changed);
  window.addEventListener('pageshow', reset);
  reset();

  function draft() {
    return keys.map((k,i) => {
      const value = val('brief-' + k);
      return value ? labels[i] + (k === 'task' ? '\n' : ' — ') + value : '';
    }).filter(Boolean).join('\n\n');
  }
  function allowed() {
    return consent.checked && !val('brief-website') && val('brief-contact') && val('brief-task');
  }
  function buildMail() {
    const body = encodeURIComponent(text.value.replace(/\r?\n/g, '\r\n'));
    return email + '?subject=' + encodeURIComponent(subject) + '&body=' + body;
  }
  submit.addEventListener('click', () => {
    reset();
    if (!consent.checked || val('brief-website')) return;
    for (const [k,msg] of [
      ['contact',en ? 'Please tell me how to reach you.' : 'Укажите, как с вами связаться.'],
      ['task',en ? 'Please describe the task.' : 'Опишите задачу.']
    ]) {
      if (!val('brief-' + k)) { status.textContent = msg; byId(k).focus(); return; }
    }
    text.value = draft();
    window.okTrack?.("brief_draft");
    panel.hidden = false;
    panel.style.display = 'flex';
    open.disabled = buildMail().length > 1900;
    status.textContent = open.disabled
      ? (en ? 'Copy the full text into your email app to avoid truncation.' : 'Чтобы письмо не обрезалось, скопируйте весь текст в почту.')
      : (en ? 'Draft ready. Choose how to send it.' : 'Черновик готов. Выберите способ отправки.');
    panel.scrollIntoView({block:'nearest'});
  });
  open.addEventListener('click', () => {
    if (!allowed() || draft() !== text.value) return reset();
    const mail = buildMail();
    if (mail.length <= 1900) {window.okTrack?.('brief_mail_open');location.href = mail;}
  });
  copy.addEventListener('click', async () => {
    if (!allowed() || draft() !== text.value) return reset();
    try {
      await navigator.clipboard.writeText(text.value);
      window.okTrack?.("brief_copy");
      if (!panel.hidden) status.textContent = en ? 'Copied. Paste into your email app.' : 'Текст скопирован. Вставьте его в письмо.';
    } catch {
      if (panel.hidden) return;
      text.focus(); text.select();
      status.textContent = en ? 'Select Copy in the text menu.' : 'Выберите «Копировать» в меню выделенного текста.';
    }
  });
})();
