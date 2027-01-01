// La lista y la versión las rellena la compilación (vite.web.config.mts).
const CACHE = `novelist-${"dda023ecedc1eb63"}`;
const FILES = ["./","./apple-touch-icon.png","./assets/BackupsDialog-mFlGlXF1.js","./assets/BookContent-jsLTy6Ox.js","./assets/BookReader-BxqmZrg3.js","./assets/CompileDialog-BWA3AwjT.js","./assets/Corkboard-BW8So_Bj.js","./assets/ImportDialog-Cf9mKv9a.js","./assets/Outliner--YCAY7jC.js","./assets/ProgressDialog-SCKx69Pw.js","./assets/ProjectWorkspace-Cf7Uhnbj.js","./assets/Timeline-Cx6SunK9.js","./assets/api-wYIa8vth.js","./assets/cloudStore-C6ZhFXOQ.js","./assets/index-BaK5ToUj.js","./assets/index-Ciap6j3W.css","./assets/notifications-CWp7OVEP.js","./assets/planningModel-Dh47yIox.js","./assets/projectStore-B1Voz11D.js","./assets/rolldown-runtime-XKyaHtl9.js","./assets/sqlite3-1OfyVWLO.wasm","./assets/sqlite3-opfs-async-proxy-DZfWh9lZ.js","./assets/timelineEventsStore-BwbuNPHe.js","./assets/types-aKwcGEmV.js","./assets/worker-0_ZiWveD.js","./favicon-32.png","./icon-512.png","./index.html","./manifest.webmanifest"];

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
