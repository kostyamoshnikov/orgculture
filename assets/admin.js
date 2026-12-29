/*
 * Организованная Культурность — админка (/admin/, с v69 сайта).
 *
 * Статический файл, пишется руками. Конфиг — window.OK_ACCOUNT (адрес
 * функции из ACCOUNT_API в gen.py). Вход — паролем админки; токен живёт
 * в sessionStorage этой вкладки (12 часов на сервере): закрыл вкладку —
 * вышел. Ни одна строка с сервера не попадает в innerHTML.
 *
 * Главное — «Требует внимания» в обзоре: оплаты без чека НПД (ЮKassa
 * больше не выбивает их за самозанятых), чеки к аннулированию после
 * возврата, новые заявки. И доход за год против лимита НПД 2,4 млн ₽.
 */
(function () {
  'use strict';
  var CFG = window.OK_ACCOUNT || {};
  var localStand = location.hostname==='127.0.0.1' && !/^http:\/\/127\.0\.0\.1:/.test(CFG.api || '');
  var API = localStand ? '/admin/site/' : CFG.api || '';
  var TOKEN_KEY = 'ok_admin';
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function rub(n) { return Math.round(Number(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
  function dt(iso) { if (!iso) return '—'; try { return new Date(iso).toLocaleString('ru-RU', { timeZone:'Europe/Moscow',day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'cls') n.className = attrs[k];
      else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function status(id, text, kind) {
    var s = $(id); if (!s) return;
    s.textContent = text || ''; s.classList.remove('is-error', 'is-ok');
    if (kind) s.classList.add(kind === 'error' ? 'is-error' : 'is-ok');
  }
  var ERR = {
    cms_read_only:'Сейчас доступен только просмотр.', https_required:'Откройте защищённый адрес HTTPS.', session_expired:'Сессия истекла — войдите в рабочее пространство снова.', forbidden:'Недостаточно прав.',
    login_failed: 'Неверный пароль.', too_many_requests: 'Слишком много попыток — подождите 15 минут.',
    admin_auth_required: 'Сессия истекла — войдите снова.', server_misconfigured: 'Функция не настроена: ADMIN_PASSWORD / ADMIN_SECRET.',
    email_invalid: 'Проверьте почту клиента.', amount_invalid: 'Проверьте сумму.', title_required: 'Укажите название или выберите услугу.',
    company_required: 'Укажите название ИП или организации.', inn_invalid: 'ИНН не прошёл проверку.',
    order_not_found: 'Заказ не найден.', order_not_payable: 'Заказ уже оплачен или отменён.', order_not_cancelable: 'Отменить можно только неоплаченный.',
    order_not_paid: 'Заказ не оплачен.', order_not_refundable: 'Возврат возможен только по оплаченному заказу.', agreement_required:"Подтвердите согласование заказа.",test_owner_only:"Тестовый счёт доступен только владельцу.",refund_unconfirmed:"Проверьте статус возврата в ЮKassa.",receipt_url_invalid: 'Нужна ссылка https://… на чек из «Мой налог».',
    no_payment: 'По заказу ещё не было платежа.', payment_not_found: 'ЮKassa не нашла платёж.', mail_failed: 'Почтовый сервис не подтвердил отправку. Проверьте адрес и статус письма.',
    payments_not_configured: 'Реквизиты ЮKassa не заданы.', yookassa_unreachable: 'ЮKassa не отвечает.', yookassa_rejected: 'ЮKassa отклонила запрос — подробности в логе функции.',
    lead_not_found: 'Заявка не найдена.', storage_busy: 'Хранилище занято — повторите.', network: 'Нет связи с функцией.', internal: 'Ошибка функции — смотрите логи.'
  };
  var errText = function (c) { return ERR[c] || ERR.internal; };

  function tok() { try { return sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem('orgculture-cms-session-v1') || ''; } catch (e) { return ''; } }
  function setTok(t) { if(!t){try{if(sessionStorage.getItem('orgculture-cms-session-v1')){fetch(API+'?r=cms.session.end',{method:'POST',headers:{'Content-Type':'application/json','X-Orgculture-Session':sessionStorage.getItem('orgculture-cms-session-v1')},body:'{}'}).catch(function(){});sessionStorage.removeItem('orgculture-cms-session-v1');}}catch(e){}} try { if (t) sessionStorage.setItem(TOKEN_KEY, t); else sessionStorage.removeItem(TOKEN_KEY); } catch (e) {} }

  function api(route, body, query) {
    var headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (tok()) headers['X-Orgculture-Session'] = tok();
    const epoch=state.session;
    var q = '';
    if (query) Object.keys(query).forEach(function (k) { q += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(query[k]); });
    return fetch(API + '?r=' + encodeURIComponent(route) + q, { cache:'no-store',method: body ? 'POST' : 'GET', headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if(epoch!==state.session)throw Object.assign(new Error('session_expired'),{code:'session_expired'});
          if (!r.ok) {
            var e = new Error(d.error || 'internal'); e.code = d.error || 'internal';
            if (['admin_auth_required','session_expired'].includes(e.code)) { setTok(''); showLogin(); }
            throw e;
          }
          return d;
        });
      }, function () { var e = new Error('network'); e.code = 'network'; throw e; });
  }

  // ── вход ────────────────────────────────────────────────────────
  function showLogin() {
    state.session++; clearQueue();
    $('adm-app').hidden = true; $('adm-login').hidden = false;
    state.orders=[];state.leads=[];state.clients=[];state.filter='attention';state.search='';
    for(const id of ['ov-body','or-list','ld-list','cl-list','st-body','pd-list','adm-status'])$(id).textContent='';
    for(const id of ['or-search','cl-query','ld-query','ld-filter'])$(id).value='';
    $('new-form').reset();window.deskTouches.use('');
  }
  function navigate(){
    if($('adm-app').hidden)return;
    const hash=location.hash.slice(1);
    const [key,filter]=hash.split('/');
    const section=key==='invitations'&&!state.requests?'overview':hash.startsWith('order=')?'orders':['overview','orders','leads','invitations','new','clients','stats','pdlog'].includes(key)?key:'overview';
    document.querySelectorAll('#adm-app > .ok-block').forEach(n=>n.hidden=n.id!==section);
    document.querySelectorAll('#adm-tabs a').forEach(a=>{
      if(a.getAttribute('href')==='#'+section){
        a.setAttribute('aria-current','page');
        const nav=$('adm-tabs');
        if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=a.offsetLeft-16;
      }else a.removeAttribute('aria-current');
    });
    window.deskTouches.open(section);
    window.scrollTo({top:0,behavior:'instant'});
    state.focus=hash.startsWith('order=');
    if(section==='orders'){
      state.filter=hash.startsWith('order=')?'all':FILTERS.some(f=>f[0]===filter)?filter:'all';
      state.search='';$('or-search').value='';renderOrders();
    }
    if(section==='invitations') runQueue();
    if(section==='leads'){
      $('ld-filter').value=filter==='new'?'new':'';
      renderLeads(state.leads);
    }
  }
  async function showApp() {
    try {
      if(!sessionStorage.getItem(TOKEN_KEY)){
        const info=await api('cms.session.info');
        if(info.staff.role!=='owner'){showLogin();status('adm-login-status','Раздел доступен владельцу. Для работы с CRM перейдите в команду.');return;}
        window.deskTouches.use(info.staff.id);
        state.readOnly=(await api('cms.capabilities')).mode==='read_only';
      }else {window.deskTouches.use('');state.readOnly=false;}
      const sessionEpoch = state.session;
      state.requests = false;
      const queueLink = document.querySelector('#adm-tabs a[href="#invitations"]');
      if (queueLink) queueLink.hidden = true;
      if (!sessionStorage.getItem(TOKEN_KEY)) {
        try {
          const health = await fetch(API+'?r=health',{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
          state.requests = health.ok && (await health.json()).mediaRequests === true;
        } catch { state.requests = false; }
        if (sessionEpoch !== state.session) return;
        if (queueLink) queueLink.hidden = !state.requests;
      }
      $('adm-login').hidden = true; $('adm-app').hidden = false;
      $('new-form').querySelectorAll('input,button,select,textarea').forEach(n=>n.disabled=true);
      navigate();loadAll();
      if(state.readOnly)status('adm-status','Доступен только просмотр.');
    }catch(e){showLogin();status('adm-login-status',errText(e.code),'error');}
  }

  var state = { session:0,busy:new Set(), leads: [], clients: [], orders: [], filter: 'attention', search: '' };

  // ── обзор ───────────────────────────────────────────────────────
  var ATT = {
    check_payment:a=>'Проверьте оплату или возврат по заказу '+a.id,
    check_mail:a=>'Проверьте отправку подтверждения по заказу '+a.id,
    npd_todo: function (a) { return 'Чек НПД не выбит: ' + a.id + ' · ' + rub(a.amount) + ' · оплачено ' + dt(a.since); },
    npd_cancel_todo: function (a) { return 'Аннулировать чек после возврата: ' + a.id; },
    amount_mismatch: function (a) { return 'Сумма у ЮKassa не совпала с заказом: ' + a.id + ' — проверьте в кабинете ЮKassa'; },
    leads_new: function (a) { return 'Новые заявки: ' + a.count; }
  };
  function renderOverview(d) {
    state.canBill=!state.readOnly&&['test','live'].includes(d.paymentsMode);
    $('new-form').hidden=!state.canBill;
    $('invoice-state').textContent=!state.canBill?'Выставление счетов пока выключено.':d.paymentsMode==='test'?'Тестовый режим. Доступен только адрес владельца. Списаний нет.':'Выберите согласованную услугу. Для каждого месяца продвижения нужен отдельный счёт.';
    $('new-form').querySelectorAll('input,button,select,textarea').forEach(n=>n.disabled=!state.canBill);

    var box = $('ov-body'); box.textContent = '';
    var c=d.counts;
    box.appendChild(el('div',{cls:'desk-metrics'},[
      ['Заказы',c.orders,'#orders/all'],['Ждут оплаты',c.awaiting,'#orders/awaiting_payment'],
      ['Оплачены',c.paid,'#orders/paid'],['Новые заявки',c.leadsNew,'#leads/new']
    ].map(function(item){return el('a',{cls:'desk-metric',href:item[2]},[el('span',{text:item[0]}),el('strong',{text:String(item[1])}),el('span',{cls:'desk-arrow',text:'→'})]);})));
    box.appendChild(el('h3',{cls:'ok-h3',text:'Требует внимания'}));
    if (d.standby) box.appendChild(el('p', { cls: 'ok-attention', text: 'Этот сервер помечен как запасной (флажок резерва с ' + String(d.standby).slice(0, 10) + '): данные здесь могут быть устаревшими, задачи по расписанию выключены. Проверьте ACCOUNT_API сайта или снимите флажок — 11-account/HOSTING.md.' }));
    if (d.paymentsMode !== 'live') box.appendChild(el('p', { cls: 'ok-attention', text: d.paymentsMode === 'test' ? 'ЮKassa в тестовом режиме (YOOKASSA_MODE=test): платежи не настоящие.' : 'Боевые реквизиты ЮKassa не заданы — оплата на сайте не работает.' }));
    if (!d.attention.length) box.appendChild(el('p', { cls: 'ok-note', text: 'Срочного нет.' }));
    d.attention.forEach(function (a) {
      var link = el('a', { href: a.kind === 'leads_new' ? '#leads' : '#order=' + a.id, text: 'Открыть →' });
      box.appendChild(el('div', { cls: 'ok-attention' }, [(ATT[a.kind] || function () { return a.kind; })(a) + ' ', link]));
    });
    var inc = d.income;
    var pct = Math.min(100, Math.max(0, inc.share));
    box.appendChild(el('h3', { cls: 'ok-h3', style: 'margin-top:28px;', text: 'Доход за ' + inc.year + ' (без тестовых, за вычетом возвратов)' }));
    box.appendChild(el('p', { text: rub(inc.total) + ' из ' + rub(inc.limit) + ' — лимит НПД, осталось ' + rub(inc.left) }));
    var meter = el('div', { cls: 'ok-meter', role: 'img', 'aria-label': pct + '% лимита НПД' }, [el('span', { style: 'width:' + pct + '%' })]);
    box.appendChild(meter);
    if (pct >= 80) box.appendChild(el('p', { cls: 'ok-attention', text: 'Больше 80 % лимита НПД. Выше 2,4 млн ₽ за год режим самозанятого теряется — пора решать про ИП.' }));

    box.appendChild(el('p', { cls: 'ok-note', text: 'Заказов: ' + c.orders + ' · ждут оплаты: ' + c.awaiting + ' · оплачено: ' + c.paid + ' · без чека: ' + c.npdTodo + ' · новых заявок: ' + c.leadsNew + ' · кабинетов: ' + c.users }));
  }

  // ── заказы ──────────────────────────────────────────────────────
  var FILTERS = [['attention', 'Требуют действия'], ['all', 'Все'], ['awaiting_payment', 'Ждут оплаты'], ['paid', 'Оплачены'], ['refunded', 'Возвраты'], ['canceled', 'Отменены']];
  function needsAction(o) { return o.review||o.refundPending||(o.status==='paid'&&o.confirmation&&o.confirmation!=='accepted')||o.npd && (o.npd.status === 'todo' || o.npd.status === 'cancel_todo'); }
  function renderFilters() {
    var fr = $('or-filters'); fr.textContent = '';
    FILTERS.forEach(function (f) {
      var b = el('button', { type: 'button', cls: 'filter-pill' + (state.filter === f[0] ? ' active' : ''), 'aria-pressed': state.filter === f[0] ? 'true' : 'false', text: f[1] });
      b.addEventListener('click', function () { state.filter = f[0]; renderOrders(); });
      fr.appendChild(b);
    });
  }
  var STATUS = { awaiting_payment: 'ждёт оплаты', paid: 'оплачен', canceled: 'отменён', refunded: 'возврат' };
  var NPD = { todo: 'чек НЕ выбит', done: 'чек выбит', cancel_todo: 'аннулировать чек', canceled: 'чек аннулирован', not_needed: 'чек не нужен' };

  function act(o, route, body, statusId, okText) {
    if(state.busy.has(o.id)||state.readOnly)return;
    status(statusId, 'Выполняю…');
    state.busy.add(o.id);
    const target=$('order-'+o.id);
    target?.querySelectorAll('button').forEach(b=>b.disabled=true);
    return api(route, Object.assign({ id: o.id }, body || {})).then(function (d) {
      const receipt=route==='admin.order-npd'&&body?.receiptUrl;
      const failed=receipt&&!d.mailed;
      status('adm-status',failed?'Чек сохранён. Письмо не отправлено.':receipt?'Чек сохранён. Письмо отправлено, доставка не подтверждена.':okText||'Готово.',failed?'error':'ok');
      loadOrders(); loadOverview();
      return d;
    }).catch(function (e) { status(statusId, errText(e.code), 'error'); }).finally(function(){state.busy.delete(o.id);target?.querySelectorAll('button').forEach(b=>b.disabled=false);});
  }

  function orderCard(o) {
    var sid = 'st-' + o.id;
    var badgeCls = o.status === 'paid' ? (needsAction(o) ? 'warn' : 'paid') : o.status === 'awaiting_payment' ? 'awaiting' : 'warn';
    var payer = o.payer && o.payer.type === 'business' ? o.payer.company + ', ИНН ' + o.payer.inn : 'физлицо';
    var meta = [o.id, rub(o.amount), o.kind === 'invoice' ? 'счёт из админки' : 'оплата с сайта', 'создан ' + dt(o.createdAt)];
    if (o.paidAt) meta.push('оплачен ' + dt(o.paidAt));
    if (o.yk && o.yk.income != null) meta.push('на счёт ' + rub(o.yk.income) + ' (' + (o.yk.method || '—') + ')');
    if (o.test) meta.push('ТЕСТ');
    if(o.review)meta.push(o.review==='late'?'Оплачен после отмены. Нужна проверка.':'Повторная оплата. Нужна проверка.');
    if(o.refundPending)meta.push('Ожидается подтверждение возврата');
    if(o.confirmation)meta.push(({accepted:'Почтовый сервис принял письмо',failed:'Письмо не отправлено',unknown:'Нужно проверить отправку письма'})[o.confirmation]||'Подтверждение ожидает отправки');
    if (o.refund) meta.push('возврат ' + rub(o.refund.amount) + ' ' + dt(o.refund.at));
    if (o.accountDeleted) meta.push('кабинет удалён');
    var card = el('article', { cls: 'ok-order-row', id: 'order-' + o.id }, [
      el('div', { cls: 'row1' }, [el('h3', { text: o.title }), el('span', { cls: 'ok-badge ' + badgeCls, text: (STATUS[o.status] || o.status) + (o.npd ? ' · ' + (NPD[o.npd.status] || o.npd.status) : '') })]),
      el('div', { cls: 'meta', text: meta.join(' · ') }),
      el('div', { cls: 'meta', text: (o.name ? o.name + ' · ' : '') + (o.email || '—') + ' · плательщик: ' + payer + (o.note ? ' · «' + o.note + '»' : '') })
    ]);
    var actions = el('div', { cls: 'ok-actions' });
    var copy = el('button', { type: 'button', cls: 'btn-line', text: 'Скопировать ссылку' });
    copy.addEventListener('click', function () {
      (navigator.clipboard ? navigator.clipboard.writeText(o.link) : Promise.reject()).then(function () { status(sid, 'Ссылка скопирована.', 'ok'); }, function () { status(sid, o.link); });
    });
    actions.appendChild(copy);
    if(o.status==='paid'&&['pending','failed'].includes(o.confirmation)){
      const retry=el('button',{type:'button',cls:'btn-line',text:'Отправить подтверждение'});
      retry.onclick=()=>act(o,'admin.order-notify',null,sid,'Подтверждение отправлено.');
      actions.appendChild(retry);
    }
    if (o.status === 'awaiting_payment') {
      var resend = el('button', { type: 'button', cls: 'btn-line', text: 'Отправить письмо ещё раз' });
      resend.addEventListener('click', function () { act(o, 'admin.order-resend', null, sid, 'Письмо отправлено.'); });
      actions.appendChild(resend);
      if (o.payments && o.payments.length) {
        var chk = el('button', { type: 'button', cls: 'btn-line', text: 'Проверить оплату в ЮKassa' });
        chk.addEventListener('click', function () { act(o, 'admin.order-check', null, sid, 'Проверено.'); });
        actions.appendChild(chk);
      }
      var cancel = el('button', { type: 'button', cls: 'btn-line ok-btn-danger', text: 'Отменить счёт' });
      cancel.addEventListener('click', function () {
        if (cancel.getAttribute('data-armed') !== '1') { cancel.setAttribute('data-armed', '1'); cancel.textContent = 'Точно отменить?'; return; }
        act(o, 'admin.order-cancel', null, sid, 'Счёт отменён.');
      });
      actions.appendChild(cancel);
    }
    card.appendChild(actions);

    // Чек НПД
    if (o.npd && (o.npd.status === 'todo' || o.npd.status === 'done')) {
      var rid = 'rc-' + o.id;
      var input = el('input', { type: 'url', id: rid, cls: 'ym-disable-keys', placeholder: 'https://lknpd.nalog.ru/api/v1/receipt/…', value: o.npd.receiptUrl || '' });
      var save = el('button', { type: 'button', cls: 'btn-line', text: o.npd.status === 'done' ? 'Обновить ссылку на чек' : 'Чек выбит — отправить клиенту' });
      save.addEventListener('click', function () { act(o, 'admin.order-npd', { receiptUrl: input.value.trim() }, sid, 'Чек отмечен, клиенту ушло письмо.'); });
      var hint = o.payer && o.payer.type === 'business'
        ? 'В «Мой налог»: «Новая продажа» → услуга «' + o.title + '», ' + rub(o.amount-(o.refund?.amount||0)) + ', покупатель — юрлицо/ИП, ИНН ' + o.payer.inn + ' (' + o.payer.company + '). Затем «Поделиться» → ссылка.'
        : 'В «Мой налог»: «Новая продажа» → услуга «' + o.title + '», ' + rub(o.amount-(o.refund?.amount||0)) + ', покупатель — физлицо. Затем «Поделиться» → ссылка.';
      card.appendChild(el('p', { cls: 'ok-note', text: hint }));
      card.appendChild(el('div', { cls: 'ok-inline' }, [el('label', { 'for': rid, cls: 'visually-hidden', text: 'Ссылка на чек ' + o.id }), input, save]));
    }
    if (o.npd && o.npd.status === 'cancel_todo') {
      var done = el('button', { type: 'button', cls: 'btn-line', text: 'Чек аннулирован в «Мой налог»' });
      done.addEventListener('click', function () { act(o, 'admin.order-npd', { action: 'canceled' }, sid); });
      card.appendChild(el('p', { cls: 'ok-note', text: 'После возврата чек аннулируется: «Мой налог» → чек → «Аннулировать» → причина «Возврат средств». При частичном возврате — аннулировать и выбить новый на оставшуюся сумму.' }));
      card.appendChild(el('div', { cls: 'ok-actions' }, [done]));
    }
    // Возврат
    if (o.status === 'paid'&&!o.refundPending) {
      var aid = 'ra-' + o.id, rsn = 'rr-' + o.id;
      var amount = el('input', { type: 'number', id: aid, cls: 'ym-disable-keys', min: '1', max: String(o.amount), step: '1', value: String(o.amount) });
      var reason = el('input', { type: 'text', id: rsn, cls: 'ym-disable-keys', placeholder: 'Причина (для себя)' });
      var ref = el('button', { type: 'button', cls: 'btn-line ok-btn-danger', text: 'Вернуть деньги' });
      ref.addEventListener('click', function () {
        if(!Number.isSafeInteger(Number(amount.value))||Number(amount.value)<1||Number(amount.value)>o.amount){status(sid,'Проверьте сумму возврата.','error');return;} if (ref.getAttribute('data-armed') !== amount.value) { ref.setAttribute('data-armed', amount.value); ref.textContent = 'Вернуть ' + rub(amount.value) + '? Нажмите ещё раз'; return; }
        act(o, 'admin.order-refund', { amount: Number(amount.value), reason: reason.value }, sid, 'Возврат оформлен в ЮKassa.');
      });
      var det = el('details', {}, [el('summary', { cls: 'ok-note', text: 'Возврат' }), el('div', { cls: 'ok-inline' }, [
        el('label', { 'for': aid, cls: 'visually-hidden', text: 'Сумма возврата' }), amount,
        el('label', { 'for': rsn, cls: 'visually-hidden', text: 'Причина возврата' }), reason, ref])]);
      card.appendChild(det);
    }
    var hist = el('details', {}, [el('summary', { cls: 'ok-note', text: 'История' }), el('ul', { cls: 'ok-note' }, (o.history || []).map(function (h) { return el('li', { text: dt(h.at) + ' — ' + h.what + ' (' + h.by + ')' }); }))]);
    card.appendChild(hist);
    card.appendChild(el('p', { cls: 'review-form-status ok-status', id: sid, role: 'status', 'aria-live': 'polite' }));
    if(state.readOnly)card.querySelectorAll('button,input').forEach(n=>{if(n!==copy)n.disabled=true;});
    return card;
  }

  function renderOrders() {
    renderFilters();
    var q = state.search.toLowerCase();
    var list = state.orders.filter(function (o) {
      if (state.filter === 'attention') { if (!needsAction(o)) return false; }
      else if (state.filter !== 'all' && o.status !== state.filter) return false;
      if (!q) return true;
      return [o.id, o.email, o.name, o.title, o.payer && o.payer.inn, o.payer && o.payer.company].join(' ').toLowerCase().indexOf(q) !== -1;
    });
    var box = $('or-list'); box.textContent = '';
    if (!list.length) box.appendChild(el('p', { cls: 'ok-note', text: state.filter === 'attention' ? 'Нет заказов, которые ждут действия.' : 'Ничего не найдено.' }));
    list.forEach(function (o) { box.appendChild(orderCard(o)); });
    if(state.focus)focusFromHash();
  }

  function focusFromHash() {
    var m = /order=([A-Z0-9-]+)/.exec(location.hash);
    if (!m) return;
    var card = $('order-' + m[1]);
    if(card)state.focus=false;
    if (card) { card.scrollIntoView({ block: 'center' }); card.style.borderColor = 'var(--accent)'; }
  }

  // ── заявки, кабинеты, журнал ───────────────────────────────────
  var LEAD_FIELDS = [['name', 'Имя'], ['who', 'Кто'], ['contact', 'Связь'], ['project', 'Проект'], ['dates', 'Сроки'], ['budget', 'Бюджет'], ['task', 'Задача']];
  function renderLeads(leads) {
    var needle=val('ld-query').toLowerCase(),filter=val('ld-filter');
    leads=leads.filter(l=>(!filter||l.status===filter)&&LEAD_FIELDS.some(([k])=>String(l[k]||'').toLowerCase().includes(needle)));
    var box = $('ld-list'); box.textContent = '';
    if (!leads.length) { box.appendChild(el('p', { cls: 'ok-note', text: 'Заявок нет.' })); return; }
    leads.forEach(function (l) {
      var sid = 'ls-' + l.id;
      var dl = el('dl', { cls: 'ok-kv' });
      LEAD_FIELDS.forEach(function (f) { if (l[f[0]]) { dl.appendChild(el('dt', { text: f[1] })); dl.appendChild(el('dd', { text: l[f[0]] })); } });
      var toggle = el('button', { type: 'button', cls: 'btn-line', text: l.status === 'done' ? 'Вернуть в новые' : 'Отработано' });
      toggle.addEventListener('click', function () { api('admin.lead-status', { id: l.id, status: l.status === 'done' ? 'new' : 'done' }).then(loadLeads).then(loadOverview).catch(function (e) { status(sid, errText(e.code), 'error'); }); });
      var del = el('button', { type: 'button', cls: 'btn-line ok-btn-danger', text: 'Удалить (уничтожение ПДн)' });
      del.addEventListener('click', function () {
        if (del.getAttribute('data-armed') !== '1') { del.setAttribute('data-armed', '1'); del.textContent = 'Удалить навсегда? Нажмите ещё раз'; return; }
        api('admin.lead-status', { id: l.id, status: 'delete' }).then(loadLeads).then(loadOverview).then(loadPdlog).catch(function (e) { status(sid, errText(e.code), 'error'); });
      });
      box.appendChild(el('article', { cls: 'ok-order-row' }, [
        el('div', { cls: 'row1' }, [el('h3', { text: dt(l.at) + (l.lang === 'en' ? ' · EN' : '') }), el('span', { cls: 'ok-badge ' + (l.status === 'new' ? 'awaiting' : ''), text: l.status === 'new' ? 'новая' : 'отработана' })]),
        dl, el('div', { cls: 'ok-actions' }, [
          el('a',{cls:'btn-line',href:'team/#leads&id='+encodeURIComponent(l.id),text:'Открыть в CRM →'}),
          state.readOnly?null:toggle,state.readOnly?null:del]),
        el('p', { cls: 'review-form-status ok-status', id: sid, role: 'status', 'aria-live': 'polite' })
      ]));
    });
  }
  function table(head, rows) {
    return el('div', { cls: 'ok-tablewrap' }, [el('table', { cls: 'ok-table' }, [
      el('thead', {}, [el('tr', {}, head.map(function (h) { return el('th', { scope: 'col', text: h }); }))]),
      el('tbody', {}, rows.map(function (r) { return el('tr', {}, r.map(function (c) { return el('td', { text: String(c) }); })); }))
    ])]);
  }
  function renderClients(list) {
    var q=val('cl-query').toLowerCase();list=list.filter(c=>[c.name,c.email].join(' ').toLowerCase().includes(q));
    var box = $('cl-list'); box.textContent = '';
    if (!list.length) { box.appendChild(el('p', { cls: 'ok-note', text: 'Кабинетов пока нет.' })); return; }
    box.appendChild(table(['Почта', 'Имя', 'Язык', 'Создан', 'Последний вход', 'Сохранено', 'Заказов'],
      list.map(function (c) { return [c.email, c.name || '—', c.lang, dt(c.createdAt), dt(c.lastLoginAt), c.favorites, c.orders]; })));
  }
  function renderPdlog(rows) {
    var box = $('pd-list'); box.textContent = '';
    if (!rows.length) { box.appendChild(el('p', { cls: 'ok-note', text: 'Записей нет.' })); return; }
    box.appendChild(table(['Когда', 'Что', 'Чьи (хэш)', 'Какие данные'], rows.map(function (r) { return [dt(r.at), r.what, r.subject, (r.data || []).join(', ')]; })));
  }

  // ── посещаемость (v70) ──────────────────────────────────────────
  // Суммы обезличенного счётчика (11-account/functions/routes/stats.js).
  var ST_PERIODS = [['today', 'Сегодня'], ['7', '7 дней'], ['30', '30 дней'], ['month', 'Этот месяц'], ['prev', 'Прошлый месяц']];
  var ST_SRC = { direct: 'прямые заходы', yandex: 'Яндекс', google: 'Google', telegram: 'Telegram', vk: 'VK' };
  var ST_DEV = { m: 'телефон', t: 'планшет', d: 'компьютер', '?': 'не определено' };
  var ST_GOAL = {
    page_not_found: 'страница 404', brief_start: 'начали бриф', brief_submit: 'отправили бриф', offer_download: 'скачали КП',
    cv_download: 'скачали CV', press_kit_download: 'скачали из пресс-кита', telegram_channel_click: 'перешли в Telegram-канал',
    telegram_bot_click: 'перешли в бота', vk_click: 'перешли в VK', email_click: 'нажали на почту', review_submit: 'отправили отзыв', rss_click: 'нажали RSS'
  };
  var stPeriod = '30';
  function nf(n) { return Math.round(Number(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function topRows(map, n, label) {
    return Object.keys(map || {}).map(function (k) { return [k, map[k]]; }).sort(function (a, b) { return b[1] - a[1]; })
      .slice(0, n).map(function (r) { return [label ? (label[r[0]] || r[0]) : r[0], nf(r[1])]; });
  }
  function renderStatsPeriods() {
    var box = $('st-periods'); box.textContent = '';
    ST_PERIODS.forEach(function (p) {
      var b = el('button', { type: 'button', cls: 'filter-pill' + (stPeriod === p[0] ? ' active' : ''), 'aria-pressed': stPeriod === p[0] ? 'true' : 'false', text: p[1] });
      b.addEventListener('click', function () { stPeriod = p[0]; renderStatsPeriods(); loadStats(); });
      box.appendChild(b);
    });
  }
  function renderStats(d) {
    var box = $('st-body'); box.textContent = '';
    var t = d.total;
    var span = d.from === d.to ? d.from.split('-').reverse().join('.') : d.from.split('-').reverse().join('.') + ' — ' + d.to.split('-').reverse().join('.');
    box.appendChild(el('p', { cls: 'ok-note', text: span }));
    box.appendChild(el('div', { cls: 'ok-stat-cards' }, [
      el('div', { cls: 'ok-stat' }, [el('div', { cls: 'n', text: nf(t.views) }), el('div', { cls: 'l', text: 'просмотров' })]),
      el('div', { cls: 'ok-stat' }, [el('div', { cls: 'n', text: nf(t.visits) }), el('div', { cls: 'l', text: 'визитов' })]),
      el('div', { cls: 'ok-stat' }, [el('div', { cls: 'n', text: (d.exact ? '' : '≈ ') + nf(d.visitors) }), el('div', { cls: 'l', text: 'посетителей' + (d.exact ? '' : ' (оценка сверху)') })])
    ]));
    if (!t.views && !Object.keys(t.events || {}).length) { box.appendChild(el('p', { cls: 'ok-note', text: 'За этот период посещений нет.' })); return; }
    if (d.days.length > 1) {
      var max = Math.max.apply(null, d.days.map(function (x) { return x.views; }).concat([1]));
      var wrap = el('div', { cls: 'ok-tablewrap' }, [el('table', { cls: 'ok-table' }, [
        el('thead', {}, [el('tr', {}, ['День', 'Просмотры', 'Визиты', 'Посетители за день'].map(function (h) { return el('th', { scope: 'col', text: h }); }))]),
        el('tbody', {}, d.days.slice().reverse().map(function (x) {
          var bar = el('span', { cls: 'ok-bar', 'aria-hidden': 'true' }); bar.style.width = Math.max(2, Math.round(110 * x.views / max)) + 'px';
          return el('tr', {}, [el('td', { text: x.date.split('-').reverse().join('.') }), el('td', {}, [el('span', { cls: 'ok-barcell' }, [bar, el('span', { text: nf(x.views) })])]),
            el('td', { text: nf(x.visits) }), el('td', { text: nf(x.daily) })]);
        }))
      ])]);
      box.appendChild(el('h3', { cls: 'ok-h3', text: 'По дням' })); box.appendChild(wrap);
    }
    [['Страницы', topRows(t.pages, 15), ['Страница', 'Просмотры']],
     ['Откуда пришли', topRows(t.sources, 12, ST_SRC), ['Источник', 'Визиты']],
     ['Метки UTM (QR-коды, ссылки в постах)', topRows(t.utm, 12).map(function (r) { return [r[0].split('|').join(' / '), r[1]]; }), ['source / medium / campaign', 'Визиты']],
     ['Действия', topRows(t.events, 12, ST_GOAL), ['Что сделали', 'Раз']],
     ['Устройства', topRows(t.devices, 4, ST_DEV), ['Устройство', 'Просмотры']],
     ['Язык', topRows(t.langs, 2, { ru: 'русская версия', en: 'английская версия' }), ['Версия сайта', 'Просмотры']],
     ['Не нашли страницу (404)', topRows(t.missing, 15), ['Адрес', 'Раз']]
    ].forEach(function (b) {
      if (!b[1].length) return;
      box.appendChild(el('h3', { cls: 'ok-h3', text: b[0] }));
      box.appendChild(table(b[2], b[1]));
    });
  }
  function loadStats() { return api('admin.stats', null, { period: stPeriod }).then(renderStats).catch(fail); }

  // ── загрузка ────────────────────────────────────────────────────
  function fail(e) { status('adm-status', errText(e.code), 'error'); }
  function loadOverview() { return api('admin.overview').then(renderOverview).catch(fail); }
  function loadOrders() { return api('admin.orders').then(function (d) { state.orders = d.orders; renderOrders(); }).catch(fail); }
  function loadLeads() { return api('admin.leads').then(function (d) { state.leads=d.leads; renderLeads(d.leads); }).catch(fail); }
  function loadClients() { return api('admin.clients').then(function (d) { state.clients=d.clients; renderClients(d.clients); }).catch(fail); }
  function loadPdlog() { return api('admin.pdlog').then(function (d) { renderPdlog(d.rows); }).catch(fail); }
  function loadAll() { status('adm-status', ''); loadOverview(); loadOrders(); loadLeads(); loadClients(); renderStatsPeriods(); loadStats(); loadPdlog(); }

  // ── новый счёт ──────────────────────────────────────────────────
  function initNewForm() {
    var sel = $('nf-service');
    sel.addEventListener('change', function () {
      var o = sel.options[sel.selectedIndex];
      $('nf-amount').value=o?.getAttribute('data-price')||'';
    });
    $('new-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      if(state.sending||state.readOnly||!state.canBill||!ev.target.reportValidity())return;
      const payer={type:'person'};
      state.sending=true;
      var button=$('new-form').querySelector('button[type=submit]');button.disabled=true;
      status('nf-status', 'Создаю…');
      api('admin.order-create', {
        email: val('nf-email'), name: val('nf-name'), serviceId: sel.value || undefined, agreed:$('nf-agreed').checked,
        amount: Number(val('nf-amount')), note: val('nf-note'), lang: $('nf-lang').value, payer: payer, send: $('nf-send').checked
      }).then(function (d) {
        status('nf-status', 'Счёт ' + d.order.id + ' создан' + (d.mailed ? ', письмо принято почтовым сервисом.' : '. Ссылка: ' + d.order.link), 'ok');
        $('new-form').reset();
        loadOrders(); loadOverview();
      }).catch(function (e) { status('nf-status', errText(e.code), 'error'); }).finally(function(){state.sending=false;button.disabled=!state.canBill;});
    });
  }

  // Owner-only. All labels and contacts go through textContent.
  let queue = [], queueEpoch = 0, queueBusy = false, queueEnglish = false;
  const words = (ru, en) => queueEnglish ? en : ru;
  const queueStates = {
    new:['Новая','New'], review:['На рассмотрении','In review'], approved:['Одобрена','Approved'],
    declined:['Отклонена','Declined'], sent:['Отправлена','Sent']
  };
  const queueActions = {
    review:['Рассмотреть','Review'], approved:['Одобрить','Approve'], declined:['Отклонить','Decline'],
    sent:['Отметить отправленной','Mark as sent'], merge:['Объединить','Merge']
  };
  const contactText = r => [r.email, r.handle, r.tg && 'Telegram ID '+r.tg].filter(Boolean).join(' · ');
  const pending = r => ['new','review'].includes(r.status);
  function clearQueue() {
    queueEpoch++; queue = []; queueBusy = false;
    $('mq-mail-form').reset(); $('mq-mail').open = false;
    $('mq-list').replaceChildren(); $('mq-search').value = ''; $('mq-status').textContent = '';
  }
  function queueControls() {
    const select = $('mq-filter'), chosen = select.value || 'open';
    $('invitations').lang = queueEnglish ? 'en' : 'ru';
    $('mq-lang').textContent = queueEnglish ? 'RU' : 'EN';
    $('mq-title').textContent = words('Приглашения MEDIA','MEDIA invitations');
    $('mq-hint').textContent = words('Сверьте контакт перед отправкой. Одобрение меняет только статус. Создайте ссылку через /invite, отправьте её вручную и отдельно подтвердите вход в MEDIA.',
      'Verify the contact first. Approval only updates the status. Use /invite, send the link manually and confirm access in MEDIA separately.');
    $('mq-mail-title').textContent = words('Заявка из почты','Request received by email');
    $('mq-add').textContent = words('Добавить','Add');
    $('mq-refresh').textContent = words('Обновить','Refresh');
    $('mq-search').placeholder = words('Почта, @имя или ID','Email, @username or ID');
    $('mq-search').setAttribute('aria-label',$('mq-search').placeholder);
    select.setAttribute('aria-label',words('Статус','Status'));
    select.replaceChildren();
    for (const [value, pair] of Object.entries({open:['В работе','Open'],all:['Все','All'],...queueStates}))
      select.append(el('option',{value,text:words(...pair)}));
    select.value = chosen;
  }
  function renderQueue() {
    const node = $('mq-list'), filter = $('mq-filter').value, q = val('mq-search').toLowerCase();
    node.replaceChildren();
    const visible = queue.filter(r => (filter === 'all' || filter === r.status ||
      (filter === 'open' && (pending(r) || r.status === 'approved'))) && contactText(r).toLowerCase().includes(q));
    if (!visible.length && !queueBusy) node.append(el('p',{text:words('Заявок нет','No requests')}));
    const sources = {mail:words('Письмо','Email'),web:words('Сайт','Site'),account:words('Кабинет','Account'),info:'@orgculture_bot',media:'@media_orgculture_bot'};
    const unlinked = queue.filter(t=>pending(t) && !t.email);
    for (const r of visible) {
      const card = el('article',{cls:'mq-card'});
      const actions = el('div',{cls:'mq-actions'});
      card.append(el('strong',{text:contactText(r)}),
        el('p',{text:[words(...queueStates[r.status]),r.lang.toUpperCase(),dt(r.created)].join(' · ')}),
        el('p',{cls:'ok-note',text:r.sources.map(s=>sources[s]).join(' + ')}));
      const action = (key, other) => {
        const button = el('button',{type:'button',cls:'btn-line btn-line-ghost',text:words(...queueActions[key])});
        button.disabled = queueBusy || state.readOnly;
        button.onclick = () => runQueue(r,key,other?.());
        actions.append(button);
      };
      for (const key of {new:['review','approved','declined'],review:['approved','declined'],
        approved:['sent','declined'],declined:['review'],sent:[]}[r.status]) action(key);
      if (pending(r) && r.email && !r.tg && !r.handle) {
        const others = unlinked;
        if (others.length) {
          const label = words('Связать с Telegram…','Match to Telegram…');
          const select = el('select',{'aria-label':label},[el('option',{value:'',text:label})]);
          const fill = () => {
            if (select.length === 1)
              for (const t of others) select.append(el('option',{value:t.id,text:contactText(t)}));
          };
          select.onfocus = select.onpointerdown = fill;
          actions.append(select);
          action('merge',()=>others.find(t=>t.id===select.value));
          const merge = actions.lastChild;
          merge.disabled = true;
          select.onchange = () => { merge.disabled = !select.value || state.readOnly || queueBusy; };
        }
      }
      if (r.history.length) {
        const details = el('details',{},[el('summary',{text:words('История','History')})]);
        for (const h of r.history) details.append(el('p',{text:dt(h.at)+' · '+words(...queueActions[h.action])}));
        card.append(details);
      }
      card.append(actions); node.append(card);
    }
  }
  async function runQueue(row, action, other) {
    if (queueBusy || $('adm-app').hidden || (row && state.readOnly)) return;
    const epoch = ++queueEpoch;
    let body;
    if (action === 'mail') {
      if (state.readOnly) return;
      const contact = val('mq-email');
      if (!window.confirm(words('Получена заявка с адреса ','Request received from ')+contact+'?')) return;
      body = {contact,lang:$('mq-mail-lang').value,confirmed:true};
    } else if (row) {
      if (action === 'merge' && !other) return;
      const question = words(...queueActions[action])+' · '+contactText(row)+(other ? ' + '+contactText(other) : '')+'?';
      const note = action === 'merge' ? words('Подтвердите, что это один человек.','Confirm this is the same person.') :
        words('Изменится только статус. Ссылка не отправляется, доступ не открывается.',
          'Status only. No link is sent and no access is granted.');
      if (!window.confirm(question+'\n'+note)) return;
      body = {id:row.id,revision:row.revision,action,confirmed:true};
      if (other) Object.assign(body,{otherId:other.id,otherRevision:other.revision});
    }
    queueBusy = true;
    $('mq-refresh').disabled = true;
    $('mq-mail').hidden = !!state.readOnly;
    $('mq-add').disabled = true;
    status('mq-status',words('Подождите…','Please wait…'));
    renderQueue();
    try {
      if (body) {
        const result = await api(action === 'mail' ? 'admin.media-mail' : 'admin.media-decision',body);
        if (epoch !== queueEpoch) return;
        if (!result.ok) throw Error();
        if (action === 'mail') {
          $('mq-filter').value = 'all'; $('mq-search').value = body.contact;
          $('mq-mail-form').reset(); $('mq-mail').open = false;
        }
      }
      const response = await api('admin.media-queue');
      if (epoch !== queueEpoch) return;
      if (!Array.isArray(response.items)) throw Error();
      queue = response.items;
      status('mq-status',body ? words('Сохранено','Saved') : '');
    } catch (e) {
      if (epoch !== queueEpoch) return;
      queue = [];
      status('mq-status',e.code === 'queue_conflict' ? words('Заявка изменилась. Обновите список.','Request changed. Refresh the list.') :
        words('Не удалось проверить очередь. Обновите список.','Could not verify the queue. Refresh the list.'),'error');
    } finally {
      if (epoch === queueEpoch) {
        queueBusy = false; $('mq-refresh').disabled = false; $('mq-add').disabled = false;
        if (queue.length || !$('mq-status').classList.contains('is-error')) renderQueue();
        else $('mq-list').replaceChildren();
      }
    }
  }
  function initQueue() {
    queueControls();
    $('mq-lang').onclick = () => { queueEnglish = !queueEnglish; queueControls(); renderQueue(); };
    $('mq-mail-form').onsubmit = e => { e.preventDefault(); runQueue(null,'mail'); };
    $('mq-refresh').onclick = () => runQueue();
    $('mq-filter').onchange = renderQueue;
    $('mq-search').oninput = renderQueue;
  }

  function start() {
    initQueue();
    if (!API) { status('adm-status', 'ACCOUNT_API в gen.py не задан — админка подключится после выкладки функции.'); $('adm-app').hidden = false; return; }
    $('adm-login').addEventListener('submit', function(ev){ev.preventDefault();location.href='team/#admin';});
    $('adm-logout').addEventListener('click', function () { setTok(''); showLogin(); });
    $('or-search').addEventListener('input', function () { state.search = val('or-search'); renderOrders(); });
    window.addEventListener('hashchange', navigate);
    $('ld-query').addEventListener('input',()=>renderLeads(state.leads));
    $('ld-filter').addEventListener('change',()=>renderLeads(state.leads));
    $('cl-query').addEventListener('input',()=>renderClients(state.clients));
    $('new-form').hidden=true;initNewForm();
    if (tok()) showApp(); else showLogin();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
