// The order in the localised texts index determines the three illustrated features.
// Leave the pre-rendered home page intact if the index is offline or incomplete.
(() => {
  'use strict';
  const slot = document.querySelector('[data-latest-texts]');
  if (!slot) return;
  const source = new URL(document.documentElement.lang === 'en' ? '/en/texts/' : '/texts/', location.origin);
  const titleOf = (x, selector) => x.querySelector(selector)?.textContent.trim() || '';
  function local(value, prefix) {
    if (!value) return null;
    const url = new URL(value, source);
    if (url.origin !== source.origin || url.username || url.password ||
        !url.pathname.startsWith(prefix) || url.hash) return null;
    return url.pathname + url.search;
  }
  async function refresh() {
    const reply = await fetch(source, {credentials:'omit',cache:'no-cache',redirect:'error'});
    if (!reply.ok) return;
    const markup = await reply.text();
    // Inert template. Only text, local URLs and intrinsic dimensions are copied.
    const html = document.createElement('template');
    html.innerHTML = markup;
    const originals = [...slot.querySelectorAll('a.card')];
    const seen = new Set(), list = [];
    for (const card of html.content.querySelectorAll('#texts-grid a.card')) {
      const photo = card.querySelector('.thumb img');
      if (!photo) continue;
      const link = local(card.getAttribute('href'), source.pathname);
      const src = local(photo.getAttribute('src'), '/images/');
      const title = titleOf(card,'h3'), summary = titleOf(card,'.body p'), tag = titleOf(card,'.tag');
      if (!link || link === source.pathname || !src || !title || !tag || seen.has(link)) continue;
      seen.add(link);
      const item = originals[list.length]?.cloneNode(true);
      if (!item) return;
      const img = item.querySelector('.thumb img');
      item.setAttribute('href',link);
      item.dataset.tag = tag;
      item.querySelector('h3').textContent = title;
      item.querySelector('.body p').textContent = summary;
      item.querySelector('.tag').textContent = tag;
      img.alt = photo.getAttribute('alt') || title;
      img.src = src;
      for (const d of ['width','height']) {
        const dim = photo.getAttribute(d);
        if (/^[1-9]\d{0,4}$/.test(dim)) img.setAttribute(d, dim);
        else img.removeAttribute(d);
      }
      list.push(item);
      if (list.length === originals.length) break;
    }
    if (list.length !== originals.length || slot.contains(document.activeElement)) return;
    const signature = el => [el.href,el.querySelector('img').src,el.textContent.replace(/\s+/g,' ').trim()].join('|');
    if (list.some((item,i) => signature(item) !== signature(originals[i]))) slot.replaceChildren(...list);
  }
  refresh().catch(() => {});
})();
