// Only public, predefined destinations are shared. The current URL and form data are never copied.
(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const t = (ru, eng) => en ? eng : ru;
  const node = (tag, text, parent) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (parent) parent.append(el);
    return el;
  };
  function button(text, parent) {
    const b = node('button', text, parent);
    b.type = 'button';
    b.className = 'relay-action';
    return b;
  }
  function show(title, path, note) {
    if (!/^https:\/\/(kashtanka-artist\.ru|robot-kostya\.ru|orgculture\.ru)\/(en\/)?(press|programme|media)\/#[-a-z0-9.=]+$/.test(path)) return;
    const modal = node('dialog', '', document.body);
    modal.className = 'relay-dialog';
    modal.setAttribute('aria-labelledby','relay-title');
    const close = button(t('Закрыть','Close'),modal);
    close.autofocus = true;
    close.onclick = () => modal.close();
    modal.onclose = () => modal.remove();
    node('h2',title,modal).id = 'relay-title';
    node('p',note,modal);
    const canvas = node('canvas','',modal);
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label', t('QR-код для открытия ссылки','Scan to open this link'));
    const url = node('input','',modal);
    url.type = 'url';
    url.readOnly = true;
    url.value = path;
    url.setAttribute('aria-label',t('Ссылка','Link'));
    url.onclick = () => url.select();
    const actions = node('div','',modal);
    actions.className = 'relay-row';
    const report = node('div','',modal);
    report.setAttribute('role','status');
    const copy = button(t('Копировать ссылку','Copy link'), actions);
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(path);
        report.textContent = t('Ссылка скопирована','Link copied');
      } catch {
        url.focus(); url.select();
        report.textContent = t('Скопируйте выделенный адрес','Copy the selected address');
      }
    };
    if (navigator.share) {
      const send = button(t('Отправить','Share'),actions);
      send.onclick = async () => {
        try { await navigator.share({title, url:path}); }
        catch(e) { if (e.name !== 'AbortError') report.textContent = t('Скопируйте ссылку вручную','Copy the link instead'); }
      };
    }
    try {
      const code = window.qrcode(0,'M');
      code.addData(path,'Byte'); code.make();
      const n = code.getModuleCount(), unit = 12, size = (n+8)*unit;
      canvas.width = canvas.height = size;
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0,0,size,size); g.fillStyle = '#111';
      for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
        if (code.isDark(y,x)) g.fillRect((x+4)*unit,(y+4)*unit,unit,unit);
      }
      const png = node('a',t('Скачать QR','Save QR'),actions);
      png.className = 'relay-action';
      png.download = new URL(path).hostname+'-'+(en?'en':'ru')+'.png';
      png.href = canvas.toDataURL('image/png');
    } catch { canvas.hidden=true; }
    if (typeof modal.showModal !== 'function') {
      modal.remove();
      window.prompt(title,path);
      return;
    }
    modal.showModal();
  }

  const contents = document.querySelector('.programme .turn');
  if (contents) {
    const b = button(t('Поделиться разделом','Share chapter'));
    contents.before(b);
    b.onclick = () => {
      const part = document.querySelector('[data-chapter]:not([hidden])');
      if (!part || !['eyes','backstage','story','visit','after','museum'].includes(part.dataset.chapter)) return;
      show(part.querySelector('h2').textContent,
        'https://kashtanka-artist.ru/'+(en?'en/':'')+'programme/#'+part.dataset.chapter,
        t('Откроется этот раздел программки. Текст открытки и выбранный сеанс останутся у вас.',
          'This opens the current chapter. Your postcard text and chosen time stay private.'));
    };
  }
  const examples = document.querySelector('#examples .scenes');
  if (examples) {
    const slugs = ['music','video','books','bookmarks'];
    const language = document.querySelector('a.language[hreflang]');
    const radios = [...examples.querySelectorAll('input[name=scene]')];
    const setLanguageLink = i => {
      if (language) language.hash = 'example-'+slugs[i];
    };
    function openExample() {
      const i = slugs.findIndex(slug=>location.hash==='#example-'+slug);
      if (i<0 || !radios[i]) return;
      radios[i].checked = true;
      setLanguageLink(i);
      document.getElementById('examples').scrollIntoView({block:'start'});
    }
    radios.forEach((radio,i)=>{
      const panel = document.getElementById(radio.getAttribute('aria-controls'));
      if (!panel || !slugs[i]) return;
      const actions = node('div','',panel.querySelector('.benefit'));
      actions.className = 'relay-row';
      actions.append(panel.querySelector('.copy'));
      const b = button(t('Поделиться примером','Share example'),actions);
      const fragment = '#example-'+slugs[i];
      b.onclick = () => show(panel.querySelector('h3').textContent,
          'https://orgculture.ru/'+(en?'en/':'')+'media/'+fragment,
          t('Ссылка откроет этот пример на странице MEDIA. Доступ к боту оформляется отдельно.',
            'This link opens the example on the MEDIA page. Bot access is separate.'));
      radio.onchange = () => {
        if (!radio.checked) return;
        setLanguageLink(i);
        history.replaceState(history.state,'',fragment);
      };
    });
    openExample();
    window.addEventListener('hashchange',openExample);
  }
  if (document.querySelector('.pressList')) window.showReadingList = show;
})();
