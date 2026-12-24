// The website and bot use the same public catalogue. Keep the HTML as an offline fallback.
(() => {
  'use strict';
  const map = document.querySelector('[data-culture-map]');
  if (!map) return;
  const en = document.documentElement.lang === 'en';
  const form = map.querySelector('[data-culture-filters]');
  const count = map.querySelector('[data-culture-count]');
  const grid = map.querySelector('.culture-grid');
  const {q,category,route} = form.elements;
  const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё','е').replace(/\s+/g,' ').trim();
  const labels = new Map([...category.options].filter(o=>o.value).map(o=>[o.value,o.text]));
  let cards = [...grid.querySelectorAll('[data-culture-card]')];
  let searches;
  function index() {
    searches = cards.map(c => normalize(c.textContent + ' ' + c.dataset.route));
  }
  function filter() {
    const terms = normalize(q.value).split(' ').filter(Boolean);
    let shown = 0;
    cards.forEach((card,i) => {
      card.hidden = (!!category.value && card.dataset.category !== category.value) ||
        (!!route.value && card.dataset.route !== route.value) ||
        !terms.every(term => searches[i].includes(term));
      if (!card.hidden) shown++;
    });
    count.textContent = shown ? (en ? 'Showing '+shown+' of '+cards.length : 'Показано '+shown+' из '+cards.length) :
      (en ? 'No matches. Change your search or reset the filters.' : 'Ничего не найдено. Измени поиск или сбрось фильтры.');
  }
  function reveal() {
    const selected = cards.find(c => '#' + c.id === location.hash);
    if (selected) {
      if (selected.hidden) { form.reset(); filter(); }
      selected.scrollIntoView();
    }
  }
  function node(tag,cls,text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function entry(row,ids) {
    const {id,category,route,title,creator,reason,year,source,review} = row;
    if (![id,category,route,title,creator,reason,source].every(v=>typeof v==='string' && v.trim()) ||
        !/^[a-z0-9_-]{1,120}$/i.test(id) || ids.has(id) || !labels.has(category) ||
        !/^\d{4}$/.test(String(year))) throw Error('Некорректная запись карты');
    ids.add(id);
    const card = node('article','culture-card');
    card.id = 'culture-' + id;
    Object.assign(card.dataset,{cultureCard:'',category,route:route.trim()});
    const links = node('div','culture-card-links');
    function addLink(value,label,internal) {
      const url = new URL(value, location.href);
      if (url.username || url.password || (url.protocol !== 'https:' && url.origin !== location.origin) ||
          (internal && (url.origin !== location.origin || !/^\/(en\/)?texts\//.test(url.pathname)))) {
        throw Error('Некорректный адрес');
      }
      const a = node('a','',label);
      a.href = url.href;
      if (!internal) { a.target='_blank'; a.rel='noopener noreferrer'; }
      links.append(a);
    }
    addLink(source,en?'Source':'Об источнике',false);
    if (review) {
      const path = /^[a-z0-9_-]+$/i.test(review) ? (en?'/en/texts/':'/texts/') + review + '/' : review;
      addLink(path,en?'Read essay':'Читать текст',true);
    }
    const meta = node('p','culture-meta',labels.get(category) + ' · ' + year);
    card.append(meta,node('h3','',title),node('p','culture-creator',creator),node('p','',reason),links);
    return card;
  }
  function options(select,values) {
    const saved = select.value;
    select.replaceChildren(select.options[0], ...values.map(([value,label]) => new Option(label,value)));
    if (values.some(([key]) => key===saved)) select.value = saved;
  }
  async function sync() {
    const reply = await fetch(en ? '/assets/culture-map.en.json' : '/assets/culture-map.json',{cache:'no-cache',credentials:'omit',redirect:'error'});
    if (!reply.ok) return;
    const data = await reply.json();
    if (data.version !== 1 || !Array.isArray(data.items) || !data.items.length) return;
    const ids = new Set();
    const next = data.items.map(row => entry(row,ids));
    const formats = new Set(next.map(c=>c.dataset.category));
    const routes = [...new Set(next.map(c=>c.dataset.route))];
    if (grid.contains(document.activeElement)) return;
    options(category,[...labels].filter(([key])=>formats.has(key)));
    options(route,routes.map(r=>[r,r]));
    const moved = next.map(c=>c.id).join() !== cards.map(c=>c.id).join();
    grid.replaceChildren(...next);
    cards = next;
    index();
    filter();
    if (moved && !q.value && !route.value && !category.value) reveal();
  }
  form.addEventListener('input',filter);
  form.addEventListener('change',filter);
  form.addEventListener('submit',e=>{ e.preventDefault(); filter(); });
  form.addEventListener('reset',()=>{
    // Native controls restore their defaults only after reset handlers finish.
    // Use a task so this also works in inactive tabs and off-screen frames.
    setTimeout(filter,0);
  });
  window.addEventListener('hashchange',reveal);
  form.hidden = count.hidden = false;
  index(); filter();
  sync().catch(()=>{});
})();
