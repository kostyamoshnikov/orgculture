'use strict';
const dialog = document.querySelector('dialog');
if (dialog && typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('[data-invite]')) {
    link.addEventListener('click', event => {
      if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return;
      event.preventDefault();
      dialog.showModal();
    });
  }
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}
const ru = document.documentElement.lang === 'ru';
if (navigator.clipboard && navigator.clipboard.writeText) {
  for (const button of document.querySelectorAll('.copy')) {
    const label = button.querySelector('span');
    const initial = label.textContent;
    const command = button.closest('.scene').querySelector('code');
    label.setAttribute('aria-live', 'polite');
    button.hidden = false;
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(command.textContent);
        label.textContent = ru ? 'Скопировано' : 'Copied';
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(command);
        label.textContent = ru ? 'Выделено для копирования' : 'Selected for copying';
      }
      timer = setTimeout(() => { label.textContent = initial; }, 2600);
    });
  }
}

const inviteForm = document.getElementById('invite-form');
if (inviteForm) {
  const input = document.getElementById('invite-contact');
  const consent = document.getElementById('invite-consent');
  const result = document.getElementById('invite-result');
  const submit = inviteForm.querySelector('button');
  const endpoint = 'https://functions.yandexcloud.net/d4eu91vsks0b2rov3moo?r=media.request';
  // On older servers keep the contact email visible without submitting anything.
  const options = dialog.querySelector('.invite-options');
  let queued = false;
  async function availability() {
    if (queued) return;
    try {
      const response = await fetch(endpoint.replace('media.request', 'health'), {
        cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
        signal:AbortSignal.timeout(6000)
      });
      const data = response.ok && await response.json();
      if (queued || data?.ok !== true || data.mediaRequests !== true) return;
      inviteForm.hidden = false;
      for (const a of options.querySelectorAll('[data-bot]')) a.hidden = data.requestBots?.[a.dataset.bot] !== true;
      options.hidden = !options.querySelector('a:not([hidden])');
    } catch { /* Email remains available. */ }
  }
  for (const open of document.querySelectorAll('[data-invite]')) open.addEventListener('click',availability);
  input.addEventListener('input', () => input.setCustomValidity(''));
  inviteForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (queued || inviteForm.hidden || submit.disabled || !consent.checked) return;
    const contact = input.value.trim();
    if (!/^(?:@[a-z][a-z0-9_]{3,31}|[^\s@]+@[^\s@]+\.[^\s@]{2,})$/i.test(contact)) {
      input.setCustomValidity(ru ? 'Укажите почту или @имя в Telegram.' : 'Enter an email or Telegram @username.');
      input.reportValidity();
      return;
    }
    submit.disabled = input.disabled = consent.disabled = true;
    result.textContent = ru ? 'Отправляем…' : 'Sending…';
    try {
      const res = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
        headers: {'Content-Type':'application/json'}, signal: AbortSignal.timeout(12000),
        body: JSON.stringify({contact, lang: ru ? 'ru' : 'en', consent:true})
      });
      if (!res.ok || (await res.json()).ok !== true) throw res.status;
      queued = true;
      inviteForm.reset();
      inviteForm.hidden = true;
      result.textContent = ru ? 'Заявка получена. Повторно отправлять её не нужно.' :
        'Request received. You only need to submit it once.';
      result.focus();
    } catch (code) {
      result.textContent = code === 429 ? (ru ? 'Слишком много попыток. Попробуйте позже.' : 'Too many attempts. Try again later.') :
        code === 400 ? (ru ? 'Проверьте контакт.' : 'Check your contact details.') :
        (ru ? 'Не удалось подтвердить отправку. Повторите позже или напишите на почту.' :
          'We could not confirm receipt. Try again later or email us.');
    } finally {
      submit.disabled = input.disabled = consent.disabled = false;
    }
  });
}
