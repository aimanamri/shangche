/**
 * Offline worker. The build puts the list of files in here.
 *
 * Each file has a name with its content hash, so an update downloads only the changed files.
 * The audio packs are not in this list: the app downloads them (see src/data/audio.ts).
 * @type {Record<string, string>}
 */
const FILES = self.__FILES__;
const CACHE = 'shangche-app';
const key = (path) => new URL(`${path}?h=${FILES[path]}`, self.registration.scope).href;

/** Downloads one file and checks that it is the correct version. */
async function get(path) {
  const reply = await fetch(new URL(path, self.registration.scope), { cache: 'no-cache' });
  if (!reply.ok) throw new Error(`${path}: ${reply.status}`);
  const body = await reply.arrayBuffer();
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  // Right after a new release, a server can still send an old file. Then the browser tries again later.
  if (hash !== FILES[path]) throw new Error(`${path}: old file`);
  return new Response(body, { headers: { 'Content-Type': reply.headers.get('Content-Type') ?? 'application/octet-stream' } });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE), open = Object.keys(FILES);
    // Six downloads at the same time, so a slow phone connection does not stop.
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let path = open.shift(); path; path = open.shift()) if (!(await cache.match(key(path)))) await cache.put(key(path), await get(path));
    }));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key));
    for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
    await self.clients.claim();
  })());
});

// The page asks for this after you tap "Update now".
self.addEventListener('message', (event) => { if (event.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url), scope = self.registration.scope;
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return;
  const path = url.href.slice(scope.length).split(/[?#]/)[0] || 'index.html';
  if (!(path in FILES)) return;
  event.respondWith((async () => (await (await caches.open(CACHE)).match(key(path))) ?? fetch(request))());
});
