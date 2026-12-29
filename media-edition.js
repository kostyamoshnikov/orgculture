;(() => {
  'use strict';
  const releaseOrigin = 'https://media-orgculture.devotedsnipe8.chatgpt.site';
  // IDs are assigned once in the source. Never derive a fallback from text or position.
  const primary = /^t2-[a-z0-9]{12}$/;
  const legacy = /^t[0-9]{1,5}-[a-z0-9]{1,7}$/;
  const keyPattern = /^t[0-9]{1,5}-[a-z0-9]{1,12}$/;
  const excluded = 'form,nav,footer,script,style,template,noscript,dialog,button,.price,.plan,.checkout,[aria-hidden=true],[hidden]';
  const validText = v => typeof v === 'string' && v.trim().length && v.length <= 6500 && !/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(v);
  const eligible = node => !node.childElementCount && !node.closest(excluded) &&
    validText(node.textContent.trim()) && !/₽|руб\.?|\bRUB\b/i.test(node.textContent);
  const rootOf = doc => doc.querySelector('main, #main:not(:empty)') || doc.body;

  function scan(doc, online = false) {
    const root = rootOf(doc);
    const counts = new Map(), candidates = [], errors = [];
    for (const node of doc.querySelectorAll('[data-edition-id],[data-edition-legacy]')) {
      const k = node.getAttribute('data-edition-id');
      const alias = node.getAttribute('data-edition-legacy');
      const keys = alias === null ? [k] : [k, alias];
      for (const key of keys) counts.set(key, (counts.get(key) || 0) + 1);
      if (!(online ? legacy : primary).test(k) || (alias !== null && !legacy.test(alias))) {
        errors.push(k || alias || '?');
      } else if (root.contains(node) && eligible(node)) {
        candidates.push({ node, k, alias, v: node.textContent.trim(), keys });
      }
    }
    for (const [key, count] of counts) if (count > 1) errors.push(key);
    const fields = candidates.filter(f => f.keys.every(key => counts.get(key) === 1));
    return { fields, errors };
  }

  // Normalize in memory only. A conflict never picks a winner by array order.
  function resolve(fields, copy) {
    const lookup = new Map(), grouped = new Map(), values = new Map(), conflicts = [];
    const result = { values, conflicts, invalid: false };
    for (const f of fields) {
      lookup.set(f.k, f.k);
      if (f.alias) lookup.set(f.alias, f.k);
    }
    if (!Array.isArray(copy) || copy.length > 350 || JSON.stringify(copy).length >= 120000) {
      result.invalid = true;
      return result;
    }
    for (const row of copy) {
      if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' ||
          !keyPattern.test(row[0]) || !validText(row[1])) {
        result.invalid = true;
        return result;
      }
      const key = lookup.get(row[0]);
      if (!key) conflicts.push({ rows: [row] });
      else {
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(row);
      }
    }
    for (const [key, rows] of grouped) {
      if (new Set(rows.map(r => r[0])).size !== rows.length ||
          new Set(rows.map(r => r[1])).size !== 1) conflicts.push({ key, rows });
      else values.set(key, rows[0][1]);
    }
    return result;
  }

  function apply(doc, initial, copy, online) {
    const current = scan(doc, online);
    const original = new Map(initial.fields.map(f => [f.k, f]));
    const { values, invalid } = resolve(current.fields, copy);
    if (invalid) return;
    for (const f of current.fields) {
      const old = original.get(f.k);
      if (old?.node === f.node && old.v === f.v && old.alias === f.alias && values.has(f.k)) {
        f.node.textContent = values.get(f.k);
      }
    }
  }

  // The owner dialog loads this same file before cms.js.
  const releasePages = ["home", "media/", "online", "mini", "manifesto/", "texts/", "projects/", "production/", "recommendations/", "about/", "contacts/", "press/", "faq/", "mentions/", "texts/dolzhno-byt-eto-rai/", "texts/dvoe-na-kachelyah/", "texts/robot-kostya/", "texts/vysokoe-razreshenie/", "texts/hod-korolevy/", "texts/dom-radio/", "texts/kurentzis-znal-videl-chuvstvoval/", "texts/annette/", "texts/maya-plisetskaya/", "texts/gerda/", "texts/medeya/", "texts/intervyu-v/", "texts/net-nuzhdy-pisat/", "texts/dnevnik-kinozala-liminalnye-prostranstva/", "texts/michael/", "texts/shurale/", "texts/nash-gorodok/", "texts/krasnaya-pustynya/", "texts/novyy-ozon/", "texts/novyy-dzharmush/", "texts/gamlet-kolyada-teatr/", "texts/poklonnitsa/", "texts/nebesnyy-taper/", "texts/vernost/", "texts/irlandets/", "texts/opasnaya-zhalost-blizkie-lyudi/", "texts/gadkie-lebedi/", "texts/myunhgauzen-brachnaya-istoriya/", "texts/lyubov-noe/", "texts/eyforiya/", "texts/za-belym-krolikom/", "texts/lyubimovka-pechenkin/", "texts/teodor-ioannovich-masterskaya/", "texts/starshiy-syn/", "texts/krolik-dzhodzho/", "texts/dyadya-vanya-tuminas/", "texts/mauzer-terzopulos/", "texts/shum-antishum-voronovskiy/", "projects/aelita-production/", "projects/koroche/", "projects/tochka-kyuri/", "projects/robot-kostya-project/", "projects/kashtanka/", "projects/tri-sestry-gribnaya-versiya/"];
  if (document.querySelector('meta[name="orgculture-cms-api"]')) {
    window.OrgEdition = Object.freeze({ scan, resolve, releaseOrigin, releasePages: Object.freeze(releasePages) });
    return;
  }
  const lang = (document.documentElement.lang || '').slice(0, 2);
  const slug = location.pathname.replace(/^\/(?:en\/)?/, '').replace(/index\.html$/, '');
  const online = /(^|\.)orgculture\.online$/.test(location.hostname);
  const id = online ? 'online' : slug || 'home';
  if (!releasePages.includes(id) || !['ru','en'].includes(lang)) return;
  if (!online && (lang === 'en') !== location.pathname.startsWith('/en/')) return;
  const initial = scan(document, online);
  if (!initial.fields.length) return;
  let copy;
  // Latest cards can be replaced after the release request. Only marked cards
  // cloned from the very same article retain their bindings.
  if (id === 'home') document.addEventListener('orgculture:latest', () => {
    const updated = scan(document, online).fields.filter(f => f.node.closest('[data-latest-texts]'));
    if (copy) apply(document, {fields: updated}, copy, online);
    else initial.fields.push(...updated);
  });
  fetch(releaseOrigin + '/api/edition?lang=' + lang + '&id=' + encodeURIComponent(id),
    { credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', redirect:'error' })
    .then(r => r.ok ? r.json() : null).then(data => {
      if (data?.copy?.length) {
        copy = data.copy;
        apply(document, initial, copy, online);
      }
    }).catch(() => {});
})();
