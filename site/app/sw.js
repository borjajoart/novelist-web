// La lista y la versión las rellena la compilación (vite.web.config.mts).
const CACHE = `novelist-${"d35383d3b2167edd"}`;
const FILES = ["./","./apple-touch-icon.png","./assets/BackupsDialog-DNZeLdVJ.js","./assets/BookContent-CxBffx7F.js","./assets/BookReader-gnw8v8dt.js","./assets/CompileDialog-B5inapuw.js","./assets/Corkboard-BhnuX8Um.js","./assets/ImportDialog-CFRTg1XX.js","./assets/Outliner-BZBdk286.js","./assets/ProgressDialog-BUs8CjEs.js","./assets/ProjectWorkspace-CqywIgRP.js","./assets/Timeline-CSSzzmcn.js","./assets/api-CXq6teuc.js","./assets/cloudStore-B4VtEvrU.js","./assets/index-C5mabLib.css","./assets/index-dT5DzpRY.js","./assets/notifications-BxlHMirH.js","./assets/planningModel-hlSjBckR.js","./assets/projectStore-C_NNaDXg.js","./assets/rolldown-runtime-XKyaHtl9.js","./assets/sqlite3-1OfyVWLO.wasm","./assets/sqlite3-opfs-async-proxy-DZfWh9lZ.js","./assets/timelineEventsStore-P5I0ZjNb.js","./assets/types-aKwcGEmV.js","./assets/worker-BbW2mBqb.js","./favicon-32.png","./icon-512.png","./index.html","./licencias.txt","./manifest.webmanifest"];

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
