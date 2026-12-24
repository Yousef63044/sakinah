/**
 * Sakinah service worker.
 *  - the shell, fonts, icons and the bundled data are precached on install
 *  - navigations fall back to the cached shell when offline
 *  - prayer times are cached per request so the day still works with no signal
 *  - Qur'an surahs are cached the first time they are opened
 */
const VERSION = 'sakinah-v1';
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;

const SHELL_ASSETS = [
  './',
  'index.html',
  'css/app.css',
  'css/fonts.css',
  'js/main.js',
  'js/util.js',
  'js/store.js',
  'js/api.js',
  'js/data.js',
  'js/icons.js',
  'js/install.js',
  'js/shared/aladhan.js',
  'js/shared/prayer.js',
  'js/shared/qibla.js',
  'js/views/today.js',
  'js/views/quran.js',
  'js/views/adhkar.js',
  'js/views/tasbih.js',
  'js/views/qibla.js',
  'js/views/salawat.js',
  'js/views/settings.js',
  'data/quran/index.json',
  'data/adhkar.json',
  'data/salawat.json',
  'data/tasbih.json',
  'manifest.webmanifest',
  'fonts/cairo-arabic.woff2',
  'fonts/cairo-latin.woff2',
  'fonts/amiri-quran-arabic.woff2',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(SHELL_ASSETS.map((url) =>
      cache.add(new Request(url, { cache: 'reload' })).catch(() => { /* one bad file must not block install */ })));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

const isApi = (url) => url.pathname.includes('/api/');
const isSurah = (url) => /\/data\/quran\/surah-\d+\.json$/.test(url.pathname);

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  return cached || (await network) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // the AlAdhan fallback goes straight to the network

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(SHELL);
        return (await cache.match('index.html')) || Response.error();
      }
    })());
    return;
  }

  if (isApi(url)) {
    event.respondWith(networkFirst(request, RUNTIME));
    return;
  }

  if (isSurah(url)) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME));
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const runtime = await caches.open(RUNTIME);
        runtime.put(request, response.clone());
      }
      return response;
    } catch {
      return Response.error();
    }
  })());
});
