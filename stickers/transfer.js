'use strict';
// ZIP profile written by Replika 1.0: flat, STORE, known sizes, no descriptors.
// Never unpack paths, inflate data or interpret a filename as a URL.
const transfer = (() => {
  const maxBytes = 11 * 1024 * 1024, maxItems = 100, maxSets = 50;
  const encoder = new TextEncoder();
  const utf8 = a => new TextDecoder('utf-8', { fatal: true }).decode(a);
  class Problem extends Error {}
  function check(condition, key = 'badZip') {
    if (!condition) throw new Problem(key);
  }
  function crc(a) {
    let n = -1;
    for (const byte of a) {
      n ^= byte;
      for (let k = 0; k < 8; k++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
    }
    return ~n >>> 0;
  }
  function readEntries(buffer) {
    const data = new Uint8Array(buffer), view = new DataView(buffer);
    const int = i => view.getUint32(i, true), short = i => view.getUint16(i, true);
    const end = buffer.byteLength - 22;
    check(end >= 0 && int(end) === 0x06054b50 && !int(end+4) && !short(end+20));
    const count = short(end+10), dir = int(end+16);
    check(count && count === short(end+8) && dir + int(end+12) === end);
    check(count <= maxItems+2, 'zipLimit');
    const entries = new Map();
    let pos = dir, local = 0;
    for (let i=0; i<count; i++) {
      check(pos+46 <= end && int(pos) === 0x02014b50);
      const len = short(pos+28), size = int(pos+24), flags = short(pos+8);
      check(len && len <= 32 && pos+46+len <= end);
      check(!short(pos+30) && !short(pos+32) && !short(pos+34));
      check(!(flags & ~2048) && !short(pos+10) && int(pos+20) === size, 'zipProfile');
      check(int(pos+42) === local && local+30+len+size <= dir);
      check(int(local) === 0x04034b50 && !short(local+28));
      // Version, flags, method, time, CRC, lengths and name must agree.
      for (let j=0; j<24; j++) check(data[local+4+j] === data[pos+6+j]);
      const nameBytes = data.subarray(pos+46,pos+46+len);
      check(nameBytes.every((v,k) => v < 128 && v === data[local+30+k]));
      const name = utf8(nameBytes);
      check(!entries.has(name) && /^(emoji\.txt|replika\.json|replika-[1-9]\d{0,2}\.(png|webp))$/.test(name));
      check(size <= (name.endsWith('.json') ? 65536 : name.endsWith('.txt') ? 16384 : 524288), 'zipLimit');
      local += 30+len;
      const body = data.subarray(local, local+size);
      check(crc(body) === int(pos+16));
      entries.set(name, body);
      local += size;
      pos += 46+len;
    }
    check(pos === end && local === dir && entries.has('emoji.txt'));
    return entries;
  }
  // Restrict codecs and dimensions before the browser allocates decoded pixels.
  function imageHeader(a, format) {
    const v = new DataView(a.buffer, a.byteOffset, a.length);
    const tag = p => String.fromCharCode(...a.subarray(p,p+4));
    const be = p => v.getUint32(p), le = p => v.getUint32(p,true);
    const dim = n => check(n === 512, 'badImage');
    if (format === 'png') {
      check(a.length>=45 && be(0)===0x89504e47 && be(4)===0x0d0a1a0a);
      check(be(8)===13 && tag(12)==='IHDR');
      dim(be(16)); dim(be(20));
      let idat=false;
      for (let p=8; p+12<=a.length;) {
        const n=be(p), key=tag(p+4);
        check(n<=a.length-p-12 && crc(a.subarray(p+4,p+8+n))===be(p+8+n));
        check(p===8 || ['PLTE','tRNS','IDAT','IEND','sRGB','gAMA','cHRM','pHYs','sBIT','cICP'].includes(key));
        if (key==='IDAT') idat=true;
        p+=12+n;
        if (key==='IEND') return check(idat && !n && p===a.length);
      }
      check(false);
    }
    check(a.length>=20 && tag(0)==='RIFF' && tag(8)==='WEBP' && le(4)+8===a.length);
    let frame=false, alpha=false, extended=false, profile=false, p=12;
    while (p+8<=a.length) {
      const key=tag(p), n=le(p+4), s=p+8;
      check(!frame && n>0 && s+n<=a.length);
      if (key==='VP8X') {
        check(p===12 && n===10 && !(a[s]&~48));
        dim(1+(le(s+4)&0xffffff)); dim(1+(le(s+6)>>>8)); extended=true; profile=!!(a[s]&32);
      } else if (key==='ICCP') {
        check(extended && profile && p===30 && n>=128 && n<=16384 && be(s)===n && tag(s+36)==='acsp');
        profile=false;
      } else if (key==='ALPH') {
        check(extended && !alpha); alpha=true;
      } else if (key==='VP8 ') {
        check(n>=10 && !(a[s]&1) && (le(s+2)>>>8)===0x2a019d);
        dim(v.getUint16(s+6,true)&16383); dim(v.getUint16(s+8,true)&16383); frame=true;
      } else if (key==='VP8L') {
        check(n>=5 && a[s]===47 && !alpha);
        dim(1+(le(s+1)&16383)); dim(1+((le(s+1)>>>14)&16383)); frame=true;
      } else check(false);
      p=s+n+(n&1);
    }
    check(frame && !profile && p===a.length);
  }
  async function picture(a, format) {
    imageHeader(a, format);
    let binary='';
    for (let p=0; p<a.length; p+=8192) binary+=String.fromCharCode(...a.subarray(p,p+8192));
    const data='data:image/'+format+';base64,'+btoa(binary);
    const image=new Image();
    image.src=data;
    try {
      await image.decode();
      check(image.naturalWidth===512 && image.naturalHeight===512, 'badImage');
    } finally { image.removeAttribute('src'); }
    return data;
  }
  const cleanTitle = s => typeof s==='string' && s.length<=50 && s && s.trim()===s &&
    !/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s);
  function emojiOK(s) {
    return typeof s==='string' && s.length<=32 &&
      /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[0-9#*]\ufe0f?\u20e3)(?:\ufe0f|\p{Emoji_Modifier})*(?:\u200d\p{Extended_Pictographic}[\ufe0f\p{Emoji_Modifier}]*)*$/u.test(s);
  }
  async function read(file, alive=()=>true) {
    check(file.size>0 && file.size<=maxBytes, 'zipLimit');
    const buffer=await file.arrayBuffer();
    check(buffer.byteLength===file.size);
    const files=readEntries(buffer);
    const legacy=!files.has('replika.json');
    const text=utf8(files.get('emoji.txt')).replace(/\r?\n$/,'');
    const lines=text ? text.split(/\r?\n/) : [];
    check(lines.length <= (legacy ? 20 : maxItems) && files.size===lines.length+(legacy?1:2));
    const index=new Map();
    for (const line of lines) {
      const [name,emoji,...extra]=line.split(' ');
      check(!extra.length && files.has(name) && name.startsWith('replika-') && !index.has(name) && emojiOK(emoji));
      index.set(name,emoji);
    }
    const names=[...index.keys()].sort((a,b)=>parseInt(a.slice(8))-parseInt(b.slice(8)));
    names.forEach((name,i)=>check(name==='replika-'+(i+1)+'.'+name.split('.')[1]));
    let sets;
    if (legacy) {
      check(names.length);
      sets=[{title:t('importName'),files:names}];
    } else {
      const meta=JSON.parse(utf8(files.get('replika.json')));
      check(meta?.format==='replika' && meta.version===1, 'zipVersion');
      sets=meta.sets;
    }
    check(Array.isArray(sets) && sets.length && sets.length<=maxSets);
    const used=new Set(), titles=new Set(), result=[];
    for (const set of sets) {
      check(cleanTitle(set?.title) && !titles.has(set.title) && Array.isArray(set.files) && set.files.length<=20);
      titles.add(set.title);
      const items=[];
      for (const name of set.files) {
        check(alive() && index.has(name) && !used.has(name));
        used.add(name);
        items.push({data:await picture(files.get(name),name.split('.')[1]),emoji:index.get(name)});
      }
      result.push({title:set.title,items});
    }
    check(used.size===names.length);
    return {legacy,sets:result};
  }
  function write(sets) {
    check(sets.length && sets.length<=maxSets,'zipLimit');
    const entries=[], lines=[], meta={format:'replika',version:1,sets:[]};
    let size=0;
    const titles=new Set();
    for (const {title,items} of sets) {
      check(cleanTitle(title) && !titles.has(title),'badTitle');
      titles.add(title);
      check(items.length<=20,'zipLimit');
      const files=[];
      for (const item of items) {
        const format=ext(item.data), name='replika-'+(entries.length+1)+'.'+format;
        const a=bytes(item.data);
        size+=a.length;
        check(a.length<=524288 && entries.length<maxItems && size<=maxBytes,'zipLimit');
        check(emojiOK(item.emoji));
        imageHeader(a,format);
        entries.push([name,a]); files.push(name); lines.push(name+' '+item.emoji);
      }
      meta.sets.push({title,files});
    }
    entries.push(['emoji.txt',encoder.encode(lines.join('\n'))],['replika.json',encoder.encode(JSON.stringify(meta))]);
    const blob=archive(entries);
    check(blob.size<=maxBytes,'zipLimit');
    return blob;
  }
  // Fetch only requested packs. Keep all reads, revalidation and add() calls
  // inside the same transaction, including when another tab is open.
  async function snapshot(mode, requested, finish) {
    const d=await db();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction(['sets','items'],mode);
      const sets=tx.objectStore('sets'), items=tx.objectStore('items');
      let value, error;
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>reject(error || tx.error);
      function next(req,cb) {
        req.onsuccess=()=>{
          try { cb(req.result); }
          catch (e) { error=e; try { tx.abort(); } catch { /* already aborted */ } }
        };
      }
      next(sets.getAll(), all=>{
        const found=requested(all), records=[];
        check(found.length<=maxSets,'zipLimit');
        let total=0;
        function step() {
          if (records.length===found.length) {
            value=finish(records,sets,items);
            return;
          }
          const set=found[records.length];
          if (!set) { records.push(null); return step(); }
          next(items.index('group').getAll(set.id,21), rows=>{
            total+=rows.reduce((n,x)=>n+x.data.length,0);
            check(total<=Math.ceil(maxBytes*4/3)+4096, 'zipLimit');
            records.push({...set,items:rows});
            step();
          });
        }
        step();
      });
    });
  }
  const same=(a,b)=>a.emoji===b.emoji && a.data===b.data;
  function plan(incoming, stored) {
    const fresh=[], known=stored?.items || [];
    for (const x of incoming.items) {
      if (!known.some(y=>same(x,y)) && !fresh.some(y=>same(x,y))) fresh.push(x);
    }
    return {title:incoming.title, id:stored?.id, fresh, skip:incoming.items.length-fresh.length,
      over:known.length+fresh.length>20, before:known.map(x=>x.id)};
  }
  function review(sets, previous) {
    const names=new Set();
    return snapshot(previous?'readwrite':'readonly', all=>sets.map(x=>{
      check(cleanTitle(x.title) && !names.has(x.title),'badTitle');
      names.add(x.title);
      const matches=all.filter(y=>y.title===x.title);
      check(matches.length<=1,'badTitle');
      return matches[0];
    }), (stored,groupsStore,itemsStore)=>{
      const plans=sets.map((x,i)=>plan(x,stored[i]));
      if (!previous) return plans;
      check(plans.length===previous.length,'changed');
      plans.forEach((p,i)=>{
        const old=previous[i];
        check(p.title===old.title && p.id===old.id && !p.over &&
          JSON.stringify(p.before)===JSON.stringify(old.before) &&
          p.fresh.length===old.fresh.length && p.fresh.every((x,j)=>same(x,old.fresh[j])), 'changed');
      });
      const stamp=timeId();
      plans.forEach((p,i)=>{
        if (!p.id) {
          p.id=stamp+'-'+String(i).padStart(3,'0');
          groupsStore.add({id:p.id,title:p.title});
        }
        // 1.0 reads the group index in primary-key order. Append monotonically.
        const last=p.before[p.before.length-1] || '';
        const prefix=String(Date.now())+'-'+stamp+'-'+i+'-';
        const start=last<prefix ? prefix : last+'~';
        p.fresh.forEach((x,j)=>itemsStore.add({...x,id:start+String(j).padStart(2,'0'),group:p.id}));
      });
      return plans;
    });
  }
  function problem(e, fallback) {
    return t(e instanceof Problem ? e.message : e?.name==='QuotaExceededError'?'noSpace':fallback);
  }
  function message(text) {
    const node=note(text);
    node.setAttribute('role','status');
    return node;
  }
  function control(label,cb,id,style='line') {
    const b=btn(t(label),cb,style);
    b.id=id;
    return b;
  }
  const back=()=>btn(t('packs'),library);
  // A 1.0 ZIP has no title. A repeated import should find the same pack
  // even if the user renamed it or changed the interface language.
  async function legacyName(set,alive) {
    const d=await db();
    const ordered=groups.slice().sort((a,b)=>Number(b.id===active)-Number(a.id===active));
    for (const g of ordered) {
      if (!alive()) return;
      const rows=await new Promise((ok,no)=>{
        const req=d.transaction('items').objectStore('items').index('group').getAll(g.id,20);
        req.onsuccess=()=>ok(req.result); req.onerror=()=>no(req.error);
      });
      if (set.items.every(x=>rows.some(y=>same(x,y)))) {
        set.title=g.title;
        return;
      }
    }
    const base=set.title;
    let n=1;
    while (groups.some(g=>g.title===set.title)) set.title=base+' '+(++n);
  }
  function openImport() {
    const input=el('input');
    input.type='file'; input.id='zipFile'; input.hidden=true;
    input.accept='.zip,application/zip,application/x-zip-compressed';
    const choose=control('pickZip',()=>input.click(),'pickZip','filled');
    const status=message('');
    const alive=()=>$('modal').open && input.isConnected;
    input.onchange=async()=>{
      const file=input.files[0]; input.value='';
      if (!file || !alive()) return;
      choose.disabled=true; status.textContent=t('reading');
      try {
        const bundle=await read(file,alive);
        if (bundle.legacy) await legacyName(bundle.sets[0],alive);
        if (alive()) preview(bundle);
      } catch (e) {
        if (alive()) { status.textContent=problem(e,'badZip'); choose.disabled=false; }
      }
    };
    show(t('restoreZip'),note(t('readHint')),choose,input,status,
      ...(telegram?[note(t('miniHint'))]:[]),back());
  }
  function preview({legacy,sets}) {
    const list=el('div','transfer-list'), status=message(''), fields=[], summaries=[];
    let revision=0, plans, saving=false;
    const commit=control('restoreNow',save,'restoreNow','filled');
    const alive=()=>$('modal').open && list.isConnected;
    const choices=el('datalist'); choices.id='packNames';
    for (const g of groups) { const opt=el('option'); opt.value=g.title; choices.append(opt); }
    for (const set of sets) {
      const row=el('div','transfer-row'), field=el('input'), summary=note(''), strip=el('div','transfer-strip');
      field.type='text'; field.maxLength=50; field.value=set.title;
      field.setAttribute('list',choices.id); aria(field,t('title'));
      field.oninput=updatePlan;
      fields.push(field); summaries.push(summary);
      for (const x of set.items) {
        const img=media(x.data); img.alt=x.emoji;
        const cell=el('span'); cell.append(img,x.emoji); strip.append(cell);
      }
      row.append(field,summary,strip); list.append(row);
    }
    async function updatePlan() {
      if (saving) return;
      const n=++revision;
      commit.disabled=true; plans=null; status.textContent='';
      summaries.forEach(p=>p.textContent='');
      sets.forEach((s,i)=>s.title=fields[i].value.trim());
      try {
        const result=await review(sets);
        if (n!==revision || !alive()) return;
        plans=result;
        let add=0, skipped=0, created=0;
        plans.forEach((p,i)=>{
          add+=p.fresh.length; skipped+=p.skip; if (!p.id) created++;
          summaries[i].textContent=(p.id?t('mergePack'):t('newpack'))+' · +'+p.fresh.length+
            (p.skip?' · '+t('skips')+' '+p.skip:'')+(p.over?' · '+t('overPack'):'');
        });
        const over=plans.some(p=>p.over);
        status.textContent=over?t('overPack'):add||created?
          t('newSets')+' '+created+' · '+t('toAdd')+' '+add+' · '+t('skips')+' '+skipped:t('allKnown');
        commit.disabled=over || !(add||created);
      } catch (e) { if (n===revision) status.textContent=problem(e,'dbError'); }
    }
    async function save() {
      if (!plans || commit.disabled || saving || !alive()) return;
      saving=true; commit.disabled=true; fields.forEach(x=>x.disabled=true);
      status.textContent=t('storing');
      let done;
      try { done=await review(sets,plans); }
      catch (e) {
        saving=false; fields.forEach(x=>x.disabled=false);
        status.textContent=problem(e,'dbError');
        commit.disabled=e instanceof Problem;
        return;
      }
      if (!alive()) return;
      active=(done.find(p=>p.fresh.length) || done[0]).id;
      const total=k=>done.reduce((n,p)=>n+k(p),0);
      show(t('restored'),message(t('addedCount')+' '+total(p=>p.fresh.length)+' · '+t('skips')+' '+total(p=>p.skip)),back());
      try { await refresh(); } catch { toast(t('storeFail')); }
    }
    show(t('checkZip'),note(t(legacy?'legacyHint':'mergeHint')),choices,list,status,commit,btn(t('cancel'),library));
    updatePlan();
  }
  function openBackup(one) {
    const list=el('div','transfer-list'), status=message(''), fields=[];
    const selected=one?groups.filter(x=>x.id===active):groups;
    const build=control('prepareZip',prepare,'prepareZip','filled');
    for (const g of selected) {
      const label=el('label','transfer-option'), box=el('input');
      box.type='checkbox'; box.checked=true; box.value=g.id; box.disabled=one;
      box.onchange=()=>{build.disabled=!fields.some(x=>x.checked);};
      fields.push(box); label.append(box,el('span','',g.title)); list.append(label);
    }
    async function prepare() {
      if (build.disabled) return;
      build.disabled=true; fields.forEach(x=>x.disabled=true); status.textContent=t('storing');
      const ids=fields.filter(x=>x.checked).map(x=>x.value);
      try {
        const data=await snapshot('readonly',all=>ids.map(id=>{
          const g=all.find(x=>x.id===id);
          check(g && g.title===selected.find(x=>x.id===id)?.title,'changed');
          return g;
        }), rows=>rows);
        const zip=write(data);
        if ($('modal').open && list.isConnected) offer(zip,data);
      } catch (e) {
        fields.forEach(x=>x.disabled=one); build.disabled=false;
        status.textContent=problem(e,'dbError');
      }
    }
    show(t('backupZip'),note(t('backupHint')),list,status,build,back());
  }
  function offer(zip,data) {
    const name='replika-'+Date.now()+'.zip';
    const save=control('zip',()=>{
      if (nativeShell()) {
        const reader=new FileReader();
        reader.onload=()=>{try{toNative('save',[{data:reader.result}]);}catch{toast(t('failed'));}};
        reader.onerror=()=>toast(t('failed')); reader.readAsDataURL(zip);
        return;
      }
      const a=el('a'); a.href=URL.createObjectURL(zip); a.download=name;
      $('inner').append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    },'saveZip','filled');
    const actions=[save];
    if (!nativeShell()) {
      const files=[new File([zip],name,{type:'application/zip'})];
      if (navigator.canShare?.({files})) actions.push(btn(t('share'),async()=>{
        try { await navigator.share({files}); } catch (e) { if (e.name!=='AbortError') toast(t('failed')); }
      }));
    }
    show(t('zipReady'),note(t('packs')+' · '+data.length+' / '+Math.ceil(zip.size/1024)+' KB'),
      note(t('privateZip')),...actions,...(telegram?[note(t('miniHint'))]:[]),back());
  }
  function menu() {
    const bar=el('div','transfer-menu');
    bar.append(control('restoreZip',openImport,'importZip'),control('backupZip',()=>openBackup(false),'backupZip'));
    return bar;
  }
  return {menu, single:()=>openBackup(true)};
})();
