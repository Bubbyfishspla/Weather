// Weather DX service worker: keeps the app's own files for offline starts.
// Weather data is never cached here. The page itself saves each place's forecast (see "Offline forecasts" in app.js) and labels it as saved when it shows it.
// Change V with every release: an installed app checks this file each time it comes back on screen,
// and a new V is what tells it to load the new version and drop the old copies.
const V = 'wx-v60';
const SHELL = ['./', 'index.html', 'app.css', 'scenes.css', 'boot.js', 'app.js', 'activities.js', 'calendar.js', 'google.js', 'places.js', 'start.js', 'art.js', 'lightning.js', 'layers.js', 'tfr.js', 'radar.js', 'fronts.js', 'grid.js', 'danger.js', 'heat.js', 'field.js', 'drives.js', 'backup.js', 'airport.js', 'windows.js', 'record.js', 'spots.js', 'where.js',
  // Leaflet (maps), SunCalc (sun and moon) and satellite.js (orbits), kept with the app
  'lib/leaflet.css', 'lib/leaflet.js', 'lib/suncalc.js', 'lib/satellite.min.js', 'lib/images/layers.png', 'lib/images/layers-2x.png', 'lib/images/marker-icon.png', 'lib/images/marker-icon-2x.png', 'lib/images/marker-shadow.png',
  // the drawn scenes; their pictures are kept the first time one is shown, like the photos below
  ...['kit', 'plains', 'launch', 'chair', 'above', 'iso', 'carto', 'chart-sectional', 'chart-ifr', 'chart-tac', 'chart-nightops', 'sea-harbor', 'sea-admiralty', 'sea-deep', 'sea-arctic'].map(k => 'scenes/' + k + '.js'),
  // the pictures of the loops on Radar
  ...['radar', 'nws', 'hrrr', 'sat', 'temp', 'rain', 'none'].map(k => 'loops/' + k + '.svg'),
  'manifest.webmanifest', 'apple-touch-icon.png?v=2', 'icon-192.png', 'icon-512.png',
  'contour-tall.svg', 'contour-wide.svg', 'stars.svg',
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

// A safety net for a release that forgot to change V: a few seconds after the app opens, start.js asks for this. The app's own pages, scripts and styles are compared with the site's,
// and any that differ are saved for the next start. Nothing is saved unless every one of them loaded, so two versions are never mixed.
let looked = 0;
async function refresh() {
  if (Date.now() - looked < 6e5) return;
  looked = Date.now();
  const c = await caches.open(V), files = SHELL.filter(u => (u === './' || /\.(html|js|css)$/.test(u)) && !u.startsWith('lib/'));
  const got = await Promise.all(files.map(async u => {
    const res = await fetch(u, { cache: 'no-cache', credentials: 'same-origin', ...(AbortSignal.timeout ? { signal: AbortSignal.timeout(15000) } : {}) });
    if (!res.ok || res.type !== 'basic') throw new Error(u);
    const old = await c.match(u);
    return { u, res, same: !!old && (await old.text()) === (await res.clone().text()) };
  }));
  await Promise.all(got.filter(x => !x.same).map(x => c.put(x.u, x.res)));
}

self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(refresh().catch(() => {})); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // weather, radar, clouds, wind, air quality, hurricanes, lightning, map tiles and airspace go straight to the network
  if (url.origin !== location.origin) return;

  // Pages, scripts and styles: the saved copy first, so the app opens at once on a weak signal as well as with none.
  // The saved files were all loaded together when this version was installed, so they always belong to each other.
  // A new version arrives with a new V: the browser reads this file again each time the app opens or comes back on screen, and start.js reloads the page once the new one has taken over.
  if (req.mode === 'navigate') {
    e.respondWith(here(req, { ignoreSearch: true }).then(r => r || fetch(req.url.split('#')[0], { cache: 'no-cache', credentials: 'same-origin' }).then(res => keep(req, res))
      .catch(() => here('index.html'))));
    return;
  }
  if (/\.(js|css)$/.test(url.pathname) && !url.pathname.endsWith('sw.js')) {
    e.respondWith(here(req, { ignoreSearch: true }).then(r => r || fetch(req, { cache: 'no-cache' }).then(res => keep(req, res))));
    return;
  }

  // Background photos (the Cloud frog look) and the drawn scenes' pictures: saved copy first; the first time one loads it is kept, so the look still shows with no signal.
  // They are not in SHELL, so nobody downloads a photo for a look they never pick.
  if (/\.(webp|avif)$/.test(url.pathname)) {
    e.respondWith(here(req).then(r => r || fetch(req).then(res => keep(req, res))));
    return;
  }

  // The app's own icons, drawings and manifest: saved copy first, network if missing.
  if (/\.(png|webmanifest|svg)$/.test(url.pathname)) e.respondWith(here(req).then(r => r || fetch(req)));
});
