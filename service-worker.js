const SHELL = 'mesleki-shell-v1-20261218';
const AUDIO = 'mesleki-audio-v1';
const APP_FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(Promise.all([caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mesleki-shell-') && k !== SHELL).map(k => caches.delete(k)))), self.clients.claim()]));
});
self.addEventListener('fetch', event => {
 const request = event.request;
 if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
 const url = new URL(request.url);
 if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
   // Avoid caching 800 audio files up front. Cache only played files.
   if (request.headers.has('range')) return;
   event.respondWith(caches.open(AUDIO).then(async cache => {
     const hit = await cache.match(request); if (hit) return hit;
     const response = await fetch(request);
     if (response.ok && response.type !== 'opaque') await cache.put(request, response.clone());
     return response;
   }));
   return;
 }
 if (request.mode === 'navigate') {
   event.respondWith(fetch(request).then(response => {
     if (response.ok) {const copy = response.clone(); event.waitUntil(caches.open(SHELL).then(cache => cache.put('./index.html',copy)));}
     return response;
   }).catch(() => caches.match('./index.html')));
   return;
 }
 event.respondWith(caches.match(request).then(hit => hit || fetch(request)));
});
