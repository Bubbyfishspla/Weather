// Weather DX service worker: keeps the app's own files for offline starts.
// Weather data is never cached here. The page itself saves each place's forecast (see "Offline forecasts" in app.js) and labels it as saved when it shows it.
// Change V with every release: an installed app checks this file each time it comes back on screen,
// and a new V is what tells it to load the new version and drop the old copies.
const V = 'wx-v38';
const SHELL = ['./', 'index.html', 'app.css', 'boot.js', 'app.js', 'activities.js', 'calendar.js', 'google.js', 'places.js', 'start.js', 'art.js', 'lightning.js', 'layers.js', 'tfr.js', 'radar.js',
  // Leaflet (maps), SunCalc (sun and moon) and satellite.js (orbits), kept with the app
  'lib/leaflet.css', 'lib/leaflet.js', 'lib/suncalc.js', 'lib/satellite.min.js', 'lib/images/layers.png', 'lib/images/layers-2x.png', 'lib/images/marker-icon.png', 'lib/images/marker-icon-2x.png', 'lib/images/marker-shadow.png',
  'manifest.webmanifest', 'apple-touch-icon.png?v=2', 'icon-192.png', 'icon-512.png',
  'contour.svg', 'contour-wide.svg', 'rose.svg', 'sea.svg', 'stars.svg',
  // the about, privacy, terms and data sources pages
  'about.html', 'privacy.html', 'terms.html', 'sources.html', 'legal.css',
  // the small app icon pictures, so Settings shows them with no signal
  ...['sky', 'golden', 'aurora', 'storm', 'chart', 'topo', 'sea', 'night'].map(k => 'icons/' + k + '-180.png')];

self.addEventListener('install', e => {
  // past the browser's own cache, so every saved file is from this version
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // only this app's own old copies: other sites on the same address keep theirs
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => /^wx-/.test(k) && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const here = (req, o) => caches.open(V).then(c => c.match(req, o));
// kept under the address without what follows the #, because Google's answer to linking a calendar arrives there
const keep = (req, res) => { if (res.ok && res.type === 'basic') { const copy = res.clone(), at = req.url.split('#')[0]; caches.open(V).then(c => c.put(at, copy)); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // weather, radar, clouds, wind, air quality, hurricanes, lightning, map tiles and airspace go straight to the network
  if (url.origin !== location.origin) return;

  // Pages: network first, past the browser's own cache too, so a new version shows up at once; the saved copy is only for when there is no signal.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url.split('#')[0], { cache: 'no-cache', credentials: 'same-origin' }).then(res => keep(req, res))
      .catch(() => here(req, { ignoreSearch: true }).then(r => r || here('index.html'))));
    return;
  }

  // The app's own scripts and styles: network first like the page, so they always come from the same version; the saved copy is for no signal.
  if (/\.(js|css)$/.test(url.pathname) && !url.pathname.endsWith('sw.js')) {
    // the libraries only change with a new V, so their saved copy is used first
    if (url.pathname.includes('/lib/')) { e.respondWith(here(req).then(r => r || fetch(req))); return; }
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => keep(req, res)).catch(() => here(req, { ignoreSearch: true })));
    return;
  }

  // Background photos (the Cloud frog look): saved copy first; the first time one loads it is kept, so the look still shows with no signal.
  // They are not in SHELL, so nobody downloads a photo for a look they never pick.
  if (/\.(webp|avif)$/.test(url.pathname)) {
    e.respondWith(here(req).then(r => r || fetch(req).then(res => keep(req, res))));
    return;
  }

  // The app's own icons, drawings and manifest: saved copy first, network if missing.
  if (/\.(png|webmanifest|svg)$/.test(url.pathname)) e.respondWith(here(req).then(r => r || fetch(req)));
});
