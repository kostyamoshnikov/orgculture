// Only check public availability while a sign-in screen is open. Never retry a sign-in.
(() => {
  const box = document.getElementById('cms-auth') || document.getElementById('adm-login');
  const team = box?.id === 'cms-auth';
  const base = team ? document.querySelector('meta[name="orgculture-cms-api"]')?.content : window.OK_ACCOUNT?.api;
  if (!box || !base || location.hostname === '127.0.0.1') return;
  const url = new URL(base, location.href);
  url.searchParams.set('r',team ? 'cms.capabilities' : 'health');
  const report = document.createElement('p');
  report.setAttribute('role','status');
  report.className = 'cms-muted';
  report.style.cssText = 'font:inherit;font-size:.95rem;line-height:1.55;margin-top:1rem';
  report.hidden = true;
  box.append(report);
  let busy = false, retry, delay = 30000;
  async function check() {
    if (busy || document.hidden || box.hidden) return;
    clearTimeout(retry);
    busy = true;
    const abort = new AbortController();
    const timeout = setTimeout(()=>abort.abort(),7000);
    let note = '';
    try {
      const response = await fetch(url,{cache:'no-store',credentials:'omit',
        redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal});
      if (!response.ok) throw Error();
      const info = await response.json();
      if (team && info.mode === 'disabled') note = 'Рабочий кабинет пока выключен на сервере.';
      else if (team ? !info.mode : info.ok !== true) throw Error();
    } catch {
      note = navigator.onLine ? 'Нет ответа от сервера входа. Соединение проверится автоматически.' :
        'Нет связи с интернетом. Проверка продолжится после подключения.';
    } finally {
      clearTimeout(timeout);
      busy = false;
    }
    report.textContent = note;
    report.hidden = !note;
    if (note) {
      retry = setTimeout(check, delay);
      delay = Math.min(delay*2,300000);
    } else delay = 30000;
  }
  new MutationObserver(()=>{ if (box.hidden) clearTimeout(retry); else check(); })
    .observe(box,{attributeFilter:['hidden']});
  window.addEventListener('online',check);
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden && !report.hidden) check(); });
  check();
})();
