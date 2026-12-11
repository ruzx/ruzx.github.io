/* Service worker (written by build_site.py; do not edit site/sw.js by hand).
   Pages, styles, scripts, cards and posters are pre-cached per version; videos go to a separate
   cache when first played or via "Save all videos offline", and are served with byte ranges. */
const VERSION = '18cf235880';
const CORE_CACHE = 'aba-core-' + VERSION, MEDIA = 'aba-media';
const CORE = [
"./",
"aldol/",
"aldol/index.html",
"aldol/poster.jpg",
"aldol/worksheet.html",
"appel/",
"appel/index.html",
"appel/poster.jpg",
"appel/worksheet.html",
"assets/3Dmol-min.js",
"assets/app.css",
"assets/app.js",
"assets/data.js",
"assets/fonts/inter-400.woff2",
"assets/fonts/inter-500.woff2",
"assets/fonts/inter-600.woff2",
"assets/fonts/inter-700.woff2",
"assets/home.js",
"assets/icon.svg",
"assets/icons/apple-touch-icon.png",
"assets/icons/icon-192.png",
"assets/icons/icon-512.png",
"assets/icons/maskable-512.png",
"assets/reaction.js",
"assets/report.js",
"assets/review.js",
"assets/srs.js",
"cuaac/",
"cuaac/index.html",
"cuaac/poster.jpg",
"cuaac/worksheet.html",
"curly_arrows/",
"curly_arrows/index.html",
"curly_arrows/poster.jpg",
"curly_arrows/worksheet.html",
"e1/",
"e1/index.html",
"e1/poster.jpg",
"e1/worksheet.html",
"e2/",
"e2/index.html",
"e2/poster.jpg",
"e2/worksheet.html",
"finkelstein/",
"finkelstein/index.html",
"finkelstein/poster.jpg",
"finkelstein/worksheet.html",
"index.html",
"manifest.webmanifest",
"mitsunobu/",
"mitsunobu/index.html",
"mitsunobu/poster.jpg",
"mitsunobu/worksheet.html",
"reagent_nah/",
"reagent_nah/index.html",
"reagent_nah/poster.jpg",
"reagent_nah/worksheet.html",
"review.html",
"sn1/",
"sn1/index.html",
"sn1/poster.jpg",
"sn1/worksheet.html",
"sn2/",
"sn2/index.html",
"sn2/poster.jpg",
"sn2/worksheet.html",
"suzuki/",
"suzuki/index.html",
"suzuki/poster.jpg",
"suzuki/worksheet.html",
"williamson/",
"williamson/index.html",
"williamson/poster.jpg",
"williamson/worksheet.html"
];
const VIDEOS = ["curly_arrows/video.mp4", "sn2/video.mp4", "sn1/video.mp4", "e2/video.mp4", "e1/video.mp4", "appel/video.mp4", "finkelstein/video.mp4", "mitsunobu/video.mp4", "williamson/video.mp4", "aldol/video.mp4", "suzuki/video.mp4", "cuaac/video.mp4", "reagent_nah/video.mp4"];
const BASE = new URL('./', self.location).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE_CACHE).then(c => c.addAll(CORE.map(p => new Request(BASE + p, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('aba-core-') && k !== CORE_CACHE) await caches.delete(k);
    const m = await caches.open(MEDIA), keep = new Set(VIDEOS.map(v => BASE + v));
    for (const r of await m.keys()) if (!keep.has(r.url)) await m.delete(r);     // reaction removed from the site
    await self.clients.claim();
  })());
});

async function ranged(req, res) {
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer(), len = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let s = m[1] ? +m[1] : 0, e = m[2] ? +m[2] : len - 1;
  if (!m[1] && m[2]) { s = Math.max(0, len - +m[2]); e = len - 1; }
  e = Math.min(e, len - 1);
  return new Response(buf.slice(s, e + 1), {status: 206, headers: {
    'Content-Type': 'video/mp4', 'Content-Range': `bytes ${s}-${e}/${len}`, 'Content-Length': String(e - s + 1), 'Accept-Ranges': 'bytes'}});
}

const filling = new Set();
async function media(req) {
  const url = req.url.split('#')[0].split('?')[0];
  const c = await caches.open(MEDIA), hit = await c.match(url);
  if (hit) return ranged(req, hit);
  if (!filling.has(url)) {                     // keep a full copy for next time (in the background)
    filling.add(url);
    fetch(url).then(r => r.ok && r.status === 200 ? c.put(url, r) : null).catch(() => {}).finally(() => filling.delete(url));
  }
  return fetch(req);
}

async function core(req) {
  const c = await caches.open(CORE_CACHE);
  const hit = await c.match(req, {ignoreSearch: true});
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') c.put(req, res.clone());
    return res;
  } catch (err) {
    if (req.mode === 'navigate') return (await c.match(BASE + 'index.html')) || Response.error();
    throw err;
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  e.respondWith(/\.mp4($|\?)/.test(req.url) ? media(req) : core(req));
});
