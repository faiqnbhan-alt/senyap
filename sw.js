// Offline support: network first, falling back to the cache.
// Every path is relative, so this works under a GitHub Pages project URL.
const CACHE = 'senyap-v1';
const FILES = [
  './',
  'index.html',
  'icon.svg',
  'css/style.css',
  'js/main.js',
  'js/ui/app.js',
  'js/ui/audio.js',
  'js/ui/dom.js',
  'js/ui/fx.js',
  'js/ui/i18n.js',
  'js/ui/scene.js',
  'js/ui/store.js',
  'js/ui/screens/check.js',
  'js/ui/screens/dawn.js',
  'js/ui/screens/dialogs.js',
  'js/ui/screens/modes.js',
  'js/ui/screens/night.js',
  'js/ui/screens/title.js',
  'js/ui/screens/tools.js',
  'js/ui/screens/triage.js',
  'js/ui/screens/tune.js',
  'js/engine/campaign.js',
  'js/engine/classify.js',
  'js/engine/detect.js',
  'js/engine/events.js',
  'js/engine/evidence.js',
  'js/engine/explain.js',
  'js/engine/net.js',
  'js/engine/resolve.js',
  'js/engine/rng.js',
  'js/engine/rule.js',
  'js/engine/sim.js',
  'js/engine/snort.js',
  'js/engine/triage.js',
  'js/engine/world.js',
  'content/en.js',
  'content/ms.js',
  'fonts/fraunces-latin-600-normal.woff2',
  'fonts/fraunces-latin-400-italic.woff2',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  'fonts/jetbrains-mono-latin-400-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(FILES.map((f) => cache.add(f).catch(() => null)))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
  );
});
