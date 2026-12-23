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
    ['a low overcast', { cloud_cover_low: 90, temperature_2m: 52, dew_point_2m: 50 }, 'Not recommended', /leaves no height to fly/],
  ];
  for (const [name, now, word, why] of cases) test(name, async () => {
    const a = await app({ tab: 'drone', weather: { now } });
    await a.page.waitForFunction(() => /^(?!Checking)./.test(document.querySelector('#dw .status')?.textContent || ''));
    const s = await a.page.textContent('#dw .status');
    typeof word === 'string' ? assert.ok(s.includes(word), s) : assert.match(s, word);
    assert.match(s, why);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// what comes first when something is dangerous, on every tab
const soon = (event, from = -10, to = 60, more = {}) => ({ event, headline: event + ' for the test place', description: 'Made up.', onset: new Date(Date.now() + from * 6e4).toISOString(), ends: new Date(Date.now() + to * 6e4).toISOString(), expires: new Date(Date.now() + to * 6e4).toISOString(), ...more });
const rows = p => p.$$eval('#dgr .dg', a => a.map(e => e.querySelector('b').textContent));
// strikes `mi` miles from the test place, as the satellite reader would give them; `stopped` is how many minutes ago its data ended
const strike = (p, mi, stopped = 0) => p.evaluate(async ([mi, stopped]) => {
  const t = Date.now() - stopped * 6e4;
  GLM.newest = () => t; GLM.update = async () => ({ newest: t });
  GLM.covers = () => true; GLM.near = (lat, lon, min, ref = Date.now()) => { const on = ref - t <= min * 6e4, n = r => on && mi <= r ? 1 : 0; return { best: on ? { mi, bearing: 200, t } : null, n10: n(10), n30: n(30), last10: n(10) ? t : 0, last30: n(30) ? t : 0 }; };
  while (ltBusy) await new Promise(r => setTimeout(r, 50)); // the app's own first look, which finds nothing to read here
  await lightning();
}, [mi, stopped]);
const sports = { act: { sp: [{ id: 'football', d: [0, 1, 2, 3, 4, 5, 6], t: 'any' }], al: [] } };
describe('danger first', { concurrency: 3 }, () => {
  test('warnings stand on top of every tab, the worst first, and nothing scrolls past them', async () => {
    const a = await app({ width: 320, weather: { alerts: [soon('Heat Advisory'), soon('Tornado Watch'), soon('Severe Thunderstorm Warning'), soon('Tornado Warning')] } });
    await a.page.waitForSelector('#dgr .dg');
    await strike(a.page, 900);
    assert.deepEqual(await rows(a.page), ['Tornado Warning', 'Severe Thunderstorm Warning', 'Tornado Watch', 'Heat Advisory']);
    for (const tab of TABS) {
      await a.page.evaluate(t => { location.hash = t; }, tab);
      await a.page.waitForSelector('#' + tab + '.on', { state: 'attached' });
      const [y, box, seen] = await a.page.evaluate(() => { const r = document.querySelector('#dgr .dg').getBoundingClientRect(); return [scrollY, r.top > 0 && r.bottom < innerHeight, document.elementFromPoint(r.left + 60, r.top + 15).closest('.dg') === document.querySelector('#dgr .dg')]; });
      assert.deepEqual([y, box, seen], [0, true, true], tab);
    }
    await a.page.reload();
    await a.page.waitForSelector(shown.today, { state: 'attached' });
    assert.equal(await a.page.evaluate(() => scrollY), 0);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('without a forecast the warnings, lightning, Radar and the place search are still there', async () => {
    const a = await app({ weather: { down: h => h === 'api.open-meteo.com', alerts: [soon('Severe Thunderstorm Warning')] } });
    await a.page.waitForSelector('#today [role=alert]');
    await a.page.waitForSelector('#dgr .dg');
    await strike(a.page, 4);
    assert.deepEqual(await rows(a.page), ['Lightning 4 mi away', 'Severe Thunderstorm Warning']);
    assert.ok(!/offline/i.test(await a.page.textContent('#off')));
    await a.page.click('nav [data-t=radar]');
    await a.page.waitForFunction(() => /did not load/.test(document.querySelector('#rxsum').textContent));
    assert.deepEqual(await rows(a.page), ['Lightning 4 mi away', 'Severe Thunderstorm Warning']);
    await a.page.click('#rxsum [data-loc]');
    assert.ok(await a.page.locator('dialog[open] input').first().isVisible());
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('lightning close by: go inside on Activities, and no flying', async () => {
    const a = await app({ tab: 'acts', store: sports });
    await a.page.waitForSelector(shown.acts, { state: 'attached' });
    await strike(a.page, 6);
    await a.page.waitForFunction(() => /^Stay inside until/.test(document.querySelector('#acts .av').textContent));
    const cards = await a.page.textContent('#acts');
    assert.match(cards, /Walk the dog\s*Not now/); assert.doesNotMatch(cards, /Sunscreen|Umbrella/);
    assert.match(await a.page.textContent('#dw .status'), /Not recommended.*Lightning 6 mi away/s);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('lightning data that stops with strikes close by keeps counting', async () => {
    const a = await app({ tab: 'drone' });
    await a.page.waitForSelector(shown.drone);
    await strike(a.page, 6, 20);
    assert.match((await rows(a.page))[0], /^Lightning data stopped at/);
    assert.match(await a.page.textContent('#dw .status'), /Not recommended.*Lightning data stopped/s);
    await a.close();
  });

  test('a warning for later counts for the hours it covers, and an advisory for heat takes yard work off the list', async () => {
    const a = await app({ tab: 'acts', store: sports, weather: { alerts: [soon('Severe Thunderstorm Warning', -10, 45), soon('Heat Advisory', -10, 900)] } });
    await a.page.waitForFunction(() => /^Stay inside until/.test(document.querySelector('#acts .av')?.textContent || ''));
    assert.match(await a.page.textContent('#acts'), /Yard work\s*Skip it/);
    await a.close();
  });

  test('warnings and lightning that could not be checked are said to be, and the drone is not green', async () => {
    const a = await app({ tab: 'drone', weather: { down: h => h === 'api.weather.gov' } });
    await a.page.waitForFunction(() => /could not be checked/.test(document.querySelector('#dgr').textContent));
    await a.page.waitForFunction(() => /Use caution.*warnings.*could not be checked/s.test(document.querySelector('#dw .status').textContent));
    await a.close();
  });

  test('strikes seen in the first look still count when the data then stops, and when the place gets another name', async () => {
    const a = await app();
    await strike(a.page, 4, 3);
    await a.page.evaluate(() => { loc.name = 'Another name, Texas'; DGR.put(); });
    assert.match((await rows(a.page))[0], /^Lightning 4 mi away/);
    await a.page.evaluate(async () => { const now = Date.now; Date.now = () => now() + 4 * 6e4; GLM.update = async () => { throw new Error('down'); }; await lightning(); DGR.tick(1); });
    assert.match((await rows(a.page))[0], /^Lightning data stopped at/);
    await a.close();
  });

  test('an evacuation is never "stay inside" or "avoid driving", and grounds a drone', async () => {
    const a = await app({ tab: 'acts', store: sports, weather: { alerts: [soon('Evacuation - Immediate'), soon('Severe Thunderstorm Warning')] } });
    await a.page.waitForFunction(() => /^Evacuation: do what local officials say/.test(document.querySelector('#acts .av')?.textContent || ''));
    assert.doesNotMatch(await a.page.textContent('#acts'), /Avoid driving|Stay inside/);
    assert.match(await a.page.textContent('#dw .status'), /Not recommended/);
    await a.close();
  });

  test('a plan that goes past midnight counts the warnings after midnight', async () => {
    const day = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10), mid = Date.parse(day + 'T00:00Z') + 30 * 36e5; // the next midnight in the test place
    const a = await app({ tab: 'acts', store: { plans: [{ id: 'p', t: 'Bonfire', d: day, a: '23:58', b: '02:00', k: '' }] }, weather: { alerts: [{ ...soon('Severe Thunderstorm Warning'), onset: new Date(mid + 5 * 6e4).toISOString(), ends: new Date(mid + 36e5).toISOString() }] } });
    await a.page.waitForFunction(() => /Bonfire.*2:00 am.*Severe Thunderstorm Warning/s.test(document.querySelector('#acts').textContent));
    await a.close();
  });

  test('a place the weather service does not know is not told that no storms are close', async () => {
    const a = await app({ tab: 'drone', weather: { abroad: true } });
    await a.page.waitForFunction(() => /cover the US only/.test(document.querySelector('#dw .status')?.textContent || ''));
    assert.match(await a.page.textContent('#ncov'), /not available for this place/);
    await a.close();
  });

  test('a warning kept on the phone shows with no signal, until its own end', async () => {
    const al = { '40.000,-98.000': { t: Date.now() - 36e5, list: [soon('Tornado Warning', -80, -5), soon('Flood Warning', -80, 300)] } };
    const a = await app({ store: { al }, weather: { down: () => true } });
    await a.page.waitForSelector('#dgr .dg');
    const r = await rows(a.page);
    assert.ok(r.includes('Flood Warning') && !r.includes('Tornado Warning'), r.join());
    assert.match(await a.page.textContent('#dgr'), /could not be checked/);
    await a.close();
  });
});

describe('the drone card says what stops a flight', { concurrency: 3 }, () => {
  const cases = [
    ['cloud measured at 500 ft', { obs: { layers: [['BKN', 500]] } }, /^Not recommended.*leaves no height to fly/s],
    ['cloud measured at 700 ft', { obs: { layers: [['OVC', 700]] } }, /^Use caution.*200 ft/s],
    ['an airport reading from two hours ago with low cloud, and a forecast that still has it', { obs: { layers: [['OVC', 400]], age: 120 }, now: { cloud_cover_low: 60 } }, /^Not recommended/],
    ['a sky that is hidden, with no height given', { obs: { layers: [['VV', null]], vis: 0.25 } }, /^Not recommended/],
    ['cloud with no height given', { obs: { layers: [['OVC', null]] } }, /^Use caution.*not how high/s],
    ['fog and no cloud report', { obs: { layers: [], vis: 1 } }, /^Not recommended.*3 mile/s],
    ['low cloud in a reading from 100 minutes ago that the forecast knows nothing of', { obs: { layers: [['OVC', 200]], age: 100 } }, /^Use caution.*last reported cloud at 200 ft/s],
    ['controlled airspace', { air: { cls: 'D', ceiling: 200 } }, /^FAA approval needed.*Class D airspace.*200 ft/s],
    ['a 0 ft square', { air: { cls: 'C', ceiling: 0 } }, /^Not recommended.*0 ft.*separate request/s],
  ];
  for (const [name, weather, says] of cases) test(name, async () => {
    const a = await app({ tab: 'drone', weather });
    await a.page.waitForFunction(() => /^(?!Checking)./.test(document.querySelector('#dw .status')?.textContent || '') && AIRS.st !== 'wait');
    if (weather.obs) await a.page.waitForFunction(() => OBS);
    assert.match(await a.page.textContent('#dw .status'), says);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// the main sentence, read off a made-up day: hours is [hour of the day, code, chance, inches of water, inches of snow, gusts], counted from today's midnight
describe('the words on Today', { concurrency: 2 }, () => {
  const say = (p, now, hours, temp) => p.evaluate(([now, hours, temp]) => {
    const h = W.hourly, i0 = h.time.indexOf(W.current.time.slice(0, 10) + 'T00:00');
    h.time.forEach((_, k) => { h.precipitation[k] = h.snowfall[k] = 0; h.precipitation_probability[k] = 3; h.weather_code[k] = 1; h.wind_gusts_10m[k] = 9; h.temperature_2m[k] = temp ? temp[(k - i0 + 240) % 24] + (k < i0 + 12 ? temp[24] : 0) : 60; });
    for (const [q, c, p, mm, sn, g] of hours) h.weather_code[i0 + q] = c, h.precipitation_probability[i0 + q] = p, h.precipitation[i0 + q] = mm, h.snowfall[i0 + q] = sn || 0, h.wind_gusts_10m[i0 + q] = g || 9;
    W.current.time = W.current.time.slice(0, 11) + String(now).padStart(2, '0') + ':20'; W.current.weather_code = h.weather_code[i0 + now]; setIdx();
    return { wet: wetText(), night: nightText(), day: fallU(dayFall(W, W.current.time.slice(0, 10))).join(' and ') };
  }, [now, hours, temp]);
  const span = (a, b, ...x) => Array.from({ length: b - a }, (_, k) => [a + k, ...x]);

  test('the sentence names storms, ice and snow, their hours and their chance', async () => {
    const a = await app({ tab: 'today' });
    await a.page.waitForSelector('#today .lead');
    const is = async (now, hours, want) => assert.equal((await say(a.page, now, hours)).wet, want);
    await is(9, [], 'No rain expected in the next 24 hours.');
    await is(9, span(17, 20, 95, 78, .3, 0, 57), 'Thunderstorms are likely from 5pm to 8pm, 78%, with gusts to 57 mph.');
    await is(9, span(17, 19, 95, 45, .1), 'There is a 45% chance of thunderstorms between 5pm and 7pm.');
    await is(9, [...span(12, 14, 61, 70, .05), ...span(17, 20, 95, 80, .4)], 'Rain is likely from noon to 2pm, 70%. Thunderstorms are likely from 5pm to 8pm, 80%.');
    await is(6, span(4, 9, 56, 65, .01), 'Freezing drizzle is likely to end around 9am. Ice on roads and steps.');
    await is(9, span(26, 29, 66, 60, .05), 'Freezing rain is likely overnight from 2am to 5am, 60%. Ice on roads and steps.');
    await is(7, span(15, 34, 73, 92, .05, .4), 'Snow is likely from 3pm to 10am tomorrow, 92%, about 8 in.');
    await is(9, span(17, 18, 61, 25, .01), 'Rain is unlikely in the next 24 hours, 25% at most.');
    await is(9, span(9, 13, 73, 90, .05, .5), 'Snow is likely to end around 1pm, about 2 in more.');
    assert.equal((await say(a.page, 7, span(15, 20, 73, 92, .05, 1))).day, '5 in of snow');
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('tonight’s low is the coming night’s, at any hour, next to last night’s', async () => {
    const a = await app({ tab: 'today' });
    await a.page.waitForSelector('#today .lead');
    // coldest at 6 am; every hour before noon today is 7 degrees warmer than the same hour a day later
    const day = Array.from({ length: 24 }, (_, q) => 31 + Math.min(Math.abs(q - 6), 24 - Math.abs(q - 6)) * 2);
    for (const now of [7, 12, 20]) assert.equal((await say(a.page, now, [], [...day, 7])).night, 'Tonight’s low is 31° around 6am, colder than last night’s 38°.', 'at ' + now);
    assert.match((await say(a.page, 9, [], [...day, 0])).night, /31° around 6am, about the same as last night’s 31°/);
    await a.close();
  });

  test('the ring on Radar runs from the cold color at L to the warm one at H, and light drizzle is not "no rain"', async () => {
    const a = await app({ tab: 'radar', weather: { now: { weather_code: 51, precipitation: .01, precipitation_probability: 65 } } });
    await a.page.waitForSelector('#rxsum .rxring path');
    const r = await a.page.evaluate(() => { const p = [...document.querySelectorAll('.rxring g path')], x = e => +e.getAttribute('d').slice(1).split(' ')[0], hue = e => +e.getAttribute('stroke').match(/hsl\(([\d.]+)/)[1]; return { left: x(p[0]) < 40, right: x(p[p.length - 1]) > 40, colder: hue(p[0]) > hue(p[p.length - 1]) }; });
    assert.deepEqual(r, { left: true, right: true, colder: true });
    await a.page.click('#rxGrip');
    await a.page.waitForSelector('#rxnext p');
    assert.match(await a.page.textContent('#rxnext p'), /^Drizzle now/);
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
    await a.page.waitForFunction(() => document.querySelector('#dgr').textContent.includes('<img src=x')); // it is there as plain text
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
    await a.page.evaluate(() => { const t = Date.now(), best = { mi: 4, bearing: 200, t }; GLM.covers = () => true; GLM.near = () => ({ best, n10: 1, n30: 1, last10: t, last30: t }); LT = { st: 'ok', k: fkey(loc), now: { best, n10: 1, n30: 1 }, all: { best, n10: 1, n30: 1, last10: t }, newest: t }; ltgDraw(); });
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

// where the cross is, where the pin's tip is, and what covers the cross, all in pixels on the screen
const cross = () => { const x = document.getElementById('rxX').getBoundingClientRect(), m = map.getContainer().getBoundingClientRect(), t = map.latLngToContainerPoint([loc.lat, loc.lon]), at = [x.left + x.width / 2, x.top + x.height / 2];
  return { at, tip: [m.left + t.x, m.top + t.y], seen: getComputedStyle(document.getElementById('rxX')).visibility === 'visible', dock: document.getElementById('rxdock').getBoundingClientRect().toJSON(), place: [loc.lat, loc.lon] }; };
const near = (a, b, msg) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1.5, `${msg}: ${a} and ${b}`);
const covered = s => s.at[0] + 14 > s.dock.left && s.at[0] - 14 < s.dock.right && s.at[1] + 14 > s.dock.top && s.at[1] - 14 < s.dock.bottom;

describe('the cross on the radar map keeps one spot', { concurrency: 3 }, () => {
  for (const [name, width, height, iphone] of [['a phone', 390, 844], ['the iPhone app', 402, 874, true], ['a small phone', 320, 568], ['a phone on its side', 874, 402, true], ['a tablet', 820, 1180], ['a computer', 1280, 800]]) test(name, async () => {
    const a = await app({ tab: 'radar', width, height, iphone, store: { set: { follow: 'on' } } }), p = a.page, asked = [];
    await p.waitForSelector('#rxsum .rxs1');
    const first = await p.evaluate(cross);
    assert.ok(first.seen); assert.ok(!covered(first), 'the closed panel covers the cross');
    near(first.tip, first.at, 'the pin is not under the cross');
    if (width <= 760) { const top = await p.evaluate(() => document.getElementById('cap').getBoundingClientRect().height); near([0, first.at[1] * 2], [0, top + first.dock.top], 'not in the middle of the map above the panel'); }

    // the details, the color key: nothing moves, and no new forecast is asked for
    p.on('request', r => { if (/api\.open-meteo\.com\/v1\/forecast/.test(r.url()) && /daily=/.test(r.url())) asked.push(r.url()); });
    for (const [what, act] of [['details open', () => RX.expand(true)], ['details closed', () => RX.expand(false)], ['no color key', () => { document.getElementById('rxlg').hidden = true; }]]) {
      await p.evaluate(act); await p.waitForTimeout(800);
      const s = await p.evaluate(cross);
      assert.deepEqual(s.at, first.at, what + ' moved the cross'); near(s.tip, s.at, what); assert.deepEqual(s.place, first.place, what);
    }
    assert.deepEqual(asked, []);

    // drag the map while the forecast is held back: the place becomes the spot under the cross, and the cross waits where it is
    let go; const held = new Promise(ok => { go = ok; });
    await p.route(/api\.open-meteo\.com\/v1\/forecast/, async r => { await held; await r.fallback(); });
    await p.route(/nominatim/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ address: { county: 'Sample County', state: 'Texas' } }) }));
    const [x, y] = first.at;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 40, y + 30, { steps: 5 }); await p.waitForTimeout(150); await p.mouse.move(x - 41, y + 30); await p.waitForTimeout(150); await p.mouse.up();
    await p.waitForFunction(() => /Loading the forecast/.test(document.getElementById('rxsum').textContent));
    const wait = await p.evaluate(cross);
    assert.notDeepEqual(wait.place, first.place); assert.deepEqual(wait.at, first.at, 'the cross moved while loading'); near(wait.tip, wait.at, 'the new place is not under the cross');
    go(); await p.waitForSelector('#rxsum .rxs1'); await p.waitForTimeout(300);
    const loaded = await p.evaluate(cross);
    assert.deepEqual(loaded.at, first.at, 'the forecast moved the cross'); assert.deepEqual(loaded.place, wait.place); near(loaded.tip, loaded.at, 'after loading');
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('the place is under it again after a turn of the phone, and when it was changed on another tab', async () => {
    const a = await app({ tab: 'radar', store: { set: { follow: 'on' } } }), p = a.page;
    await p.waitForSelector('#rxsum .rxs1');
    for (const size of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
      await p.setViewportSize(size); await p.waitForTimeout(600);
      const s = await p.evaluate(cross); near(s.tip, s.at, `at ${size.width} by ${size.height}`); assert.ok(!covered(s));
    }
    await p.evaluate(() => document.querySelector('nav [data-t=today]').click());
    await p.waitForFunction(() => !document.getElementById('radar').classList.contains('on'));
    await p.evaluate(() => setLoc({ lat: 41, lon: -99, name: 'Sampleton, Texas' }));
    await p.waitForFunction(() => W && document.querySelector('h1').textContent.includes('Sampleton'));
    await p.evaluate(() => document.querySelector('nav [data-t=radar]').click());
    await p.waitForFunction(() => document.getElementById('radar').classList.contains('on')); await p.waitForTimeout(400);
    const s = await p.evaluate(cross); assert.deepEqual(s.place, [41, -99]); near(s.tip, s.at, 'the new place');
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// the nearest airport's report and forecast: the codes, the FAA's categories and the card
describe('the airport card', { concurrency: 3 }, () => {
  const two = n => String(n).padStart(2, '0'), z = (h, f = 'dh') => { const d = new Date(Math.floor(Date.now() / 36e5) * 36e5 + h * 36e5); return f.replace('d', two(d.getUTCDate())).replace('h', two(d.getUTCHours())).replace('m', '00'); };
  const stamp = min => { const d = new Date(Date.now() - min * 6e4); return two(d.getUTCDate()) + two(d.getUTCHours()) + two(d.getUTCMinutes()) + 'Z'; };
  const obs = (rest, o = {}) => ({ layers: [], vis: null, age: 20, ...o, raw: `KTST ${stamp(o.age ?? 20)} ${rest}` });
  const taf = (body, id = 'KTST') => `\n000\nFTUS43 KXXX ${z(0, 'dhm')}\nTAF${id.slice(1)}\nTAF\n${id} ${z(0, 'dhm')}Z ${z(0)}/${z(24)} ${body}=\n`;
  const LOW = '18004KT 2SM BR OVC008\n     FM' + z(6, 'dhm') + ' 20008KT P6SM SCT040\n      PROB30 ' + z(8) + '/' + z(10) + ' 1/2SM TSRA OVC020CB';
  const card = (p, w = 'd') => p.locator(`[data-apt=${w}]`), line = p => p.waitForFunction(() => /ago|did not|no airport/.test(document.querySelector('[data-apt=d]')?.textContent || '')).then(() => p.textContent('[data-apt=d]'));

  test('categories follow the FAA to the foot, and are never guessed', async () => {
    const a = await app(), k = await a.page.evaluate(() => { const { level, metar, lev } = AERO._, of = s => lev(metar('KTST 101853Z ' + s)).k;
      return { edges: [[400, 10], [500, 10], [900, 10], [1000, 10], [3000, 10], [3100, 10], [1 / 0, .75], [1 / 0, 1], [1 / 0, 2.75], [1 / 0, 3], [1 / 0, 5], [1 / 0, 6], [null, 10], [null, 2], [null, .5], [300, null], [5000, null]].map(x => level(...x).k),
        lines: ['32019G28KT 10SM FEW037 FEW250 M02/M08 A2987 RMK AO2', '00000KT 1/4SM BR VV002 01/01 A3030', '13005KT 1 1/2SM R01R/3500VP6000 RA BR SCT010 BKN023 OVC090 17/16 A2977', '13005KT 1 SM +RA BR BKN008 17/16 A2978', 'AUTO 32021G38KT 1 1/2SM -SN M09/M13 A2957', 'AUTO 33027KT FEW046 M06/M16 A2983', '18004KT M1/4SM FG OVC001 17/17 A2990', 'AUTO 18004KT 10SM BKN/// 17/17 A2990'].map(of) }; });
    assert.deepEqual(k.edges, [3, 2, 2, 1, 1, 0, 3, 2, 2, 1, 1, 0, null, null, 3, 3, null]);
    assert.deepEqual(k.lines, [0, 3, 2, 2, null, null, 3, null]);
    await a.close();
  });

  test('a forecast is read whole or not at all', async () => {
    const a = await app(), r = await a.page.evaluate(() => { const { taf } = AERO._, at = Date.UTC(2026, 11, 31, 23, 30), day = t => new Date(t).toISOString().slice(5, 13), of = (t, id = 'KTST') => { const x = taf(t, id, at); return x && { bad: x.bad, nil: x.nil, lim: x.lim, B: x.B.map(b => [day(b.a), day(b.b), b.k]) }; };
      const T = 'TAF AMD\nKTST 312330Z 0100/0124 33023G35KT P6SM BKN018\n TEMPO 0100/0104 1SM -SN BKN004\n FM010900 32016KT 4SM BR SCT030\n BECMG 0112/0114 P6SM NSW SKC';
      return [of(T + '='), of(T.replace('SCT030', 'SCT030 XQ7') + '='), of('KOTH 312330Z 0100/0124 00000KT P6SM SKC=\nKTST 312330Z NIL='), of(T + '=', 'KOTH'), of(T + ' AMD NOT SKED 0106/0112='), of('KTST 312330Z 0100/0124 00000KT P6SM=')]; });
    const whole = [['01-01T00', '01-01T09', 1], ['01-01T09', '01-01T14', 1], ['01-01T14', '01-02T00', 0]].reduce((o, x) => { const l = o[o.length - 1]; if (l && l[2] === x[2]) l[1] = x[1]; else o.push(x); return o; }, []);
    assert.deepEqual(r[0].B, whole); assert.deepEqual(r[0].bad, []);
    assert.deepEqual(r[1].bad, ['XQ7']); assert.equal(r[2].nil, 1); assert.equal(r[3], null);
    assert.deepEqual([r[4].lim, r[4].bad], [1, []]);
    assert.equal(r[5].B[0][2], null, 'a forecast without clouds has no category');
    await a.close();
  });

  test('one line on the Drone tab, and the forecast loads only when it is opened', async () => {
    const a = await app({ tab: 'drone', weather: { obs: obs('18004KT 1 1/2SM -FZDZ BR OVC004 M02/M03 A3013 RMK AO2 T10171028'), taf: { TST: [taf(LOW)] } } }), p = a.page, asked = [];
    p.on('request', r => { if (/products/.test(r.url())) asked.push(r.url()); });
    assert.match(await line(p), /^Airport report KTST LIFR 2\d.min ago$/);
    await p.waitForTimeout(300); assert.deepEqual(asked, []);
    await p.click('.aptt'); await p.waitForSelector('[data-apt=d] .aptb');
    const t = (await card(p).innerText()).replace(/\s+/g, ' ');
    for (const w of ['The ceiling is 400 ft.', 'Light freezing drizzle, mist', '30.13 inHg', '29° dew point 27°', 'IFR until ', 'A 30% chance of LIFR', '30% chance, ', 'Thunderstorm with rain', 'Not an official briefing', '1800wxbrief.com']) assert.ok(t.includes(w), w + ' is missing in: ' + t);
    assert.equal(asked.length, 3); // which airports have one, this airport's list, the text
    await p.focus('[data-do="apt raw"]'); await p.keyboard.press('Enter');
    assert.match(await p.textContent('.aptw'), /PROB30/);
    assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'apt raw');
    assert.deepEqual(await p.evaluate(pastEdge), []); assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('cloud that is only in the raw line stops the drone rating too', async () => {
    const a = await app({ tab: 'drone', weather: { obs: obs('18004KT 10SM OVC004 17/15 A2990') } });
    await a.page.waitForFunction(() => /^Not recommended/.test(document.querySelector('#dw .status')?.textContent || ''));
    assert.match(await a.page.textContent('#dw'), /overcast at 400 ft/);
    await a.close();
  });

  test('a newer reading that is worse counts, a better one does not', async () => {
    for (const [quick, word] of [[{ layers: [['OVC', 300]], vis: .5, age: 6 }, /LIFR 6.min ago/], [{ layers: [['CLR', null]], vis: 10, age: 6 }, /MVFR 2\d.min ago/]]) {
      const a = await app({ tab: 'drone', weather: { obs: obs('18004KT 4SM BR OVC020 17/15 A2990', { quick }) } });
      assert.match(await line(a.page), word); await a.close();
    }
  });

  test('what is not known is said: no cloud height, an old report, a word that can not be read, no airport, not the US', async () => {
    const see = async (weather, open = true) => { const a = await app({ tab: 'drone', weather }); await line(a.page); if (open) { await a.page.click('.aptt'); await a.page.waitForFunction(() => !/Loading the airport/.test(document.querySelector('[data-apt=d]').textContent)); } const t = (await card(a.page).innerText()).replace(/\s+/g, ' '), bars = await a.page.locator('.aptb').count(); assert.deepEqual(a.errors, []); await a.close(); return [t, bars]; };
    let [t] = await see({ obs: obs('AUTO 18004KT 2SM BR 17/17 A2990') });
    assert.match(t, /KTST Unknown/); assert.match(t, /no cloud height, so it has no category\. The visibility is 2 mi, which alone makes it IFR or worse/); assert.doesNotMatch(t, /VFR/);
    [t] = await see({ obs: obs('18004KT 10SM SKC 17/10 A2990', { age: 80 }) }); assert.match(t, /VFR 8\d min ago, late/);
    [t] = await see({ obs: obs('18004KT 10SM SKC 17/10 A2990', { age: 150 }) }); assert.match(t, /Too old/); assert.match(t, /too old to use/); assert.doesNotMatch(t, /VFR/);
    let bars; [t, bars] = await see({ obs: obs('18004KT 10SM SKC 17/10 A2990'), taf: { TST: [taf(LOW + ' XQ7')] } });
    assert.match(t, /could not be read, so only the raw text is shown/); assert.match(t, /XQ7/); assert.equal(bars, 0);
    [t] = await see({ obs: obs('18004KT 10SM SKC 17/10 A2990'), taf: { TST: ['\nTAF AMD\nKTST ' + z(0, 'dhm') + 'Z NIL=\n', taf(LOW)] } }); assert.match(t, /KTST has no forecast right now/);
    [t] = await see({ abroad: true }, false); assert.match(t, /There is no airport reading here\. It covers the US only\./);
    [t] = await see({ down: h => h === 'api.weather.gov' }); assert.match(t, /The airport report did not load\. Try again/);
  });

  test('Today has it only when it is switched on, also when the forecast service is down', async () => {
    const weather = { obs: obs('18004KT 10SM BKN045 17/10 A2990'), taf: { TST: [taf(LOW)] } }, a = await app({ weather }), p = a.page;
    await p.waitForSelector(shown.today); assert.equal(await p.locator('[data-apt=t]').count(), 0);
    await p.evaluate(() => { document.getElementById('bSet').click(); const i = document.querySelector('input[name=aptday][value=on]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); STG.close(); });
    await p.waitForSelector('[data-apt=t] .aptb'); assert.match(await p.textContent('[data-apt=t]'), /No ceiling at 3,000.ft or lower/);
    await a.close();
    const b = await app({ store: { set: { aptday: 'on' } }, weather: { ...weather, down: h => h === 'api.open-meteo.com' } });
    await b.page.waitForSelector('[data-apt=t] .aptb'); assert.match(await b.page.textContent('#today'), /did not load/); assert.deepEqual(b.errors, []);
    await b.close();
  });

  test('nothing in a report or a forecast can become part of the page', async () => {
    const evil = '<img src=x onerror=document.title=1>', a = await app({ tab: 'drone', weather: { obs: obs('18004KT 10SM SKC 17/10 A2990 RMK ' + evil), taf: { TST: [taf(LOW + ' ' + evil.replace(/=/g, ''))] } } });
    await line(a.page); await a.page.click('.aptt'); await a.page.waitForSelector('.aptw');
    assert.match(await a.page.textContent('[data-apt=d] code'), /<img/); assert.equal(await a.page.locator('[data-apt=d] img').count(), 0);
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
