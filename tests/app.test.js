// Opens the app in Chrome at phone size with made-up weather, and checks what a person would see.
const { test, before, after, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { serve, launch, open } = require('./server');
let site, browser;
before(async () => { [site, browser] = await Promise.all([serve(), launch()]); });
after(async () => { await browser?.close(); site?.close(); });
const app = o => open(browser, site.url, o);
const TABS = ['today', 'acts', 'drone', 'radar'];
const shown = { today: '#today .hero .t', acts: '#acts button', drone: '#dw .status', radar: '#rxsum *' };

// what a person could not see without scrolling sideways (clientWidth is the phone's own width; innerWidth grows with a page that is too wide); rows that are meant to scroll, maps and hidden words don't count
const pastEdge = () => [...document.querySelectorAll('header *, nav *, main .page.on *')].filter(e => {
  const r = e.getBoundingClientRect();
  if (!r.width || !r.height || r.right <= document.documentElement.clientWidth + 1 || e.closest('svg, .leaflet-container, .sr, details:not([open])')) return false;
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return false;
  return true;
}).map(e => (e.id || e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right));

describe('every tab', { concurrency: 2 }, () => {
  for (const width of [320, 390]) for (const tab of TABS) test(`${tab} opens at ${width} px with no errors and nothing past the edge`, async () => {
    const a = await app({ tab, width });
    await a.page.waitForSelector(shown[tab], { state: 'attached' });
    await a.page.waitForTimeout(400);
    assert.deepEqual(await a.page.evaluate(pastEdge), [], 'these reach past the edge of the screen');
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

describe('the drone rating', { concurrency: 3 }, () => {
  const cases = [
    ['a calm, clear day', {}, 'Good to fly', /within limits/i],
    ['gusts over the caution limit', { wind_gusts_10m: 25 }, /caution/i, /Elevated winds/],
    ['strong wind', { wind_speed_10m: 25 }, 'Not recommended', /Winds above the limits/],
    ['strong wind at 400 ft only', { wind_speed_120m: 40 }, 'Not recommended', /Winds above the limits/],
    ['2.5 miles of visibility', { visibility: 13200 }, 'Not recommended', /3 mile Part 107 minimum/],
    ['rain', { precipitation: 0.1 }, /caution/i, /Precipitation/],
    ['a low overcast', { cloud_cover_low: 90, temperature_2m: 52, dew_point_2m: 50 }, /caution/i, /Low cloud ceiling/],
  ];
  for (const [name, now, word, why] of cases) test(name, async () => {
    const a = await app({ tab: 'drone', weather: { now } });
    const s = await a.page.textContent('#dw .status');
    typeof word === 'string' ? assert.ok(s.includes(word), s) : assert.match(s, word);
    assert.match(s, why);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

describe('when things go wrong', { concurrency: 2 }, () => {
  test('the forecast service is down: it says so and offers another try', async () => {
    const a = await app({ weather: { down: h => h === 'api.open-meteo.com' } });
    const m = await a.page.textContent('#today [role=alert]');
    assert.match(m, /did not load/); assert.match(m, /Reload forecast/);
    await a.close();
  });

  test('every other service is down: the forecast still shows', async () => {
    const a = await app({ weather: { down: h => h !== 'api.open-meteo.com' } });
    await a.page.waitForSelector(shown.today, { state: 'attached' });
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('text from outside never becomes part of the page', async () => {
    const evil = '<img src=x class=evil onerror="window.evil=1">';
    const a = await app({ store: { loc: { lat: 40, lon: -98, name: evil + ', Texas' } }, weather: { alerts: [{ event: evil, headline: evil, description: evil, instruction: evil, expires: new Date(Date.now() + 36e5).toISOString() }] } });
    await a.page.waitForFunction(() => document.querySelector('#today').textContent.includes('<img src=x')); // it is there as plain text
    assert.deepEqual(await a.page.evaluate(() => [document.querySelectorAll('.evil').length, window.evil]), [0, undefined]);
    await a.close();
  });

  test('no signal: the app opens and shows the saved forecast', async () => {
    const weather = {}, a = await app({ offlineCopy: true, weather });
    await a.page.waitForSelector(shown.today, { state: 'attached' });
    await a.page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; }); // the app itself only does this on https
    weather.down = () => true; // the made-up answers would still arrive with the connection off
    await a.context.setOffline(true);
    await a.page.reload();
    await a.page.waitForSelector(shown.today, { state: 'attached' });
    await a.page.waitForFunction(() => /Saved forecast.*You are offline/s.test(document.querySelector('#off').textContent), null, { timeout: 8000 });
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// the drawn scenes follow the weather and the sun
const SCENES = ['plains', 'launch', 'chair', 'above', 'iso'];
const CHARTS = ['sectional', 'ifr', 'tac', 'nightops'].map(v => ['chart', v]).concat(['harbor', 'admiralty', 'deep', 'arctic'].map(v => ['sea', v]));
const drawn = p => p.waitForFunction(() => document.documentElement.dataset.drawn && document.querySelectorAll('#scn > *').length > 1);
describe('the drawn scenes', { concurrency: 3 }, () => {
  const kinds = [[0, 'clear'], [2, 'partly'], [3, 'cloudy'], [45, 'fog'], [63, 'rain'], [73, 'snow'], [95, 'storm']];
  for (const look of SCENES) test(look + ' draws every kind of weather, by day and by night, with no errors', async () => {
    for (const [code, kind] of kinds) {
      const a = await app({ weather: { now: { weather_code: code, is_day: 1 } }, store: { set: { look, ['v' + look]: code % 2 ? 'night' : 'day', motion: 'calm' } } });
      const failed = []; a.page.on('console', m => { if (/^scene/.test(m.text())) failed.push(m.text()); });
      await drawn(a.page);
      assert.equal(await a.page.evaluate(() => document.documentElement.dataset.wx), kind);
      assert.deepEqual([a.errors, failed], [[], []]);
      await a.close();
    }
  });

  // a chart takes its hour from the sun alone, so for night and sunrise the made-up forecast gets another clock
  for (const [look, v] of CHARTS) test(look + ', ' + v + ' draws every kind of weather with no errors', async () => {
    for (const [code, kind] of kinds) {
      const a = await app({ weather: { now: { weather_code: code, is_day: 1 } }, store: { set: { look, ['v' + look]: v, motion: 'calm' } } });
      const failed = []; a.page.on('console', m => { if (/^scene/.test(m.text())) failed.push(m.text()); });
      await drawn(a.page);
      assert.deepEqual(await a.page.evaluate(() => [document.documentElement.dataset.wx, document.documentElement.dataset.v, document.documentElement.dataset.p]), [kind, v, 'day']);
      const hour = code % 2 ? 'night' : 'dawn';
      await a.page.evaluate(h => { W.current.is_day = h === 'night' ? 0 : 1; W.current.time = h === 'night' ? W.daily.time[T] + 'T23:30' : W.daily.sunrise[T]; flyPhase(); scene(); }, hour);
      await a.page.waitForFunction(h => document.documentElement.dataset.p === h && document.documentElement.dataset.drawn.includes(h) && document.querySelectorAll('#scn > *').length > 1, hour);
      assert.deepEqual([a.errors, failed], [[], []]);
      await a.close();
    }
  });

  test('only the chosen chart is loaded, another version replaces it, and Sectional and Harbor follow light and dark', async () => {
    for (const [look, first, next] of [['chart', 'sectional', 'tac'], ['sea', 'harbor', 'deep']]) {
      const a = await app({ store: { set: { look, ['v' + look]: first, motion: 'calm' } } });
      const loaded = () => a.page.evaluate(() => performance.getEntriesByType('resource').map(r => r.name.match(/scenes\/([\w-]+)\.js/)?.[1]).filter(Boolean).sort());
      const was = () => a.page.evaluate(() => document.documentElement.dataset.drawn), changed = w => a.page.waitForFunction(w => document.documentElement.dataset.drawn && document.documentElement.dataset.drawn !== w && document.querySelectorAll('#scn > *').length > 1, w);
      await drawn(a.page);
      assert.deepEqual(await loaded(), ['carto', look + '-' + first, 'kit'].sort());
      let w = await was();
      await a.page.emulateMedia({ colorScheme: 'dark' });
      await changed(w);
      w = await was();
      await a.page.evaluate(([k, v]) => { SET[k] = v; applySet(1); }, ['v' + look, next]);
      await changed(w);
      assert.deepEqual(await loaded(), ['carto', look + '-' + first, look + '-' + next, 'kit'].sort());
      assert.deepEqual(a.errors, []);
      await a.close();
    }
  });

  test('each kind of field is a different picture', async () => {
    const a = await app({ store: { set: { look: 'plains', vplains: 'day', motion: 'calm' } } }), seen = new Set();
    await drawn(a.page);
    for (const field of ['wheat', 'grass', 'corn', 'sunflower']) {
      const was = await a.page.evaluate(() => document.documentElement.dataset.drawn);
      await a.page.evaluate(f => { SET.field = f; applySet(1); }, field);
      if (field !== 'wheat') await a.page.waitForFunction(w => document.documentElement.dataset.drawn !== w, was);
      seen.add((await a.page.screenshot({ clip: { x: 0, y: 540, width: 390, height: 200 } })).toString('base64'));
    }
    assert.equal(seen.size, 4);
    await a.close();
  });

  test('lightning close by turns the scene into a storm, and another look puts the scene away', async () => {
    const a = await app({ store: { set: { look: 'plains', motion: 'calm' } } });
    await drawn(a.page);
    await a.page.evaluate(() => { const t = Date.now(), best = { mi: 4, bearing: 200, t }; LT = { st: 'ok', place: loc.name, now: { best, n10: 1, n30: 1 }, all: { best, n10: 1, n30: 1, last10: t }, newest: t }; ltgDraw(); });
    await a.page.waitForFunction(() => document.documentElement.dataset.wx === 'storm' && /"storm"/.test(document.documentElement.dataset.drawn));
    await a.page.evaluate(() => { SET.look = 'topo'; applySet(1); });
    assert.deepEqual(await a.page.evaluate(() => [document.querySelectorAll('#scn > *, #cap .scc').length, document.documentElement.dataset.scn, document.documentElement.dataset.tone]), [0, undefined, undefined]);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('nothing moves with Reduced motion, also when it is chosen while a scene is on', async () => {
    for (const [look, v] of [...SCENES.map(l => [l]), ...CHARTS]) {
      const a = await app({ store: { set: { look, ...(v && { ['v' + look]: v }), motion: 'full' } } });
      await drawn(a.page);
      await a.page.waitForFunction(() => document.getElementById('scn').getAnimations({ subtree: true }).some(x => x.playState === 'running'));
      await a.page.evaluate(() => { SET.motion = 'calm'; applySet(1); });
      await a.page.waitForFunction(() => !document.getElementById('scn').getAnimations({ subtree: true }).some(x => x.playState === 'running'));
      await a.close();
    }
  });
});

// how far apart two pictures are where they differ most, from 0 to 255: pixel by pixel, or as the average of squares of n pixels
const farthest = async ([one, two, n]) => {
  const [a, b] = await Promise.all([one, two].map(async s => {
    const i = await createImageBitmap(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))], { type: 'image/png' })), x = new OffscreenCanvas(i.width, i.height).getContext('2d');
    x.drawImage(i, 0, 0);
    return x.getImageData(0, 0, i.width, i.height);
  }));
  let most = 0;
  for (let y = 0; y + n <= a.height; y += n) for (let x = 0; x + n <= a.width; x += n) for (let c = 0; c < 3; c++) {
    let d = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = ((y + j) * a.width + x + i) * 4 + c; d += a.data[p] - b.data[p]; }
    most = Math.max(most, Math.abs(d) / n / n);
  }
  return most;
};
// the installed iPhone app draws under the clock: the background has to reach the top of the screen with no edge, also when the page is scrolled
describe('the top of the screen in the iPhone app', { concurrency: 2 }, () => {
  for (const [look, v] of [['topo', 'forest'], ['sky', 'golden'], ['frogd', 'day'], ['plains', 'day'], ['launch', 'dawn'], ['chair', 'day'], ['above', 'day'], ['iso', 'day'], ...CHARTS]) test(look + ', ' + v, async () => {
    const a = await app({ iphone: true, store: { set: { look, ['v' + look]: v, motion: 'calm' } } });
    await a.page.waitForSelector(shown.today, { state: 'attached' });
    const cap = () => a.page.evaluate(() => { const c = document.getElementById('cap'); return [getComputedStyle(c).visibility, c.offsetHeight]; });
    assert.deepEqual(await cap(), ['hidden', 54]);
    await a.page.evaluate(() => scrollTo(0, 300));
    await a.page.waitForFunction(() => getComputedStyle(document.getElementById('cap')).visibility === 'visible');
    if (look === 'frogd') await a.page.waitForSelector('#cap svg', { state: 'attached' });
    if (SCENES.includes(look) || CHARTS.some(c => c[0] === look)) await a.page.waitForSelector('#cap .scc > *', { state: 'attached' });
    // with the words hidden, the top looks the same with and without it
    await a.page.evaluate(() => { for (const e of document.querySelectorAll('header, nav, main, footer')) e.style.opacity = 0; });
    await a.page.waitForTimeout(500); // the charts fade a little while words slide over them
    const top = async () => (await a.page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 80 } })).toString('base64'), on = await top();
    await a.page.evaluate(() => { document.getElementById('cap').style.display = 'none'; });
    // a layer of its own rounds gradients and the edge pixels of a drawing a little differently (up to 11 of 255 on a single pixel); a missing line or cloud is well past that
    // the charts are full of small letters, whose edges are rounded differently on every pixel, so they are compared in squares of 5 pixels
    const chart = CHARTS.some(c => c[0] === look);
    assert.ok(await a.page.evaluate(farthest, [on, await top(), chart ? 5 : 1]) <= (chart ? 5 : 16), 'the background behind the clock differs from the page behind it');
    await a.close();
  });
});

test('units follow Settings', async () => {
  const a = await app({ tab: 'drone', store: { set: { temp: 'C', wind: 'kmh' } } });
  assert.match(await a.page.textContent('#dw'), /8 km\/h/); // 5 mph
  await a.page.click('nav button[data-t=today]');
  assert.match(await a.page.textContent(shown.today), /21°/); // 70 °F
  await a.close();
});

describe('accessibility rules (WCAG A and AA)', { concurrency: 3 }, () => {
  const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  for (const set of [{ look: 'sky' }, { look: 'topo' }, ...CHARTS.map(([look, v]) => ({ look, ['v' + look]: v })), { look: 'fly', vfly: 'day' }, { look: 'plains', vplains: 'day' }, { look: 'launch', vlaunch: 'dawn' }, { look: 'chair', vchair: 'night' }, { look: 'above', vabove: 'day' }, { look: 'iso', viso: 'day' }]) test(Object.values(set).join(', '), async () => {
    const a = await app({ store: { set } });
    await a.page.waitForSelector(shown.today, { state: 'attached' });
    for (const tab of TABS) {
      await a.page.evaluate(t => { location.hash = t; }, tab);
      await a.page.waitForTimeout(700);
      await a.page.evaluate(AXE);
      const bad = await a.page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }).then(r => r.violations.flatMap(v => v.nodes.map(n => v.id + ': ' + n.target.join(' ')))));
      assert.deepEqual(bad, [], tab);
    }
    await a.close();
  });
});
