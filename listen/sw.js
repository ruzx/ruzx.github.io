// Works offline, and always prefers the newest files of the games when there is internet, so new recordings arrive by themselves.
// Recordings are looked up in the games' own saved audio first (one address = one shared storage) and new ones are saved there too.
const OWN = 'listen-all-v1';
const AUDIO = { svenska: 'svenska-audio-v1', espanol: 'espanol-audio-v1', arrowlab: 'arrowlab-audio' };
const FILES = ['./', 'app.js', 'games.js', 'style.css', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(OWN); await c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' }))); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  e.respondWith((async () => {
    const game = url.pathname.split('/').find((x) => AUDIO[x]);
    if (game && url.pathname.includes('/audio/')) {
      const c = await caches.open(AUDIO[game]); const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r.status === 200) c.put(req, r.clone()).catch(() => {}); return r;
    }
    const c = await caches.open(OWN); const nav = req.mode === 'navigate';
    const saved = async () => (await c.match(req, { ignoreSearch: nav })) || caches.match(req, { ignoreSearch: nav });      // ours, or the game's own copy
    const net = fetch(nav ? req.url : req, { cache: 'no-cache' }).then((r) => { if (r.status === 200) { const k = r.clone(); e.waitUntil(c.put(nav ? url.pathname : req, k).catch(() => {})); } return r; });
    net.catch(() => {});
    const slow = new Promise((ok) => setTimeout(ok, 5000));                                                                  // weak signal: do not wait for ever
    const first = await Promise.race([net.catch(() => null), slow]);
    if (first && first.ok) return first;
    return (await saved()) || net.catch(() => new Response('Offline', { status: 503 }));
  })());
});
