// ── Organized Culturality · Service Worker (RU + EN) ─────────────────────
// Стратегия: Проверяем обновления страниц и материалов. Локальные шрифты берём из кэша.
// Офлайн-фолбэк выбирается по префиксу /en/ в пути запроса.
//
// ⚠️ Этот файл пересобирается в gen_en.py (после gen.py) — не правьте версию
// в gen.py изолированно: список PRECACHE_URLS здесь включает оба языка.

const SITE_VERSION = '127-portfolio-1';
const CACHE_NAME = `orgculture-v${SITE_VERSION}-legal1230-reader3-layout1`;
const STATIC_CACHE = `orgculture-static-v${SITE_VERSION}-legal1230-reader3-layout1`;

const PRECACHE_URLS = [
  '/page-reader.js',
  '/legal.html', '/legal-en.html',
  '/assets/developer-credit.css',
  '/assets/developer-credit.js',
  '/',
  '/manifesto/',
  '/texts/',
  '/projects/',
  '/recommendations/',
  '/about/',
  '/privacy/',
  '/cookies/',
  '/bot-rules/',
  '/en/',
  '/en/manifesto/',
  '/en/texts/',
  '/en/projects/',
  '/en/recommendations/',
  '/en/about/',
  '/en/privacy/',
  '/en/cookies/',
  '/en/bot-rules/',
  '/offline.html',
  '/en/offline.html',
  '/app/',
  '/app/app.js?v=119-install',
  '/app/app.css?v=119',
  '/app/manifest.webmanifest',
  '/assets/icons/favicon-180.png',
  '/manifest.json',
  '/en/manifest.json',
  '/assets/icons/favicon.svg',
  '/assets/icons/favicon-192.png',
  '/assets/icons/favicon-512.png',
  '/assets/style.css?v=123',
  '/assets/fonts/manrope-cyrillic-500-normal.woff2',
  '/assets/fonts/manrope-latin-500-normal.woff2',
  '/assets/portfolio.css?v=1',
  '/assets/portfolio.js?v=1',
  '/images/portfolio/abdulova.webp',
  '/images/portfolio/koroche.webp',
  '/images/portfolio/bychkova.webp',
  '/assets/fonts.css?v=72',
  '/assets/fonts/unbounded-cyrillic-300-normal.woff2',
  '/assets/fonts/unbounded-cyrillic-500-normal.woff2',
  '/assets/fonts/manrope-cyrillic-300-normal.woff2',
  '/assets/fonts/manrope-cyrillic-400-normal.woff2',
  '/assets/fonts/unbounded-latin-300-normal.woff2',
  '/assets/fonts/unbounded-latin-500-normal.woff2',
  '/assets/fonts/manrope-latin-300-normal.woff2',
  '/assets/fonts/manrope-latin-400-normal.woff2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(PRECACHE_URLS.map(path =>
        // The two recordings are embedded in this HTML, including on upgrade.
        path === '/en/offline.html' ? new Request(path, {cache:'reload', credentials:'omit'}) : path
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => /^orgculture-(?:static-)?v/.test(key) && key !== CACHE_NAME && key !== STATIC_CACHE)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== location.origin ||
      /^\/(?:en\/)?(?:admin|account|pay)(?:\/|$)/.test(url.pathname) ||
      /^\/assets\/(?:admin|cms|work|touch|login-service|desk)\./.test(url.pathname) ||
      request.headers.has('authorization') || request.headers.has('range') ||
      request.cache === 'no-store') return;
  // Do not store query data from search, referrals or individual shared views.
  if (url.search && !/^\?v=[a-z0-9._-]+$/i.test(url.search)) return;
  const font = url.pathname.startsWith('/assets/fonts/');
  event.respondWith(serve(request, font));
});

async function serve(request, font) {
  const cache = await caches.open(font ? STATIC_CACHE : CACHE_NAME).catch(()=>null);
  const local = async () => {
    try {
      return (await cache?.match(request)) || (await (await caches.open(STATIC_CACHE)).match(request));
    } catch { return undefined; }
  };
  if (font) {
    const cached = await local();
    if (cached) return cached;
  }
  try {
    const response = await fetch(request,{cache:'no-cache'});
    if (response.status >= 500) return (await local()) || response;
    const policy = response.headers.get('cache-control') || '';
    if (response.status === 200 && !response.redirected && !/private|no-store/i.test(policy)) {
      if (cache) await cache.put(request, response.clone()).catch(()=>{});
    } else if (cache && (response.status === 404 || response.status === 410 || /private|no-store/i.test(policy))) {
      await cache.delete(request).catch(()=>{});
    }
    return response;
  } catch {
    const cached = await local();
    if (cached) return cached;
    if (request.headers.get('accept')?.includes('text/html')) {
      const isEn = new URL(request.url).pathname.startsWith('/en/');
      const path = isEn ? '/en/offline.html' : '/offline.html';
      const fallback = await caches.match(path).catch(()=>null);
      if (fallback) return fallback;
      return new Response(isEn ? 'No internet connection' : 'Нет подключения к интернету',
        {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
    return new Response('',{status:503});
  }
}
