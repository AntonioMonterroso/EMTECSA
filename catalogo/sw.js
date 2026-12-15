self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    await self.clients.claim();
    const l = await self.clients.matchAll({ type: "window" });
    await Promise.all(l.map(c => c.navigate(c.url.replace(/\/EMTECSA\//i, "/ENVOLT/")).catch(() => {})));
  })());
});
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { cuerpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "ENVOLT", { body: d.cuerpo || "", tag: d.etiqueta || "envolt", icon: "/ENVOLT/sistema/iconos/icono-192.png", data: { url: d.url || "/ENVOLT/catalogo/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const u = new URL((e.notification.data && e.notification.data.url) || "/ENVOLT/catalogo/", self.registration.scope).href.replace(/\/EMTECSA\//i, "/ENVOLT/");
  e.waitUntil(self.clients.openWindow(u));
});
