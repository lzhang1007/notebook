const STATIC_CACHE = 'lzzz-static-v2';
const PAGES_CACHE = 'lzzz-pages-v2';
const MAX_CACHED_PAGES = 40;

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

const OFFLINE_HTML = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>当前处于离线状态 | Lzzz的后花园</title>
    <style>
      body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#07080d;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
      .card{max-width:420px;border:1px solid rgba(148,163,184,.2);border-radius:20px;padding:32px;background:rgba(15,18,28,.85)}
      h1{margin:0 0 10px;font-size:22px}
      p{margin:0 0 20px;color:#94a3b8;font-size:14px;line-height:1.6}
      a{display:inline-block;padding:10px 18px;border-radius:10px;background:#22d3ee;color:#020617;text-decoration:none;font-weight:600;font-size:14px}
    </style>
  </head>
  <body>
    <div class="card">
      <h1>当前网络连接已断开</h1>
      <p>这个页面还没有缓存在本地。恢复网络后刷新即可访问；此前阅读过的文章已自动保存，支持离线重读。</p>
      <a href="/">返回已缓存首页</a>
    </div>
  </body>
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(['/', '/favicon.svg', '/manifest.webmanifest']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== PAGES_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Content-hashed Astro bundles: Cache-First
  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Mutable static assets (OG images, icons, favicon, manifest): Stale-While-Revalidate
  if (
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/og/') ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // HTML navigations: Network-First, exact cached page fallback, then OFFLINE_HTML
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(PAGES_CACHE)
              .then((cache) => cache.put(request, copy))
              .then(() => trimCache(PAGES_CACHE, MAX_CACHED_PAGES));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) =>
              cached ||
              new Response(OFFLINE_HTML, {
                status: 503,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              })
          )
        )
    );
  }
});
