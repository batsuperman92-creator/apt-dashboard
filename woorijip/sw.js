'use strict';

const root = self.registration.scope;
const prefix = 'woorijip-shell:' + encodeURIComponent(root) + ':';
const cacheName = prefix + 'v1';
const index = new URL('./index.html', root).href;
const assets = new Set([
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable.png',
  './apple-touch-icon.png'
].map(path => new URL(path, root).href));

// Never persist redirects, error pages, or API responses served in place of the shell.
function isShellFile(key, response) {
  if (response.status !== 200 || response.redirected) return false;
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (key === index) return type === 'text/html';
  if (key.endsWith('.png')) return type === 'image/png';
  return type === 'application/manifest+json' || type === 'application/json';
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await Promise.all([index, ...assets].map(async key => {
      const response = await fetch(key, { cache: 'reload', redirect: 'error' });
      if (!isShellFile(key, response)) throw new Error('Invalid app shell file: ' + key);
      await cache.put(key, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Only the two app entry URLs and the exact static asset URLs are eligible.
  const path = url.origin + url.pathname;
  const entry = request.mode === 'navigate' && (path === root || path === index);
  if (!entry && !assets.has(url.href)) return;
  const key = entry ? index : url.href;

  const online = fetch(request, { cache: 'no-cache' });
  event.waitUntil(online.then(async response => {
    if (url.search || !isShellFile(key, response)) return;
    const copy = response.clone();
    const cache = await caches.open(cacheName);
    await cache.put(key, copy);
  }).catch(() => {
    // A failed background cache update must not block the online response.
  }));
  event.respondWith(online.catch(async error => {
    const cache = await caches.open(cacheName);
    const fallback = await cache.match(key);
    if (!fallback) throw error;
    return fallback;
  }));
});
