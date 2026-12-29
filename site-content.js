// The order in the localised texts index determines the three illustrated features.
// Leave the pre-rendered home page intact if the index is offline or incomplete.
(() => {
  'use strict';
  const slot = document.querySelector('[data-latest-texts]');
  if (!slot) return;
  const source = new URL(document.documentElement.lang === 'en' ? '/en/texts/' : '/texts/', location.origin);
  function local(value, prefix) {
    if (!value) return null;
    const url = new URL(value, source);
    if (url.origin !== source.origin || url.username || url.password ||
        !url.pathname.startsWith(prefix) || url.hash) return null;
    return url.pathname + url.search;
  }
  async function refresh() {
    const reply = await fetch(new URL('latest.json',source), {credentials:'omit',cache:'no-cache',redirect:'error'});
    if (!reply.ok) return;
    const rows = await reply.json();
    if (!Array.isArray(rows) || rows.length!==3) return;
    const originals = [...slot.querySelectorAll('a.card')];
    const seen = new Set(), list = [];
    for (const card of rows) {
      if (!card || ![card.url,card.img,card.title,card.summary,card.tag].every(x=>typeof x==='string'))return;
      const link=local(card.url,source.pathname),src=local(card.img,'/images/');
      const {title,summary,tag}=card;
      if (!link || link === source.pathname || !src || !title || !tag || seen.has(link)) continue;
      seen.add(link);
      const sourceCard = originals.find(card => card.href === new URL(link, source).href);
      const item = (sourceCard || originals[list.length])?.cloneNode(true);
      if (item && !sourceCard) {
        for (const node of item.querySelectorAll('[data-edition-id]')) {
          node.removeAttribute('data-edition-id');
          node.removeAttribute('data-edition-legacy');
        }
      }
      if (!item) return;
      const img = item.querySelector('.thumb img');
      item.setAttribute('href',link);
      item.dataset.tag = tag;
      item.querySelector('h3').textContent = title;
      item.querySelector('.body p').textContent = summary;
      item.querySelector('.tag').textContent = tag;
      img.alt = card.alt || title;
      img.src = src;
      for (const d of ['width','height']) {
        const dim = card[d==='width'?'w':'h'];
        if (/^[1-9]\d{0,4}$/.test(dim)) img.setAttribute(d, dim);
        else img.removeAttribute(d);
      }
      list.push(item);
      if (list.length === originals.length) break;
    }
    if (list.length !== originals.length || slot.contains(document.activeElement)) return;
    const signature = el => [el.href,el.querySelector('img').src,el.textContent.replace(/\s+/g,' ').trim()].join('|');
    if (list.some((item,i) => signature(item) !== signature(originals[i]))) {
      slot.replaceChildren(...list);
      document.dispatchEvent(new Event('orgculture:latest'));
    }
  }
  refresh().catch(() => {});
})();
