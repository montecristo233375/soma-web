/* SOMA · Notificaciones del panel. No guarda páginas en caché: solo muestra los avisos y los abre. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sin datos */ }
  e.waitUntil(self.registration.showNotification(d.titulo || "SOMA · Nueva solicitud", {
    body: d.texto || "Abre el panel para verla.",
    icon: "assets/app/icono-192.png",
    badge: "assets/app/insignia-96.png",
    data: { url: d.url || "admin.html#solicitudes" },
    vibrate: [120, 60, 120]
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "admin.html#solicitudes", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ventanas => {
    const panel = ventanas.find(v => new URL(v.url).pathname.endsWith("/admin.html"));
    if (panel) { panel.postMessage({ tipo: "abrir-solicitudes", seccion: new URL(url).hash.slice(1) }); return panel.focus(); }
    return self.clients.openWindow(url);
  }));
});
