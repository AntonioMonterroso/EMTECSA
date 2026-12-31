const CACHE = "envolt-catalogo-v20";
const BASE = ["./", "index.html", "catalogo.css", "catalogo.js", "almacen.js", "ligado.js", "../sistema/js/config.js", "../envolt-geo.js", "../envolt-errores.js", "datos.js", "comprobante.js", "escena.js", "modelos.js", "ar.js", "vendor/jsm/exporters/USDZExporter.js", "vendor/jsm/libs/fflate.module.js", "vendor/jsm/utils/TextureUtils.js", "vendor/three.module.min.js", "vendor/RoomEnvironment.js", "iconos/icono-192.png", "../envolt-tokens.css", "../envolt-base.css", "../envolt-ui.js", "../logo/envolt-logo-blanco.svg", "../logo/envolt-icono.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith("envolt-catalogo-") || n.startsWith("emtecsa-")) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || caches.match("index.html"))));
});

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { titulo: "EMVOLT", cuerpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "EMVOLT", { body: d.cuerpo || "", icon: "iconos/icono-192.png", badge: "iconos/icono-192.png", tag: d.etiqueta || "envolt", data: { url: d.url || "../sistema/#/tienda" } }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "../sistema/#/tienda", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(lista => {
    const ya = lista.find(c => c.url.startsWith(url));
    if (ya) return ya.focus();
    return self.clients.openWindow(url);
  }));
});
