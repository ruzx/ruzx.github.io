// Paperflask offline copy. Change VERSION when you change index.html, app.js, core.js or style.css.
const VERSION = "2026-12-23c";
const PREFIX = "paperflask-";
const CACHE = PREFIX + VERSION;
const SHELL = ["./", "app.js", "core.js", "style.css", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "/assets/report.js"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // Crossref goes straight to the network
  const page = e.request.mode === "navigate";
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(page ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
