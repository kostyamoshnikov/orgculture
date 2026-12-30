(() => {
  'use strict';
  const root = document.querySelector('.portfolio');
  if (!root) return;
  const filters = root.querySelector('.work-filters');
  const tabs = Array.from(filters.querySelectorAll('[data-filter]'));
  const search = filters.querySelector('input');
  const feedback = root.querySelector('.work-feedback');
  const status = feedback.querySelector('[role=status]');
  const rows = Array.from(root.querySelectorAll('#works article'));
  const languages = document.querySelectorAll('header a.lang-switch');
  const english = document.documentElement.lang === 'en';
  const normalize = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
  let active = 'all';
  function paint() {
    const raw = search.value.toLowerCase().trim().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    // Match a pasted domain as a whole. A person's name can also appear on other sites.
    const address = /^[a-z0-9.-]+\.[a-z]{2,}(?:\/|$)/.test(raw);
    const query = normalize(raw);
    const words = query ? query.split(' ') : [];
    let shown = 0;
    for (const row of rows) {
      const match = active === 'all' || row.dataset.kind.split(' ').includes(active);
      const content = words.length && normalize([row.dataset.alias, ...Array.from(
        row.querySelectorAll('h2, p, .work-role, .work-date, .work-link, .work-status'),
        node => node.textContent + ' ' + (node.getAttribute('href') || '')
      )].join(' '));
      const found = address
        ? [...row.querySelectorAll('.work-link')].some(a =>
          (a.getAttribute('href').replace(/^https?:\/\//, '') + ' ' + a.textContent).toLowerCase().includes(raw))
        : words.every(word => content.includes(word));
      row.hidden = !match || !found;
      if (!row.hidden) shown++;
    }
    tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === active)));
    feedback.hidden = !search.value;
    status.textContent = shown ? (english ? 'Matches · ' : 'Найдено · ') + shown
      : (english ? 'No matches. Try another name or category.' : 'Ничего не нашлось. Попробуйте другое название или раздел.');
  }
  function sync() {
    const fragment = location.hash.slice(1);
    const selected = tabs.find(b => b.dataset.filter === fragment);
    const entry = rows.find(row => row.id === fragment);
    active = selected ? fragment : 'all';
    if (entry) search.value = '';
    for (const link of languages) link.hash = (selected || entry) ? fragment : '';
    paint();
  }
  function select(kind) {
    search.value = '';
    const hash = kind === 'all' ? '' : '#' + kind;
    if (hash !== location.hash) history.pushState(null, '', location.pathname + location.search + hash);
    sync();
  }
  tabs.forEach(button => button.addEventListener('click', () => select(button.dataset.filter)));
  feedback.querySelector('button').addEventListener('click', () => {
    select('all');
    search.focus({preventScroll:true});
  });
  search.addEventListener('input', paint);
  // Re-evaluate the search if a published edit arrives after the visitor starts typing.
  new MutationObserver(() => { if (search.value) paint(); })
    .observe(root.querySelector('#works'), {subtree:true, childList:true, characterData:true});
  window.addEventListener('hashchange', sync);
  window.addEventListener('pageshow', sync);
  filters.hidden = false;
  sync();
})();
