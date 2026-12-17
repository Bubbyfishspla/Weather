// Weather DX service worker: keeps the app shell and its map libraries for offline starts.
// Weather data is never cached here. The page itself saves each place's forecast (see "Offline forecasts" in index.html) and labels it as saved when it shows it.
// Change V with every release: an installed app checks this file each time it comes back on screen,
// and a new V is what tells it to load the new version and drop the old copies.
const V = 'wx-v33';
const SHELL = ['./', 'index.html', 'lightning.js', 'layers.js', 'radar.js', 'manifest.webmanifest', 'apple-touch-icon.png?v=2', 'icon-192.png', 'icon-512.png',
  'contour.svg', 'contour-wide.svg', 'rose.svg', 'sea.svg', 'stars.svg',
  // the about, privacy, terms and data sources pages
  'about.html', 'privacy.html', 'terms.html', 'sources.html', 'legal.css',
  // the small app icon pictures, so Settings shows them with no signal
  ...['sky', 'golden', 'aurora', 'storm', 'chart', 'topo', 'sea', 'night'].map(k => 'icons/' + k + '-180.png')];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/suncalc/1.9.0/suncalc.min.js',
  'https://cdn.jsdelivr.net/npm/satellite.js@4.1.4/dist/satellite.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)
    // the libraries are a bonus: a CDN hiccup must not stop the install
    .then(() => Promise.allSettled(LIBS.map(u => c.add(new Request(u, { mode: 'cors', credentials: 'omit' })))))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pages: network first, past the browser's own cache too, so a new version shows up at once; the saved copy is only for when there is no signal.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(V).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || caches.match('index.html'))));
    return;
  }

  // The app's own script: network first like the page, so both always come from the same version; the saved copy is for no signal.
  if (url.origin === location.origin && url.pathname.endsWith('.js') && !url.pathname.endsWith('sw.js')) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }

  // Background photos (the Cloud frog look): saved copy first; the first time one loads it is kept, so the look still shows with no signal.
  // They are not in SHELL, so nobody downloads a photo for a look they never pick.
  if (url.origin === location.origin && /\.(webp|avif)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  // Versioned libraries and the app's own icons, fonts, contour drawing and manifest: saved copy first, network if missing.
  const own = url.origin === location.origin && /\.(png|webmanifest|svg)$/.test(url.pathname);
  if (own || LIBS.includes(url.href)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req)));
  }
  // Everything else (weather, radar, clouds, wind, air quality, hurricanes, lightning, map tiles, airspace) goes straight to the network.
});
