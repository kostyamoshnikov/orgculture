const key='replika-assets-v5',base=self.registration.scope,paths=['/page-reader.js','/legal.html','/legal-en.html','./','index.html','app.css','app.webmanifest','app.js','words.js','render.js','transfer.js','packs.js','actors.webp','brand.svg','icon-192.png','icon-180.png','icon-512.png'];
for(let family of ['unbounded','manrope'])for(let subset of ['cyrillic','latin'])for(let weight of family==='manrope'?[300,400,500]:[300,500])paths.push('fonts/'+family+'-'+subset+'-'+weight+'-normal.woff2');
paths.push('fonts.css');
const assets=new Set(paths.map(p=>new URL(p,base).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll([...assets])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('replika-assets-')&&k!==key)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search='';u.hash='';
 if(e.request.method!=='GET'||!assets.has(u.href))return;
 e.respondWith((async()=>{let c=await caches.open(key);return (await c.match(u.href))||fetch(e.request)})())
});
