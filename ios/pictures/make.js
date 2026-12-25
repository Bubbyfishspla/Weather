// Makes the pictures and colours behind the Home Screen widgets from the app's own backgrounds, so a widget looks like the app.
// A widget can't run the app's drawing code, so every look is drawn here in Chrome, once for each kind of weather and time of day it knows, and saved for the widget.
// Run it again whenever a background, or its colours in app.css or scenes.css, changes:
//   cd tests && npm ci --ignore-scripts && cd ../ios/pictures && python3 -m pip install pillow numpy
//   node make.js                    every theme
//   node make.js plains sea         only these
//   node make.js plains --only wheat-day   only the pictures whose name holds this; writes to out/ and leaves the widget as it is
// Each theme is a file in themes/. The parts of one:
//   sets    one entry for each version: { key: { v: the version in the app, set: other settings, by: what the picture depends on } }. by is made of p (dawn, day, night), w (the weather) and d (light or dark)
//   frame   for small and wide: { view: [width, height] of the pretend screen in points, at: [x, y, width] of the part of it to use }
//   css     styles for the page while its picture is taken, to hide what a widget should not show
//   init    a function that runs in the page once before anything is drawn (as text it can't see this file)
//   build   for drawn scenes, optional: a function (draw, k, s, L) in place of the scene's own build in scenes/ (as text too). Return draw(k, s, L), after changing the weather s or the screen L (L.hz is the horizon), or only some of its layers
//   layout  how the widget lays its words over it: scene (all words top left, the rest is picture), arc (words on the left, the sun's path on the right) or frog (words along the top and below the frog)
//   quality optional: how finely wide pictures are saved, 0 to 100 (56). Lower it for busy ones, so the app stays small to download
//   words   optional: where words stand, in place of WORDS in finish.py, for a picture with something close to them: { wide: [[left, top, right, bottom], ...] } as parts of the width and height. soft: how softly the veil ends there, as a part of the width (.055)
//   veil    optional: false for none. Otherwise finish.py lays a soft one behind the words, only as strong as it has to be
// small is a square. wide is 364 x 382: the medium widget shows its top 170 points, the large one all of it, so what matters belongs in the right half between 56 and 170 points down (in the small one: the bottom third), clear of the words. The two round buttons sit in the top right corner.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawnSync } = require('node:child_process');
const { serve, launch, open } = require('../../tests/server');
const OUT = path.join(__dirname, '../WeatherDXWidget/Pictures');
const P = ['dawn', 'day', 'night'], WX = { clear: 0, partly: 2, cloudy: 3, fog: 45, rain: 63, snow: 73, storm: 95 }, SHAPE = { small: [170, 170], wide: [364, 382] }, SCALE = 2;
const HIDE = 'header,nav,main,footer,dialog,.skip,#dgr,#off,#pinbar,#scnote,#cap{visibility:hidden!important} *,*::before,*::after{transition:none!important} #scn{opacity:1!important}';

// every picture of one set: [name, { p, w, d }]
const states = (key, by) => { let l = [[key, {}]]; for (const c of by) l = l.flatMap(([n, s]) => ({ p: P, w: Object.keys(WX), d: ['light', 'dark'] })[c].map(x => [n + '-' + x, { ...s, [c]: x }])); return l; };

