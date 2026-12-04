'use strict';

// Bump the cache version whenever an offline resource changes. Registration
// scope keeps other projects on the same GitHub Pages origin separate.
const scope = self.registration.scope;
const cachePrefix = 'truetrack-shell:' + scope + ':';
const cacheName = cachePrefix + '0.1.3';
const builder = 'skills/playlist-curator/references/';
const files = [
  'index.html', 'chatgpt.html', 'support.html', 'privacy.html', 'terms.html',
  'manifest.webmanifest', 'app-install.js', 'assets/launch.css', 'assets/guide.css',
  'assets/icon.png', 'assets/icon-192.png',
  builder + 'index.html', builder + 'builder.css', builder + 'core.js', builder + 'starter-catalog.js', builder + 'musicbrainz.js', builder + 'builder.js'
];

const staticFiles = new Map(files.map(path => {
  const url = new URL(path, scope).href;
  return [url, url];
}));
// Directory URLs share the already-cached index file.
staticFiles.set(scope, new URL('index.html', scope).href);
staticFiles.set(new URL(builder, scope).href, new URL(builder + 'index.html', scope).href);

self.addEventListener('install', event => {
  const requests = files.map(path => new Request(new URL(path, scope), {
    cache: 'reload',
    credentials: 'omit',
    redirect: 'error'
  }));
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(requests);
    // An open playlist stays in memory. Its next navigation receives the updated builder.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Range')) return;
  // Exact URL lookup excludes query strings and every non-app destination.
  const cachedURL = staticFiles.get(request.url);
  if (!cachedURL) return;
  event.respondWith((async () => {
    const response = await caches.match(cachedURL, { cacheName });
    return response || fetch(request);
  })());
});
