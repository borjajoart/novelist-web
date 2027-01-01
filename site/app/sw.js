// La lista y la versión las rellena la compilación (vite.web.config.mts).
const CACHE = `novelist-${"9efc6e303afc09e9"}`;
const FILES = ["./","./apple-touch-icon.png","./assets/BackupsDialog-CHzOjisy.js","./assets/BookContent-CxBffx7F.js","./assets/BookReader-DznAUjvy.js","./assets/CompileDialog-RCUQIJnG.js","./assets/Corkboard-D1yRbHKF.js","./assets/ImportDialog-D63_V8Xw.js","./assets/Outliner-aU6nBV3o.js","./assets/ProgressDialog-qteDf4Gy.js","./assets/ProjectWorkspace-DaAevG3f.js","./assets/Timeline-4xpSE1RQ.js","./assets/api-CXq6teuc.js","./assets/cloudStore-j6wbNeWN.js","./assets/index-BzlKfXYZ.js","./assets/index-C5mabLib.css","./assets/notifications-BxlHMirH.js","./assets/planningModel-C_Um2y39.js","./assets/projectStore-CeG63AnI.js","./assets/rolldown-runtime-XKyaHtl9.js","./assets/sqlite3-1OfyVWLO.wasm","./assets/sqlite3-opfs-async-proxy-DZfWh9lZ.js","./assets/timelineEventsStore-P5I0ZjNb.js","./assets/types-aKwcGEmV.js","./assets/worker-Celv7ep6.js","./favicon-32.png","./icon-512.png","./index.html","./manifest.webmanifest"];

// Sin `skipWaiting`: activarse borra lo guardado de la versión anterior, y una pantalla abierta todavía lo necesita.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('novelist-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Solo los archivos de la aplicación; lo de Google va siempre por la red.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (event.request.mode === 'navigate') {
        // Primero la red, para recibir versiones nuevas; sin conexión, la guardada.
        try {
          const fresh = await fetch(event.request);
          if (fresh.ok) return fresh;
        } catch {
          // Sin conexión.
        }
        return (await cache.match('./')) ?? Response.error();
      }
      // La pantalla puede ser de una versión ya guardada que aún espera para activarse.
      return (await cache.match(event.request)) ?? (await caches.match(event.request)) ?? fetch(event.request);
    })(),
  );
});
