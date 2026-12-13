// Install the launcher as a unit, including its first visit (when this worker
// doesn't yet control the page). Game assets are cached as they are played.
const CACHE = 'mini-games-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png',
  './icons/icon-512.png', './icons/icon.svg', './assets/fraunces.woff2',
  './assets/paper.webp', './assets/valley.webp'];

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);
  const page = await (await cache.match('./')).text();
  const version = page.match(/src\/main\.js(\?v=[0-9a-f]+)/)?.[1] || '';
  const modules = ['src/main.js','src/art.js','src/games.js','shared/storage.js'];
  const manifest = await (await cache.match('./manifest.webmanifest')).json();
  const covers = manifest.shortcuts.map(s => './assets/' + s.url.split('/')[1] + '.webp');
  await cache.addAll([...modules.map(file => file + version), ...covers]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname.endsWith('/version.json')) return;
  if (url.origin !== location.origin) return;
  const cache = caches.open(CACHE);
  // Versioned modules are immutable. For the illustrations and fonts show
  // the saved copy immediately, then refresh it for the next visit.
  const hashed = url.pathname.endsWith('.js') && url.searchParams.has('v');
  const artwork = url.pathname.includes('/assets/') || url.pathname.includes('/icons/');
  const saved = (hashed || artwork) ? cache.then(store => store.match(request)).catch(() => null) : Promise.resolve(null);
  const network = hashed ? saved.then(hit => hit ? null : fetch(request)) : fetch(request);
  // Keep the response alive until the write finishes. Do not erase a cached
  // module before its replacement is safely stored, or evict another game's
  // copy of a versioned shared module.
  event.waitUntil(network.then(async result => {
    if (!result || result.status !== 200) return;
    const copy = result.clone();
    const store = await cache;
    await store.put(request, copy);
    if (url.search && url.pathname.endsWith('.js') && !url.pathname.includes('/shared/')) {
      const keys = await store.keys(request, { ignoreSearch: true });
      await Promise.all(keys.filter(k => k.url !== request.url).map(k => store.delete(k)));
    }
  }).catch(() => {}));
  const response = artwork || hashed ? saved.then(hit => hit || network) : network;
  event.respondWith(response.catch(async () => {
    const store = await cache;
    const hit = await store.match(request) || await store.match(request, {ignoreSearch:true});
    if (hit) return hit;
    // Don't serve the launcher under a game's URL: its relative paths break.
    if (request.mode === 'navigate' && request.url !== self.registration.scope) return Response.redirect(self.registration.scope);
    return Response.error();
  }));
});
