// La lista y la versión las rellena la compilación (vite.web.config.mts).
const CACHE = `novelist-${"3fc91027bf1a0b1c"}`;
const FILES = ["./","./apple-touch-icon.png","./assets/BackupsDialog-ByC4fHME.js","./assets/BookContent-jsLTy6Ox.js","./assets/BookReader-C6XfNfyW.js","./assets/CompileDialog-Do6AGJXl.js","./assets/Corkboard-Bspi5fg7.js","./assets/ImportDialog-CVBBeL7r.js","./assets/Outliner-C0nYGRla.js","./assets/ProgressDialog-DlU0pHel.js","./assets/ProjectWorkspace-CqBKf9dn.js","./assets/Timeline-BwK_tSu8.js","./assets/api-wYIa8vth.js","./assets/cloudStore-BwRleL0M.js","./assets/index-BuMam_jR.js","./assets/index-DLP5N_vY.css","./assets/notifications-CWp7OVEP.js","./assets/planningModel-CfO5q_2q.js","./assets/projectStore-CFwrTsBK.js","./assets/rolldown-runtime-XKyaHtl9.js","./assets/sqlite3-1OfyVWLO.wasm","./assets/sqlite3-opfs-async-proxy-DZfWh9lZ.js","./assets/timelineEventsStore-BwbuNPHe.js","./assets/types-aKwcGEmV.js","./assets/worker-DQXhFpG9.js","./favicon-32.png","./icon-512.png","./index.html","./manifest.webmanifest"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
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
      return (await cache.match(event.request)) ?? fetch(event.request);
    })(),
  );
});