async function draw(browser, url, t, key, s, only, tmp) {
  const all = states(key, s.by || '').filter(([n]) => !only || n.includes(only)), jobs = [];
  if (!all.length) return jobs;
  for (const [shape, size] of Object.entries(SHAPE)) {
    const { view: [vw, vh], at: [x, y, w] } = t.frame[shape], c = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: size[0] * SCALE / w, locale: 'en-US', timezoneId: 'America/Chicago', serviceWorkers: 'block' });
    if (t.build) await c.addInitScript(`{let v;const f=${t.build};Object.defineProperty(window,'SCN',{configurable:true,get:()=>v,set:o=>{const r=o.reg;o.reg=(n,d)=>r(n,{...d,build:(k,s,L)=>f(d.build.bind(d),k,s,L)});v=o}})}`);
    const a = await open({ newContext: async () => c }, url, { weather: { now: { weather_code: 0, temperature_2m: 70, dew_point_2m: 50, wind_speed_10m: 7, wind_gusts_10m: 9, wind_direction_10m: 270, cloud_cover: 45 }, alerts: [] },
      store: { set: { look: t.look, ['v' + t.look]: s.v, motion: 'calm', ...s.set } } });
    a.page.on('console', m => m.type() === 'warning' && a.errors.push(m.text()));
    await a.page.waitForFunction(() => typeof W !== 'undefined' && W && document.documentElement.dataset.sky);
    if (t.init) await a.page.evaluate(t.init);
    await a.page.addStyleTag({ content: HIDE + (t.css || '') });
    for (const [name, st] of all) {
      await a.page.emulateMedia({ colorScheme: st.d || 'light', reducedMotion: 'reduce' });
      const colours = await a.page.evaluate(async ([st, code, scene]) => {
        const p = st.p || 'day', c = W.current, H = 36e5, at = h => { const d = new Date(+new Date(c.time) + h * H); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
        c.is_day = p === 'night' ? 0 : 1; c.weather_code = code; // dawn: the sun is just up. day: a good four hours up. night: it set four hours ago
        const [r, s] = { dawn: [0, 12], day: [-5, 7], night: [-16, -4] }[p]; W.daily.sunrise[T] = at(r); W.daily.sunset[T] = at(s); W.daily.sunrise[T + 1] = at(r + 24);
        c.cloud_cover = { 0: 5, 2: 45 }[code] ?? 100;
        paintSky(); if (scene && document.documentElement.dataset.scn) await SCN.show(true); await document.fonts.ready; await new Promise(r => setTimeout(r, 120));
        const g = getComputedStyle(document.querySelector('main')), h = getComputedStyle(document.documentElement), out = {};
        for (const k of ['tx', 'mut', 'acc', 'sun', 'lo', 'card', 'base']) out[k] = (g.getPropertyValue('--' + k) || h.getPropertyValue('--' + k)).trim();
        if (out.base === '' || document.documentElement.dataset.look === 'sky' && document.documentElement.dataset.v === 'live') out.base = document.body.style.getPropertyValue('--sky2');
        return out;
      }, [st, WX[st.w || 'clear'], !!t.scene]);
      const png = path.join(tmp, name + '.' + shape + '.png');
      await a.page.screenshot({ path: png, clip: { x, y, width: w, height: w * size[1] / size[0] } });
      jobs.push({ name, shape, png, colours, size: size.map(q => q * SCALE), layout: t.layout || 'scene', veil: t.veil !== false, words: t.words, soft: t.soft, quality: t.quality || 56 });
    }
    if (a.errors.length) throw new Error(key + ' ' + shape + ': ' + a.errors.join(' | '));
    await a.close();
  }
  return jobs;
}

(async () => {
  const args = process.argv.slice(2), k = args.indexOf('--only'), only = k >= 0 ? args.splice(k, 2)[1] : '', every = fs.readdirSync(path.join(__dirname, 'themes')).map(f => f.slice(0, -3));
  const pick = args.length ? args : every, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'widget-')), site = await serve(), browser = await launch(), out = only ? path.join(__dirname, 'out') : OUT, sets = {}, todo = [];
  for (const n of pick) { const t = require('./themes/' + n); for (const [key, s] of Object.entries(t.sets)) { sets[key] = { by: s.by || '', layout: t.layout || 'scene' }; todo.push([t, key, s]); } }
  const jobs = []; let bad = null;
  await Promise.all(Array.from({ length: 2 }, async () => { for (let q; !bad && (q = todo.shift());) try { jobs.push(...await draw(browser, site.url, ...q, only, tmp)); } catch (e) { bad = e; } }));
  await browser.close(); site.close(); if (bad) { console.error(bad); process.exit(1); }
  fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify({ out, sets, jobs, whole: !args.length && !only }));
  const r = spawnSync('python3', [path.join(__dirname, 'finish.py'), path.join(tmp, 'jobs.json')], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true }); process.exit(r.status);
})();
