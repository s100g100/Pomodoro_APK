const CACHE_NAME = 'pomodoro-v1';
const BASE_PATH = self.location.pathname.replace('/sw.js', '');

const ASSETS_TO_CACHE = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/index.html`,
  `${BASE_PATH}/manifest.json`,
  `${BASE_PATH}/css/variables.css`,
  `${BASE_PATH}/css/reset.css`,
  `${BASE_PATH}/css/layout.css`,
  `${BASE_PATH}/css/timer.css`,
  `${BASE_PATH}/css/todo.css`,
  `${BASE_PATH}/css/stats.css`,
  `${BASE_PATH}/css/settings.css`,
  `${BASE_PATH}/css/components.css`,
  `${BASE_PATH}/js/app.js`,
  `${BASE_PATH}/js/timer.js`,
  `${BASE_PATH}/js/todo.js`,
  `${BASE_PATH}/js/stats.js`,
  `${BASE_PATH}/js/storage.js`,
  `${BASE_PATH}/js/settings.js`,
  `${BASE_PATH}/js/sound.js`,
  `${BASE_PATH}/js/notification.js`,
  `${BASE_PATH}/js/i18n.js`,
  `${BASE_PATH}/js/utils.js`,
];

// Install: Pre-cache all static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Activate: Clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: Cache-first for all requests
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then(cached => cached || fetch(event.request))
  );
});
