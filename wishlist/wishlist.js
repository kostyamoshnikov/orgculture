(() => {
  const $ = sel => document.querySelector(sel);
  const en = document.documentElement.lang === 'en';
  const languageLink = $('.wish-lang');
  const items = [...document.querySelectorAll('.gift')];
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const budget = $('select');
  const share = $('.share');
  const toast = $('.toast');
  const page = new URL('./', location.href);
  let current = 'all';
  let timer;

  // The number and price of gifts come from the cards. Recount for each budget.
  const available = new Set(buttons.map(b=>b.dataset.filter));
  const priceOf = item => {
    const raw = item.dataset.price || '';
    const n = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n)) return null;
    item.querySelector('.sale strong').textContent = n.toLocaleString(en ? 'en-GB' : 'ru-RU') + '\u00a0₽';
    return n;
  };
  const costs = new Map(items.map(item=>[item,priceOf(item)]));
  const visibleFor = (item,max) => !max || (costs.get(item) !== null && costs.get(item) <= max);
  function selection() {
    const url = new URL(page);
    if (current !== 'all') url.searchParams.set('kind',current);
    if (Number(budget.value)) url.searchParams.set('max',budget.value);
    return url;
  }
  function filter(kind,edited=true) {
    current = available.has(kind) ? kind : 'all';
    const max = Number(budget.value);
    const counts = {all:0};
    let count = 0;
    for (const card of items) {
      const match = visibleFor(card,max);
      if (match) {
        counts.all++;
        const key = card.dataset.kind;
        counts[key] = (counts[key] || 0) + 1;
      }
      card.hidden = !match || (current !== 'all' && card.dataset.kind !== current);
      if (!card.hidden) count++;
    }
    for (const b of buttons) {
      b.setAttribute('aria-pressed', b.dataset.filter === current);
      b.querySelector('span').textContent = counts[b.dataset.filter] || 0;
    }
    $('.empty').hidden = !!count;
    $('#results').textContent = (en ? 'Gifts shown — ' : 'Показано подарков — ') + count;
    share.disabled = !count;
    if (edited) history.replaceState(null,'',selection().href);
    if (languageLink) {
      const target = new URL(languageLink.href);
      target.search = selection().search;
      target.hash = location.hash;
      languageLink.href = target.href;
    }
  }
  buttons.forEach(b => b.addEventListener('click', () => filter(b.dataset.filter)));
  budget.addEventListener('change', () => filter(current));
  $('.empty button').addEventListener('click', () => {
    budget.value = '0';
    filter('all');
    buttons[0].focus();
  });
  function restore() {
    const params = new URLSearchParams(location.search);
    const target = items.find(i => '#' + i.id === location.hash);
    const max = params.get('max');
    budget.value = [...budget.options].some(o=>o.value===max) && !target ? max : '0';
    filter(target ? 'all' : params.get('kind'),false);
    if (target) target.scrollIntoView({block:'center'});
  }
  window.addEventListener('hashchange',restore);
  window.addEventListener('pageshow',restore);
  window.addEventListener('popstate',restore);

  async function copy(url) {
    try {
      await navigator.clipboard.writeText(url);
      clearTimeout(timer);
      toast.hidden = false;
      toast.textContent = en ? 'Link copied' : 'Ссылка скопирована';
      timer = setTimeout(() => { toast.hidden = true; }, 2450);
    } catch {
      const field = $('dialog input');
      field.value = url;
      if (!$('dialog').showModal) return window.prompt(en ? 'Copy the link' : 'Скопируйте ссылку', url);
      $('dialog').showModal();
      field.focus();
      field.select();
    }
  }
  share.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({title:document.title, url:selection().href});
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    await copy(selection().href);
  });
  for (const item of items) {
    const button = item.querySelector('.copy');
    button.addEventListener('click', () => copy(page.href + '#' + item.id));
    button.hidden = false;
  }
  restore();
  share.hidden = false;
  $('.tools').hidden = false;
})();
