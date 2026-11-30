(() => {
  const map = document.querySelector('[data-culture-map]');
  if (!map) return;
  const form = map.querySelector('[data-culture-filters]');
  const count = map.querySelector('[data-culture-count]');
  const cards = Array.from(map.querySelectorAll('[data-culture-card]'));
  const ru = document.documentElement.lang === 'ru';
  const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/\s+/g, ' ').trim();
  const searches = cards.map(card => normalize(card.textContent));

  function filter() {
    const {q, category, route} = form.elements;
    const terms = normalize(q.value).split(' ').filter(Boolean);
    let visible = 0;
    cards.forEach((card, index) => {
      card.hidden = (!!category.value && card.dataset.category !== category.value)
        || (!!route.value && card.dataset.route !== route.value)
        || !terms.every(term => searches[index].includes(term));
      if (!card.hidden) visible += 1;
    });
    count.textContent = visible ? (ru ? 'Показано ' : 'Showing ') + visible + (ru ? ' из ' : ' of ') + cards.length
      : (ru ? 'Ничего не найдено. Измени поиск или сбрось фильтры.' : 'No results. Try a different search or reset the filters.');
  }

  form.addEventListener('input', filter);
  form.addEventListener('change', filter);
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  form.addEventListener('reset', () => requestAnimationFrame(filter));
  window.addEventListener('hashchange', () => {
    const selected = cards.find(card => '#' + card.id === location.hash);
    if (selected?.hidden) { form.reset(); filter(); selected.scrollIntoView(); }
  });
  form.hidden = false;
  count.hidden = false;
  filter();
})();
