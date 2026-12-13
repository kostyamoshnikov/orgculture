(() => {
  const $ = sel => document.querySelector(sel);
  const items = [...document.querySelectorAll('.gift')];
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const budget = $('select');
  const share = $('.share');
  const toast = $('.toast');
  const page = new URL('./', location.href);
  let current = 'all';
  let timer;

  function filter(kind) {
    current = kind;
    const max = Number(budget.value);
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === kind));
    let count = 0;
    for (const card of items) {
      card.hidden = (kind !== 'all' && card.dataset.kind !== kind) ||
        (max > 0 && Number(card.dataset.price) > max);
      if (!card.hidden) count++;
    }
    $('.empty').hidden = !!count;
    $('#results').textContent = 'Показано подарков — ' + count;
    if (location.hash.startsWith('#gift-')) history.replaceState(null, '', location.pathname);
  }
  buttons.forEach(b => b.addEventListener('click', () => filter(b.dataset.filter)));
  budget.addEventListener('change', () => filter(current));
  $('.empty button').addEventListener('click', () => {
    budget.value = '0';
    filter('all');
    buttons[0].focus();
  });
  function reveal() {
    const target = items.find(i => '#' + i.id === location.hash);
    if (!target) return;
    if (target.hidden) {
      const hash = location.hash;
      budget.value = '0';
      filter('all');
      history.replaceState(null, '', hash);
    }
    target.scrollIntoView({block:'center'});
  }
  window.addEventListener('hashchange', reveal);
  window.addEventListener('pageshow', () => {
    if (location.hash.startsWith('#gift-')) reveal();
    else filter(current);
  });

  async function copy(url) {
    try {
      await navigator.clipboard.writeText(url);
      clearTimeout(timer);
      toast.hidden = false;
      toast.textContent = 'Ссылка скопирована';
      timer = setTimeout(() => { toast.hidden = true; }, 2450);
    } catch {
      const field = $('dialog input');
      field.value = url;
      if (!$('dialog').showModal) return window.prompt('Скопируйте ссылку', url);
      $('dialog').showModal();
      field.focus();
      field.select();
    }
  }
  share.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({title:document.title, url:page.href});
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    await copy(page.href);
  });
  for (const item of items) {
    const button = item.querySelector('.copy');
    button.addEventListener('click', () => copy(page.href + '#' + item.id));
    button.hidden = false;
  }
  share.hidden = false;
  $('.tools').hidden = false;
})();
