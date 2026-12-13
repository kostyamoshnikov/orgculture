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
  // Keep the draft in this page only. Nothing is posted to a worker or put in a link on the page.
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
    panel.hidden = false;
    panel.style.display = 'flex';
    open.disabled = buildMail().length > 1900;
    status.textContent = open.disabled
      ? (en ? 'Copy the full text into your email app to avoid truncation.' : 'Чтобы письмо не обрезалось, скопируйте весь текст в почту.')
      : (en ? 'Draft ready. Send it in your email app.' : 'Черновик готов. Отправьте его в почтовом приложении.');
    panel.scrollIntoView({block:'nearest'});
  });
  open.addEventListener('click', () => {
    if (!allowed() || draft() !== text.value) return reset();
    const mail = buildMail();
    if (mail.length <= 1900) location.href = mail;
  });
  copy.addEventListener('click', async () => {
    if (!allowed() || draft() !== text.value) return reset();
    try {
      await navigator.clipboard.writeText(text.value);
      if (!panel.hidden) status.textContent = en ? 'Copied. Paste into your email app.' : 'Текст скопирован. Вставьте его в письмо.';
    } catch {
      if (panel.hidden) return;
      text.focus(); text.select();
      status.textContent = en ? 'Select Copy in the text menu.' : 'Выберите «Копировать» в меню выделенного текста.';
    }
  });
})();
