/* Libreta de Terreno sin señal: guarda la página y lo que usa para abrirla sin conexión. */
const V = "libreta-0639257e5e06";
const CORE = ["./", "index.html", "manifest.webmanifest", "jszip.min.js", "curvas/vogt.json", "campos/index.json", "icon-180.png", "icon-512.png"];
const EXT = ["https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&display=swap", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE).then(() => Promise.all(EXT.map(u =>
    fetch(u, { mode: "cors" }).then(r => r.ok ? c.put(u, r) : null).catch(() => null))))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("libreta-") && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const conTiempo = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("lento")), ms); p.then(r => { clearTimeout(t); res(r); }, e => { clearTimeout(t); rej(e); }); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const pagina = req.mode === "navigate" || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  if (pagina) {
    // con señal, la versión nueva; sin señal o con señal mala (3 s), la guardada
    e.respondWith(conTiempo(fetch(req), 3000).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put("index.html", cp)); }
      return r;
    }).catch(() => caches.match("index.html", { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: url.origin === location.origin }).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); }
    return r;
  })));
});
