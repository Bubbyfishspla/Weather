// Opens the app in Chrome at phone size with made-up weather, and checks what a person would see.
const { test, before, after, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { serve, launch, open } = require('./server');
let site, browser;
before(async () => { [site, browser] = await Promise.all([serve(), launch()]); });
after(async () => { await browser?.close(); site?.close(); });
const app = o => open(browser, site.url, o);
// A pretend phone that says where it is. Each step is [after so many ms, what]: [lat, lon, good to so many meters, measured so many ms ago], or the number of an error (1: not allowed, 2: no position).
// With geo the phone stands in for the iPhone app too: geo is what iOS allows at first (ask, ok, rough, off)
const sayWhere = ([steps, geo]) => {
  const on = new Set(); let n = 0; window.WATCHED = [];
  const g = { watchPosition(ok, no, o) { const id = ++n; on.add(id); WATCHED.push(o); for (const [ms, x] of window.STEPS || steps) if (x[4] === undefined || x[4] === o.enableHighAccuracy) setTimeout(() => { if (on.has(id)) typeof x === 'number' ? no({ code: x }) : ok({ coords: { latitude: x[0], longitude: x[1], accuracy: x[2] }, timestamp: Date.now() - (x[3] || 0) }); }, ms); return id; }, clearWatch(id) { on.delete(id); }, getCurrentPosition() { throw new Error('one answer is not enough'); } };
  window.LISTENING = () => on.size;
  Object.defineProperty(navigator, 'geolocation', { get: () => g, configurable: true });
  if (geo) { Object.defineProperty(window, 'WXAPP', { get: () => true, set() {} }); window.WXGEO = geo; window.POSTED = []; window.webkit = { messageHandlers: { geo: { postMessage: m => POSTED.push(m) } } }; }
};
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

// what lies over the tab bar anywhere on the page: every spot of the bar is looked at while the page scrolls from top to bottom
const overTabs = async () => { const n = document.querySelector('nav'), out = new Set(), end = document.documentElement.scrollHeight;
  for (let y = 0; y < end; y += 60) { scrollTo(0, y); await new Promise(r => requestAnimationFrame(r)); const b = n.getBoundingClientRect();
    for (const v of [.25, .5, .75]) for (let h = .06; h < .95; h += .08) { const e = document.elementFromPoint(b.left + b.width * h, b.top + b.height * v); if (!n.contains(e)) out.add(e.closest('[id]')?.id + ' ' + (e.getAttribute('class') || e.tagName)); } }
  return [...out]; };
describe('the tabs stay above everything on the page', { concurrency: 2 }, () => {
  for (const [tab, width, iphone] of [['today', 390, true], ['acts', 390, true], ['drone', 390, true], ['radar', 390, true], ['drone', 320, false], ['drone', 1024, false]]) test(`${tab} at ${width} px${iphone ? ' in the iPhone app' : ''}`, async () => {
    const hour = 36e5, iso = h => new Date(Date.now() + h * hour).toISOString(), a = await app({ tab, width, iphone, weather: { alerts: [{ event: 'Tornado Warning', headline: 'Test', description: 'Test', onset: iso(-1), ends: iso(2), expires: iso(2) }] } });
    await a.page.waitForSelector(shown[tab], { state: 'attached' });
    if (tab === 'drone') await a.page.waitForSelector('#amap .leaflet-control-attribution', { state: 'attached' });
    await a.page.waitForTimeout(400);
    assert.deepEqual(await a.page.evaluate(overTabs), []);
    if (tab === 'drone') { // the map's own buttons still work
      await a.page.evaluate(() => document.getElementById('amap').scrollIntoView({ block: 'center' }));
      const zoom = await a.page.evaluate(() => amap.getZoom());
      await a.page.click('#amap .leaflet-control-zoom-in'); await a.page.waitForFunction(z => amap.getZoom() > z, zoom);
    }
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// Chrome turns the sun the right way whatever the angle, an iPhone only up to just under half a circle. So this also looks at how far each part is turned, not only at where the sun is
test('the sun and the moon ride the end of their trail from the horizon to where they are now', async () => {
  const a = await app();
  await a.page.waitForSelector('#today .arc');
  const off = await a.page.evaluate(() => {
    const at = h => new Date(2026, 5, 1, 0, h * 60), out = [], days = [6, 7, 7.3, 9.5, 12, 15.5, 17.3, 17.65, 17.67, 18, 22], box = document.createElement('div');
    box.style.cssText = 'position:fixed;top:200px;left:20px;width:300px'; document.body.append(box);
    for (const calm of [false, true]) for (const sun of [1, 0]) for (const h of days) {
      box.className = calm ? '' : 'go'; box.innerHTML = arc(at(7), at(17.67), at(h), sun);
      const svg = box.firstChild, trail = svg.querySelector('.trail'), body = svg.lastElementChild.querySelector('circle:last-of-type'), len = trail ? parseFloat(trail.style.getPropertyValue('--L')) : 0;
      const moves = svg.getAnimations({ subtree: true }).filter(x => x.animationName !== 'glow'); moves.forEach(x => x.pause());
      if (moves.length !== (calm ? 0 : trail ? 3 : 2)) out.push(`${h}: ${moves.length} parts move`);
      for (const g of svg.querySelectorAll('.body')) if (parseFloat(g.style.transform.slice(7)) > 90) out.push(`${h}: turned ${g.style.transform} in one go`);
      for (const ms of calm ? [0] : [0, 90, 200, 350, 500, 700, 899, 900]) {
        moves.forEach(x => { x.currentTime = ms; });
        const m = svg.getScreenCTM(), p = trail ? trail.getPointAtLength(len - (parseFloat(getComputedStyle(trail).strokeDashoffset) || 0)) : { x: 15, y: 106 }, tip = new DOMPoint(p.x, p.y).matrixTransform(m), r = body.getBoundingClientRect();
        const d = Math.hypot(r.x + r.width / 2 - tip.x, r.y + r.height / 2 - tip.y); if (d > 1) out.push(`${sun ? 'sun' : 'moon'} at ${h}, ${ms} ms: ${d.toFixed(1)} px off`);
      }
    }
    box.remove(); return out;
  });
  assert.deepEqual(off, []); assert.deepEqual(a.errors, []);
  await a.close();
});

// Chrome shows no gap between two squares of a map, an iPhone does. So this looks at where they lie, not at a picture
test('the squares of the airspace map lie over each other’s edges on a phone', async () => {
  const a = await app({ tab: 'drone', scale: 3 });
  for (const chart of [false, true]) for (const zoom of [11, 17]) {
    await a.page.waitForSelector('#amap .leaflet-tile', { state: 'attached' });
    await a.page.evaluate(([z, c]) => { amap.setZoom(z, { animate: false }); document.querySelectorAll('#amap .leaflet-control-layers-base input')[+c].click(); }, [zoom, chart]);
    const get = () => a.page.evaluate(c => [...document.querySelectorAll('#amap img.leaflet-tile')].filter(t => (c ? /VFR_Sectional/ : /Light_Gray_Base/).test(t.src)).map(t => { const r = t.getBoundingClientRect(); return [r.width, r.height, getComputedStyle(t).mixBlendMode]; }), chart);
    let t = []; for (let i = 0; i < 40 && !t.length; i++) { await a.page.waitForTimeout(100); t = await get(); }
    assert.ok(t.length);
    // they stand 256 points apart, or that times 2, 4 and so on when the map is closer than its pictures go
    for (const [w, h, blend] of t) { assert.ok(w >= 257 && w % 257 === 0 && h === w, `${w} by ${h}`); assert.equal(blend, 'normal'); }
  }
  assert.deepEqual(a.errors, []);
  await a.close();
});

describe('the drone rating', { concurrency: 3 }, () => {
  const cases = [
    ['a calm, clear day', {}, 'Good to fly', /within limits/i],
    ['gusts over the caution limit', { wind_gusts_10m: 25 }, /caution/i, /Elevated winds/],
    ['strong wind', { wind_speed_10m: 25 }, 'Not recommended', /Winds above the limits/],
    ['strong wind at 400 ft only', { wind_speed_120m: 40 }, 'Not recommended', /Winds above the limits/],
    ['2.5 miles of visibility', { visibility: 13200 }, 'Not recommended', /3 mile Part 107 minimum/],
    ['rain now', { precipitation: 0.1 }, 'Not recommended', /Rain is falling now/],
    ['a 45% chance of rain', { precipitation_probability: 45 }, /caution/i, /Chance of rain, 45%/],
    ['a trace of water with a low chance', { precipitation: 0.004, precipitation_probability: 20 }, 'Good to fly', /within limits/i],
    ['a low overcast', { cloud_cover_low: 90, temperature_2m: 52, dew_point_2m: 50 }, 'Not recommended', /leaves no height to fly/],
  ];
  for (const [name, now, word, why] of cases) test(name, async () => {
    const a = await app({ tab: 'drone', weather: { now, sun: [0, 24] } }); // daylight at whatever hour the tests run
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

  // real texts as the National Weather Service sent them in 2026, some cut short: its own lines end after 58 to 69 letters
  const TEXTS = [
    ['Special Weather Statement', 'At 419 PM PDT, Doppler radar was tracking a strong thunderstorm over\nWashoe City, or 7 miles northeast of Incline Village, moving\nnorthwest at 30 mph.\n\nHAZARD...Wind gusts up to 40 mph and accumulating hail up to a half\ninch in diameter.\n\nSOURCE...Radar indicated.\n\nLocations impacted include...\nReno, Incline Village, Verdi, Boca Reservoir, Galena, Washoe City,\nCaughlin Ranch, Floriston and Hirschdale.',
      ['At 419 PM PDT, Doppler radar was tracking a strong thunderstorm over Washoe City, or 7 miles northeast of Incline Village, moving northwest at 30 mph.', '', 'HAZARD...Wind gusts up to 40 mph and accumulating hail up to a half inch in diameter.', '', 'SOURCE...Radar indicated.', '', 'Locations impacted include...', 'Reno, Incline Village, Verdi, Boca Reservoir, Galena, Washoe City, Caughlin Ranch, Floriston and Hirschdale.']],
    ['Special Weather Statement', '...A LINE OF STRONG THUNDERSTORMS WILL IMPACT BRYAN...EASTERN COAL\nAND ATOKA COUNTIES UNTIL 945 PM CST...\n\nIMPACT...Gusty winds could knock down tree limbs and blow around\n         unsecured objects.\n\nLocations impacted include...\n  Durant, Atoka, Coalgate, Colbert, Caddo, Bokchito, Achille,\n  Stringtown and Blue.',
      ['...A LINE OF STRONG THUNDERSTORMS WILL IMPACT BRYAN...EASTERN COAL AND ATOKA COUNTIES UNTIL 945 PM CST...', '', 'IMPACT...Gusty winds could knock down tree limbs and blow around unsecured objects.', '', 'Locations impacted include...', 'Durant, Atoka, Coalgate, Colbert, Caddo, Bokchito, Achille, Stringtown and Blue.']],
    ['Special Weather Statement', 'Locations impacted include...\nOxnard...\nEastern Ventura...\nHighway 33 between Wheeler Springs and Rose Valley Road...\nHighway 33 from Lockwood Valley Road to the Santa Barbara County\nline...\nLake Casitas...\nand Interstate 5 over the Grapevine.',
      ['Locations impacted include...', 'Oxnard...', 'Eastern Ventura...', 'Highway 33 between Wheeler Springs and Rose Valley Road...', 'Highway 33 from Lockwood Valley Road to the Santa Barbara County line...', 'Lake Casitas...', 'and Interstate 5 over the Grapevine.']],
    ['Flood Warning', '* WHAT...Minor flooding is occurring and minor flooding is forecast.\n\n* IMPACTS...At 100.4 feet, The piers on the Wildlife Road bridge\nover Singleton Creek become submerged.\n\n\n* ADDITIONAL DETAILS...\n- At 7:00 AM EST Wednesday the stage was 101.0 feet.\n- Forecast...The river is expected to remain steady above flood\nstage at 101.0 feet.\n- Flood stage is 100.0 feet.\n- http://www.weather.gov/safety/flood',
      ['* WHAT...Minor flooding is occurring and minor flooding is forecast.', '', '* IMPACTS...At 100.4 feet, The piers on the Wildlife Road bridge over Singleton Creek become submerged.', '', '* ADDITIONAL DETAILS...', '- At 7:00 AM EST Wednesday the stage was 101.0 feet.', '- Forecast...The river is expected to remain steady above flood stage at 101.0 feet.', '- Flood stage is 100.0 feet.', '- http://www.weather.gov/safety/flood']],
    ['Air Quality Alert', 'To protect your health, if you smell or see smoke:\n\n* Remain indoors with windows and doors closed\n* If you must be outdoors, keep the time brief and wear a well-\nfitting N-95 mask\n* Do not use whole house fans or swamp coolers that bring in\noutside air if you have other methods to stay cool',
      ['To protect your health, if you smell or see smoke:', '', '* Remain indoors with windows and doors closed', '* If you must be outdoors, keep the time brief and wear a well-fitting N-95 mask', '* Do not use whole house fans or swamp coolers that bring in outside air if you have other methods to stay cool']],
    ['Severe Thunderstorm Warning', '* Severe Thunderstorm Warning for...\nSoutheastern Bacon County in southeastern Georgia...\nNorthwestern Wayne County in southeastern Georgia...\n\n* At 148 PM EST, severe thunderstorms were located along a line\nextending from 7 miles southwest of Glennville to 6 miles northeast\nof Bristol to near Blackshear, moving northeast at 60 mph.',
      ['* Severe Thunderstorm Warning for...', 'Southeastern Bacon County in southeastern Georgia...', 'Northwestern Wayne County in southeastern Georgia...', '', '* At 148 PM EST, severe thunderstorms were located along a line extending from 7 miles southwest of Glennville to 6 miles northeast of Bristol to near Blackshear, moving northeast at 60 mph.']],
    ['Tornado Watch', 'IN NORTHEAST NORTH CAROLINA\n\nBERTIE                CAMDEN                CHOWAN\nCURRITUCK             GATES                 HERTFORD\n\nTHIS INCLUDES THE CITIES OF AHOSKIE, ANTE, BACONS CASTLE, BARHAM,\nBAVON, BOOTH FORK AND YORKTOWN.',
      ['IN NORTHEAST NORTH CAROLINA', '', 'BERTIE CAMDEN CHOWAN', 'CURRITUCK GATES HERTFORD', '', 'THIS INCLUDES THE CITIES OF AHOSKIE, ANTE, BACONS CASTLE, BARHAM, BAVON, BOOTH FORK AND YORKTOWN.']],
    ['Gale Warning', '.TODAY...S wind 35 kt. Seas 36 ft. Rain showers.\n.TONIGHT...SW wind 30 kt. Seas 30 ft. Heavy freezing spray near\nthe ice edge.\n.THU...SW wind 35 kt. Seas 27 ft.',
      ['.TODAY...S wind 35 kt. Seas 36 ft. Rain showers.', '.TONIGHT...SW wind 30 kt. Seas 30 ft. Heavy freezing spray near the ice edge.', '.THU...SW wind 35 kt. Seas 27 ft.']],
  ];
  test('a warning’s text fills the width, and its paragraphs, lists and names stay on lines of their own', async () => {
    const a = await app({ weather: { alerts: TEXTS.map(([event, description], i) => ({ ...soon(event), headline: 'Test ' + i, description, instruction: 'Monitor the weather situation closely and be alert for threatening\nweather conditions.' })) } });
    await a.page.waitForSelector('#dgr .dg');
    const got = await a.page.evaluate(() => { document.querySelectorAll('#dgr details').forEach(d => { d.style.display = 'block'; d.open = true; }); return [...document.querySelectorAll('#dgr .dgb p')].map(p => p.innerText); });
    for (const [i, [event, , lines]] of TEXTS.entries()) assert.deepEqual(got.find(t => t.startsWith('Test ' + i + '\n'))?.split('\n'), ['Test ' + i, '', ...lines, '', 'Monitor the weather situation closely and be alert for threatening weather conditions.'], event);
    await a.page.evaluate(() => { location.hash = 'radar'; }); // the same rows in the Radar tab's panel
    assert.match(await a.page.evaluate(() => DGR.rowsHTML()), /strong thunderstorm over Washoe City/);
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
    const a = await app({ tab: 'acts', store: sports, weather: { alerts: [soon('Severe Thunderstorm Warning', -10, 45), soon('Heat Advisory', -10, 1440)] } }); // a whole day, so that no hour of today is left at any time the tests run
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

  // the warning is also read out by a hidden line, and a look that gave every small text a box of its own once made that line, and with it the page, wider than the phone
  for (const [look, v] of [['sky', 'live'], ['night', 'red'], ['topo', 'forest'], ['fly', 'day'], ['frogd', 'day'], ['frogd', 'photo'], ['plains', 'day'], ['launch', 'day'], ['chair', 'day'], ['above', 'day'], ['iso', 'day'], ['chart', 'ifr'], ['sea', 'harbor']])
    test(`a warning does not make the page wider than a phone: ${look} ${v}`, async () => {
      const a = await app({ width: 320, store: { set: { look, ['v' + look]: v } }, weather: { alerts: [soon('Severe Thunderstorm Warning'), soon('Tornado Warning'), soon('Flash Flood Warning')] } }), p = a.page;
      await p.waitForSelector('#dgr .dg'); await p.waitForFunction(() => document.getElementById('dgsay').textContent.length > 60);
      for (const tab of ['today', 'acts', 'drone']) {
        await p.evaluate(t => { location.hash = t; }, tab); await p.waitForSelector(`#${tab}.on`);
        assert.deepEqual(await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth]), [320, 320], tab);
      }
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
// a forecast can arrive with holes in it: the last day or two often come without rain or a kind of weather. Nobody knows what is in them, so they never make a rating good
describe('a forecast with missing values', { concurrency: 3 }, () => {
  const RAIN = { precipitation: null, precipitation_probability: null };
  const cases = [
    ['wind', { wind_speed_10m: null }, /came without wind, so check it yourself/],
    ['gusts', { wind_gusts_10m: null }, /came without gusts, so/],
    ['wind and gusts', { wind_speed_10m: null, wind_gusts_10m: null }, /came without wind and gusts, so check them yourself/],
    ['wind higher up', { wind_speed_120m: null }, /came without wind higher up, so/],
    ['visibility', { visibility: null }, /came without visibility, so/],
    ['rain', RAIN, /came without rain chances, so/],
    ['a kind of weather', { weather_code: null }, /came without storm chances, so/],
    ['low cloud', { cloud_cover_low: null, cloud_cover: 60 }, /came without cloud height, so/],
    ['a dew point under low cloud', { cloud_cover_low: 50, dew_point_2m: null }, /came without cloud height, so/],
  ];
  for (const [name, now, says] of cases) test(`no ${name}: the drone is not green, now or later`, async () => {
    const a = await app({ tab: 'drone', weather: { now } });
    await a.page.waitForFunction(() => document.querySelector('#dw .status b') && !/Checking/.test(document.querySelector('#dw .status b').textContent), null, { timeout: 15000 });
    const card = await a.page.textContent('#dw .status');
    assert.match(card, /^Use caution/); assert.match(card, says); assert.doesNotMatch(card, /within limits/);
    assert.equal(await a.page.locator('#dw .win .s0').count(), 0, 'no green hour');
    assert.match(await a.page.textContent('#dw h2'), /^No good/);
    assert.doesNotMatch(await a.page.textContent('#dw'), /NaN|null|undefined/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('few clouds in all are few low clouds, and what only "now" lacks comes from this hour', async () => {
    const rate = async weather => { const a = await app({ tab: 'drone', weather });
      await a.page.waitForFunction(() => document.querySelector('#dw .status b') && !/Checking/.test(document.querySelector('#dw .status b').textContent), null, { timeout: 15000 });
      const t = await a.page.textContent('#dw .status'); assert.deepEqual(a.errors, []); await a.close(); return t; };
    assert.match(await rate({ now: { cloud_cover_low: null, cloud_cover: 10 } }), /^Good to fly/);
    assert.match(await rate({ current: { wind_speed_10m: null, wind_gusts_10m: null, visibility: null, weather_code: null } }), /^Good to fly/);
    assert.match(await rate({ now: { wind_gusts_10m: 45 }, current: { wind_gusts_10m: null } }), /^Not recommended.*Winds above the limits/);
  });

  test('sports, the road, clothes and everyday jobs say what is missing and are never good', async () => {
    const a = await app({ tab: 'acts', weather: { now: { ...RAIN, wind_speed_10m: null, wind_gusts_10m: null, weather_code: null, snow_depth: null, visibility: null, uv_index: null } }, store: { act: { sp: [{ id: 'soccer', t: 'any', d: [0, 1, 2, 3, 4, 5, 6] }] } } });
    await a.page.waitForSelector('#acts .bd');
    // tomorrow, so that the clock of the test does not matter
    await a.page.locator('#acts .ds button').nth(1).click();
    const day = await a.page.textContent('#acts');
    assert.doesNotMatch(day, /NaN|null|undefined/);
    assert.doesNotMatch(day, /Good for soccer|Good outside|No rain expected|No rain for 3 days|Dry with a clear view|Fresh and dry|Dry ground|Dry air|Dry for days/);
    assert.match(day, /Fair for soccer/); assert.match(day, /The forecast came without wind, gusts, rain chances and storm chances/);
    assert.match(day, /Umbrella, just in case/);
    const bad = await a.page.evaluate(() => { const r = {}; for (const id of ['soccer', 'golf', 'run', 'bike', 'mtb', 'ski', 'fish', 'sail', 'drone', 'out', 'walk', 'spray']) { const x = ACT.rate(id, { w: W, aq: null, l: loc }, I + 24); if (x && !x[0]) r[id] = x; } return r; });
    assert.deepEqual(bad, {});
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('an amount of rain without a chance is still rain', async () => {
    const a = await app({ tab: 'acts', weather: { now: { precipitation: 0.2, precipitation_probability: null, weather_code: 63 } } });
    await a.page.waitForFunction(() => typeof W !== 'undefined' && W);
    const [n, why] = await a.page.evaluate(() => ACT.rate('tennis', { w: W, aq: null, l: loc }, I + 24));
    assert.equal(n, 2); assert.ok(why.some(x => /^Rain likely/.test(x[1])), JSON.stringify(why));
    await a.close();
  });

  test('Today and Radar show what is missing as unknown, not as zero, dry or sunny', async () => {
    const a = await app({ tab: 'today', weather: { now: { ...RAIN, wind_speed_10m: null, wind_gusts_10m: null, wind_direction_10m: null, weather_code: null, relative_humidity_2m: null, dew_point_2m: null, cloud_cover: null, cloud_cover_low: null, visibility: null, uv_index: null, pressure_msl: null, apparent_temperature: null, is_day: null } } });
    await a.page.waitForSelector('#today .hero .t');
    const t = await a.page.evaluate(() => $('today').querySelector('.hero').textContent + $('today').querySelector('.lead').textContent), tiles = await a.page.locator('#today .tl').allTextContents();
    assert.match(t, /The forecast came without rain chances and storm chances, so look at the sky\./);
    assert.doesNotMatch(await a.page.textContent('#today'), /NaN|null|undefined/); assert.doesNotMatch(t, /No rain|unlikely|Sunny|Partly|Dry right now/);
    for (const n of ['Wind', 'Humidity', 'UV index', 'Rain', 'Visibility', 'Pressure', 'Cloud cover']) assert.ok(tiles.some(x => x.startsWith(n) && /Unknown.*Not in this forecast/.test(x)), n + ': ' + tiles.join(' | '));
    for (const m of ['f', 'p', 'w', 'c', 'u', 'h']) { await a.page.evaluate(m => DO.metric(m), m); assert.match(await a.page.textContent('#hsBox'), /not in this forecast/); }
    await a.page.evaluate(() => { DO.metric('t'); DO.hours(W.daily.time[T + 1]); });
    assert.doesNotMatch(await a.page.textContent('#sht'), /NaN|null|undefined/); assert.equal(await a.page.locator('#sht .dot.s0').count(), 1, 'only the one in the key is green');
    await a.page.evaluate(() => { $('sht').close(); location.hash = 'radar'; });
    await a.page.waitForSelector('#rxsum *', { state: 'attached' });
    assert.doesNotMatch(await a.page.evaluate(() => $('rxsum').textContent + $('rxdet').textContent), /NaN|null|undefined|0 mph|Sunny/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('without a temperature it is no forecast, and the backup steps in', async () => {
    const a = await app({ tab: 'today', weather: { now: { temperature_2m: null }, grid: {} } });
    await a.page.waitForFunction(() => typeof W !== 'undefined' && W && W.src === 'nws', null, { timeout: 20000 });
    assert.match(await a.page.textContent('#off'), /Backup forecast/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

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
  // the made-up sun moves out of the way when the test runs close to its usual sunrise or sunset
  const hourNow = (Date.now() / 36e5 + 18) % 24, sun = Math.min(Math.abs(hourNow - 7), Math.abs(hourNow - 18)) < 1 ? [5, 20] : [7, 18];
  for (const [look, v] of CHARTS) test(look + ', ' + v + ' draws every kind of weather with no errors', async () => {
    for (const [code, kind] of kinds) {
      const a = await app({ weather: { now: { weather_code: code, is_day: 1 }, sun }, store: { set: { look, ['v' + look]: v, motion: 'calm' } } });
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

  test('the charts and Isobars say that they are drawn, in letters that can be read, and no other look does', async () => {
    for (const [look, v, says] of [['chart', 'sectional', 'Drawn, not radar. Not for navigation'], ['chart', 'nightops', 'Drawn, not radar. Not for navigation'], ['sea', 'harbor', 'Drawn. Not for navigation'], ['iso', 'day', 'Drawn, not the real pressure map'], ['plains', 'day', '']]) {
      const a = await app({ width: 320, store: { set: { look, ['v' + look]: v, motion: 'calm' } }, weather: { now: { weather_code: 95 } } });
      await a.page.waitForFunction(() => document.documentElement.dataset.drawn);
      const seen = () => a.page.evaluate(() => { const e = document.getElementById('scnote'); if (!e || !e.offsetHeight) return ''; const r = e.getBoundingClientRect(); return parseFloat(getComputedStyle(e).fontSize) >= 11 && r.left >= 0 && r.right <= 320 && r.bottom <= document.querySelector('nav').getBoundingClientRect().top + 1 ? e.textContent : 'out of sight'; });
      assert.equal(await seen(), says, look + ' ' + v);
      await a.page.evaluate(() => { location.hash = 'radar'; }); await a.page.waitForFunction(() => document.documentElement.classList.contains('rx'));
      assert.equal(await seen(), '', 'the real radar has no such label');
      await a.close();
    }
  });

  test('a chart moves down with the words when a warning stands on top', async () => {
    const a = await app({ store: { set: { look: 'chart', vchart: 'ifr', motion: 'calm' } }, weather: { alerts: [soon('Severe Thunderstorm Warning')] } }), p = a.page;
    await p.waitForSelector('#dgr .dg'); await p.waitForFunction(() => /\d/.test(document.documentElement.dataset.drawn || '') && SCN.kit.carto.pushed() > 50);
    const key = () => p.evaluate(() => document.documentElement.dataset.drawn), top = () => p.evaluate(() => SCN.kit.carto.pushed() - document.getElementById('dgr').offsetHeight);
    await p.waitForFunction(() => JSON.parse(document.documentElement.dataset.drawn)[15] === undefined || JSON.stringify(JSON.parse(document.documentElement.dataset.drawn)).includes(',' + Math.round(SCN.kit.carto.pushed() / 4) + ']'));
    assert.ok(Math.abs(await top()) <= 12);
    // a warning that is opened to be read moves nothing behind it
    const was = await key(); await p.click('#dgr summary'); await p.waitForTimeout(500);
    assert.equal(await key(), was);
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
test('Flyway: every part of its land shows, the snow on the mountains too', async () => {
  for (const v of ['dawn', 'day', 'night']) {
    const a = await app({ store: { set: { look: 'fly', vfly: v, motion: 'calm' } } });
    await a.page.waitForSelector('#fly svg.ld', { state: 'attached' });
    const parts = await a.page.evaluate(() => [...document.querySelectorAll('#fly svg.ld path')].map(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return [e.getAttribute('class'), c.display !== 'none' && c.opacity === '1' && r.width > 0 && r.height > 0, c.fill]; }));
    assert.deepEqual(parts.filter(p => !p[1]).map(p => p[0]), [], v + ': hidden');
    assert.notEqual(parts.find(p => p[0] === 'sn')[2], parts.find(p => p[0] === 'm1')[2], v + ': snow in the color of the rock');
    assert.deepEqual(a.errors, []);
    await a.close();
  }
});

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

// NOAA draws each picture for the area the app names in its address. The picture has to lie on the map over that same area, or the shading shows the wrong part of the world, or nothing
const pictures = () => { const m = map.getContainer().getBoundingClientRect(), at = (x, y) => L.CRS.EPSG3857.project(map.containerPointToLatLng([x - m.left, y - m.top]));
  return [...document.querySelectorAll('#map img')].filter(i => /\/export\?/.test(i.src)).map(i => { const r = i.getBoundingClientRect(), a = at(r.left, r.bottom), b = at(r.right, r.top), u = new URL(i.src);
    return { service: u.pathname, px: r.width, asked: u.searchParams.get('bbox').split(',').map(Number), lies: [a.x, a.y, b.x, b.y], seen: r.left <= m.left + m.width / 2 && r.right >= m.left + m.width / 2 && r.top <= m.top + m.height / 2 && r.bottom >= m.top + m.height / 2 }; }); };
describe('pictures from NOAA lie where they belong', { concurrency: 2 }, () => {
  for (const [layer, service] of [['alerts', 'watch_warn_adv'], ['spc', 'SPC_wx_outlks'], ['md', 'spc_mesoscale_discussion'], ['fronts', 'natl_fcst_wx_chart']]) test(layer, async () => {
    const off = { alerts: false, spc: false, md: false, fronts: false }, a = await app({ tab: 'radar', store: { ov: { ...off, [layer]: true } } }), p = a.page;
    await p.waitForSelector('#rxsum .rxs1');
    for (const zoom of [4, 6, 8, 11]) {
      await p.evaluate(z => map.setView([40, -98], z, { animate: false }), zoom);
      await p.waitForFunction(() => [...document.querySelectorAll('#map img')].some(i => /\/export\?/.test(i.src))); await p.waitForTimeout(500);
      const all = await p.evaluate(pictures);
      assert.ok(all.some(x => x.seen), 'nothing in the middle of the map at zoom ' + zoom);
      for (const x of all) {
        assert.ok(x.service.includes(service), x.service);
        const px = (x.lies[2] - x.lies[0]) / x.px; // meters in one pixel on the screen
        x.asked.forEach((v, i) => assert.ok(Math.abs(v - x.lies[i]) < 2 * px, `zoom ${zoom}: asked for ${x.asked.map(Math.round)}, lies over ${x.lies.map(Math.round)}`));
      }
    }
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// the map of fronts: read from the Center's text, drawn by the app, and never passed off as newer than it is
const { front } = require('./answers');
const ONLY = o => ({ ov: { alerts: false, afd: false, ...o }, lyr: { trop: false } }), SOUTH = 'HIGHS 1033 4301010\nLOWS 1007 4500950\nCOLD 4300980 4150980 4000980 3850980 3700980\nSTNRY 4300960 4150960 4000960 3850960\n3700960\nWARM WK 4500950 4500900\nOCFNT 4500950 4600960\nTROF 3900930 3700930';
describe('the pictures of the loops on Radar', { concurrency: 3 }, () => {
  for (const [name, o] of [['390 px', {}], ['320 px, Night vision', { width: 320, store: { set: { look: 'night' } } }], ['no map service answers', { weather: { down: () => true } }]]) test(`each loop shows its own drawing, and none is asked for from outside: ${name}`, async () => {
    const a = await app({ tab: 'radar', ...o }), p = a.page, asked = [];
    await p.waitForFunction(() => document.querySelector('#rxThumb img'));
    await p.waitForTimeout(1200);
    p.on('request', r => { if (!r.url().startsWith(site.url)) asked.push(r.url()); });
    await p.click('#rxLoop');
    for (const k of await p.$$eval('#rxLoops [data-k]', l => l.map(b => b.dataset.k))) await p.locator(`#rxLoops [data-k=${k}]`).scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.querySelectorAll('#rxLoops img')].every(i => i.complete && i.naturalWidth === 320));
    const src = await p.$$eval('#rxLoops img', l => l.map(i => i.getAttribute('src')));
    assert.equal(src.length, 7); assert.equal(new Set(src).size, 7);
    assert.deepEqual(asked.filter(u => /tile|radar|nexrad|sat/i.test(u)), [], 'opening the list needs no map picture, so it says nothing about the place');
    await p.click('#rxLoops [data-k=none]');
    assert.equal(await p.getAttribute('#rxThumb img', 'src'), 'loops/none.svg', 'the bar on the map shows the loop that was picked');
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

describe('fronts on the radar map', { concurrency: 3 }, () => {
  test('the text is read in its long and its short form, over the turn of the year, and nothing else counts', () => {
    require('../fronts.js'); const { read, chartFor } = globalThis.FRN, now = Date.parse('2027-01-01T01:00Z');
    const a = read('VALID 123121Z\nHIGHS 1029 6760722 1030\n4041075\nCOLD WK 4690887 4660876\n4620867\nTROF 4600900\n$$\nWARM 4000900 4100900', now);
    assert.equal(new Date(a.t).toISOString(), '2026-12-31T21:00:00.000Z');
    assert.deepEqual(a.c, [{ k: 'H', mb: 1029, p: [67.6, -72.2] }, { k: 'H', mb: 1030, p: [40.4, -107.5] }]);
    assert.deepEqual(a.f, [{ k: 'COLD', p: [[46.9, -88.7], [46.6, -87.6], [46.2, -86.7]] }]);
    const b = read('VALID 010100Z\nLOWS 1008 1075 959 6222\nSTNRY 4078 4078 45101', now);
    assert.deepEqual([b.c, b.f], [[{ k: 'L', mb: 1008, p: [10, -75] }, { k: 'L', mb: 959, p: [62, -22] }], [{ k: 'STNRY', p: [[40, -78], [45, -101]] }]]);
    for (const bad of ['', null, 'COLD 4690887 4660876', 'VALID 010100Z\nHIGHS 1029 6760722', 'VALID 010100Z\nCOLD <img src=x> 9990887', '<html>VALID soon</html>']) assert.equal(read(bad, now), null);
    assert.deepEqual([9, 10, 21, 22].map(h => new Date(chartFor(Date.UTC(2026, 11, 24, h))).toISOString().slice(5, 13)), ['12-24T00', '12-24T12', '12-24T12', '12-25T00']);
  });

  test('they are drawn with their signs on the right side, say their time, and answer a tap', async () => {
    const a = await app({ tab: 'radar', store: ONLY({ fronts: true }), weather: { fronts: { text: front(3, SOUTH) } } }), p = a.page;
    await p.waitForFunction(() => /^Fronts at \d+ [ap]m$|^Fronts at \w+ \d+ [ap]m$/.test(document.getElementById('rxnt').innerText));
    await p.evaluate(() => map.setView([41, -97], 7, { animate: false })); await p.waitForTimeout(400);
    // both fronts run south. Triangles point east, half circles of the stationary front west
    const at = await p.evaluate(() => { const x = lon => map.latLngToLayerPoint([40, lon]).x, mid = (color, n) => { const e = [...document.querySelectorAll('#map path[fill="' + color + '"]')].map(e => e.getBBox()).filter(b => b.width < 30 && b.height > 60); return e.map(b => b.x + b.width / 2); };
      return { cold: x(-98), still: x(-96), blue: mid('#1747d1'), red: mid('#d6202b') }; });
    assert.equal(at.blue.length, 2); assert.equal(at.red.length, 1);
    for (const line of [at.cold, at.still]) assert.ok(at.blue.some(x => x > line + 2 && x < line + 12), JSON.stringify(at));
    assert.ok(at.red[0] < at.still - 2 && at.red[0] > at.still - 12, JSON.stringify(at));
    assert.deepEqual(await p.$$eval('.rxhp span', e => e.map(x => x.innerText.replace(/\s+/g, ' ')).sort()), ['H 30.50', 'L 29.74']);
    const tap = async ll => { const [x, y] = await p.evaluate(ll => { const r = map.getContainer().getBoundingClientRect(), q = map.latLngToContainerPoint(ll); map.closePopup(); return [r.left + q.x, r.top + q.y]; }, ll); await p.mouse.click(x, y); await p.waitForSelector('.leaflet-popup-content'); return p.innerText('.leaflet-popup-content'); };
    await p.evaluate(() => map.setView([41, -97], 6, { animate: false })); await p.waitForTimeout(400);
    assert.match(await tap([41.5, -98]), /Cold front at .*\n.*triangles/); await p.waitForTimeout(400);
    assert.match(await tap([41.5, -96]), /Stationary front at/);
    const key = await p.evaluate(() => { RX.expand(true); return document.getElementById('lkx').textContent; });
    for (const word of ['Cold front', 'Warm front', 'Stationary front', 'Occluded front', 'Trough', 'High pressure', 'Low pressure']) assert.ok(key.includes(word), word);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  const chart = () => [...document.querySelectorAll('#map img')].some(i => /natl_fcst_wx_chart/.test(i.src));
  for (const [name, fronts, says, pic, down] of [
    ['a copy steps in when the first source has none', { text: front(3, SOUTH), nws: false }, /^Fronts at \w+/, false],
    ['a map that should have been replaced is called late', { text: front(9, SOUTH) }, /, late$/, false],
    ['one from yesterday is not shown: the forecast chart is, and it is called one', { text: front(26, SOUTH) }, /^Fronts forecast for /, true],
    ['with no text at all it is the forecast chart too', { nws: false, iem: false }, /^Fronts forecast for /, true],
    ['when that fails as well, the map says so', { nws: false, iem: false }, /^Fronts did not load\s+Try again$/, false, h => h === 'mapservices.weather.noaa.gov'],
  ]) test(name, async () => {
    const a = await app({ tab: 'radar', store: ONLY({ fronts: true }), weather: { fronts, down } }), p = a.page;
    await p.waitForFunction(re => new RegExp(re).test(document.getElementById('rxnt').innerText), says.source);
    await p.waitForTimeout(300); assert.equal(await p.evaluate(chart), pic);
    assert.equal(await p.locator('#map path[stroke="#1747d1"]').count() > 0, /^Fronts at/.test(await p.innerText('#rxnt')));
    if (!/at/.test(says)) assert.match(await p.evaluate(() => document.getElementById('lkx').textContent), down ? /did not load either/ : /where fronts were expected/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

describe('pictures from NOAA that fail or grow old', { concurrency: 2 }, () => {
  test('a picture that did not load is never silent, and Try again gets it', async () => {
    let bad = true; const a = await app({ tab: 'radar', store: ONLY({ alerts: true, spc: true }), weather: { down: h => bad && h === 'mapservices.weather.noaa.gov' } }), p = a.page, note = () => p.innerText('#rxnt');
    await p.waitForFunction(() => /2 layers did not load/.test(document.getElementById('rxnt').innerText));
    assert.match(await p.evaluate(() => document.getElementById('lkx').textContent), /An empty map does not mean that there is nothing/);
    assert.ok(!(await p.evaluate(() => { const c = document.getElementById('rxX').getBoundingClientRect(), n = document.getElementById('rxnt').getBoundingClientRect(); return c.bottom > n.top && c.right > n.left; })), 'the note covers the cross');
    bad = false; await p.click('#rxnt'); assert.match(await note() || 'Trying again', /Trying again/); await p.waitForFunction(() => document.getElementById('rxnt').hidden);
    assert.match(await p.evaluate(() => document.getElementById('lkx').textContent), /Picture from \d+:\d\d/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
  test('it is asked for again when it is old or the map has left it, not on every small drag', async () => {
    const a = await app({ tab: 'radar', store: ONLY({ alerts: true }) }), p = a.page; let n = 0;
    await p.waitForFunction(() => [...document.querySelectorAll('#map img')].some(i => /\/export\?/.test(i.src) && i.style.opacity > 0));
    p.on('request', r => { if (/\/export\?/.test(r.url())) n++; });
    const go = async f => { const was = n; await p.evaluate(f); await p.waitForTimeout(500); return n - was; };
    assert.equal(await go(() => map.panBy([40, 40], { animate: false })), 0, 'a small drag');
    assert.equal(await go(() => map.panBy([300, 0], { animate: false })), 1, 'out of the picture');
    assert.equal(await go(() => RX.keep()), 0, 'still new');
    assert.equal(await go(() => { const t = Date.now; Date.now = () => t() + 301e3; RX.keep(); }), 1, 'over 5 minutes old');
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#map img')].filter(i => /\/export\?/.test(i.src)).length), 1, 'the old one is gone');
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// Open-Meteo counts each point of the map's wind and temperatures as a request
// laid out as the offices send it: lines of up to 66 letters, empty lines between paragraphs, lists with and without them
const AFD = `000\nFXUS63 KTST 242354\nAFDTST\n\nArea Forecast Discussion\nNational Weather Service Testville\n554 PM CST Thu Dec 24 2026\n\n.KEY MESSAGES...\n\n- Dry and very warm conditions are expected for most on\n  Friday.\n- There are low chances for light rain Saturday morning and\n  again Sunday night.\n\n- Strong winds decrease <b id="bad">this</b> evening.\n\n&&\n\n.DISCUSSION...\nIssued at 1258 PM CST Thu Dec 24 2026\n\nSkies remain clear this afternoon, and northwest winds continue\nin the wake of the storm system that passed yesterday.\n\nA shortwave will move into the area early Saturday morning,\nbringing a spotty and light rain mix to the area.\n   \nConfidence is high in above-normal temperatures.\n\n&&\n\n.LONG TERM...\n${'Dry and mild weather goes on through the first week of the year\nwith light winds and some high clouds.\n\n'.repeat(2)}&&\n\n$$`;
describe('the forecaster notes on Radar', { concurrency: 2 }, () => {
  const notes = async (afd, f) => { const a = await app({ tab: 'radar', weather: { afd } }); await a.page.waitForSelector('#rxsum .rxs1'); await a.page.click('.rxgrip'); await a.page.waitForSelector('#rxafd .tsrc'); await f(a.page); assert.deepEqual(a.errors, []); await a.close(); };
  const lines = p => p.evaluate(() => { const d = document.querySelector('.rxmorenote'); if (d) d.open = true; return [...document.querySelectorAll('#rxafd .rxnote, #rxafd .rxmorenote p')].map(e => e.innerText.split('\n')); });
  test('an empty line starts a new paragraph, a list has a line for each item, and the office’s line ends are gone', () => notes(AFD, async p => {
    const mild = 'Dry and mild weather goes on through the first week of the year with light winds and some high clouds.';
    assert.deepEqual(await lines(p), [
      ['Key messages.', '- Dry and very warm conditions are expected for most on Friday.', '- There are low chances for light rain Saturday morning and again Sunday night.'], ['- Strong winds decrease <b id="bad">this</b> evening.'],
      ['Discussion. Issued at 1258 PM CST Thu Dec 24 2026'], ['Skies remain clear this afternoon, and northwest winds continue in the wake of the storm system that passed yesterday.'], ['A shortwave will move into the area early Saturday morning, bringing a spotty and light rain mix to the area.'], ['Confidence is high in above-normal temperatures.'],
      ['Long term. ' + mild], [mild]]);
    assert.equal(await p.locator('#bad').count(), 0);
    // there is room between two paragraphs, in the summary and in the full text
    const gaps = await p.evaluate(() => ['.rxnote', '.rxmorenote p'].map(s => { const [a, b] = [...document.querySelectorAll('#rxafd ' + s)].map(e => e.getBoundingClientRect()); return b.top - a.bottom; }));
    assert.ok(gaps.every(g => g >= 8), String(gaps));
  }));
  test('a long first part is cut at 900 letters, says so, and stands whole in the full discussion', () => notes('x\n\n.SYNOPSIS...\n' + 'Quiet weather goes on.\n\n'.repeat(80) + '&&\n', async p => {
    const n = await p.locator('#rxafd .rxnote').allInnerTexts(), size = n.join('\n\n').length; assert.ok(size > 880 && size < 930, String(size)); assert.ok(n.at(-1).endsWith('…')); assert.ok(n.length > 30);
    assert.equal(await p.locator('#rxafd .rxmorenote p').count(), 80);
  }));
  // the ways offices title a part, all seen in real texts of December 2026
  test('no part is left out, however the office words its title', () => notes(['000\nAFDTST\n\nArea Forecast Discussion',
    '.UPDATE...\nNo changes.\n', '.KEY MESSAGES...Central and eastern plains...\n\n- Strong winds decrease this evening over the hills and the plains.\n', '.DISCUSSION /Through Thursday/...\nWinds decrease.\n', '.SHORT TERM /THROUGH SATURDAY NIGHT/...The low that was\nin the west moves on.\n',
    '.LONG TERM (MON-THU)...24/139 PM.\n\nMild.\n', '.AVIATION /00Z TAFS THROUGH\n06Z SATURDAY/...\nVFR.\nKTST...No wind issues\nexpected.\n', '.MARINE...\nNone.\n', '.PRELIMINARY POINT TEMPS/POPS...\nTestville          62  56  75\nNorth Testville    61  53  75\n',
    '.TST WATCHES/WARNINGS/ADVISORIES...\nNE...None.\nKS...Wind Advisory until\n     6 PM.\n'].join('\n&&\n\n') + '\n$$\n\nDISCUSSION...Tester\n', async p => {
    assert.deepEqual((await lines(p)).map(l => l.join('\n')), ['Key messages. Central and eastern plains...', '- Strong winds decrease this evening over the hills and the plains.',
      'Update. No changes.', 'Discussion (Through Thursday). Winds decrease.', 'Short term (through Saturday night). The low that was in the west moves on.', 'Long term (Mon-Thu). 24/139 PM.', 'Mild.',
      'Aviation (00Z TAFs through 06Z Saturday). VFR.\nKTST...No wind issues expected.', 'Preliminary point temps/pops. Testville 62 56 75\nNorth Testville 61 53 75', 'Watches, warnings and advisories. NE...None.\nKS...Wind Advisory until 6 PM.']);
  }));
});

describe('the map asks for few points', { concurrency: 2 }, () => {
  for (const [name, width, height] of [['a phone', 390, 844], ['a computer', 1440, 900]]) test('on ' + name + ', a drag asks only for the points that are new, and the way back asks for none', async () => {
    const a = await app({ tab: 'radar', width, height, store: { lyr: { wind: true, cloud: false, aq: false, trop: false }, ov: { temps: true } } }), p = a.page;
    let points = 0, asks = [];
    p.on('request', r => { const u = new URL(r.url()), n = (u.searchParams.get('latitude') || '').split(',').length; if (u.host === 'api.open-meteo.com' && n > 1) { points += n; asks.push(/wind_speed_10m/.test(u.search) && /snowfall_sum/.test(u.search)); } });
    await p.waitForSelector('.rxtp', { state: 'attached' }); await p.waitForTimeout(700);
    const labels = () => p.$$eval('.rxtp span', e => e.filter(x => { const r = x.getBoundingClientRect(); return r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight; }).length);
    const drag = async (x, y) => { const was = points; await p.evaluate(([x, y]) => { const s = map.getSize(); map.panBy([s.x * x, s.y * y], { animate: false }); }, [x, y]); await p.waitForTimeout(900); return points - was; };
    assert.ok(await labels() >= 6);
    points = 0; asks = [];
    const there = await drag(.5, 0);
    assert.ok(there > 0 && there <= 30, there + ' new points for half a screen'); assert.deepEqual(asks, [true], 'one request, with wind and temperatures in it');
    assert.equal(await drag(-.5, 0), 0);
    assert.ok(await labels() >= 6);
    await p.evaluate(() => map.setView([31, -97.5], 17, { animate: false })); await p.waitForTimeout(1000);
    assert.equal(await labels(), 1, 'close in, one temperature in the middle');
    assert.equal(await p.evaluate(() => WXL.windAt(map, WD, map.getCenter()).mph.toFixed(1)), '5.0');
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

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

// Stands in for the iPhone app: WXAPP is on, and a pretend phone keeps the background picked for the widgets.
const phone = () => { Object.defineProperty(window, 'WXAPP', { get: () => true, set() {} }); window.ASKED = []; window.KEPT = { look: 'own' }; window.webkit = { messageHandlers: { widget: { postMessage: m => { ASKED.push(m); if (m.look) KEPT = m; return Promise.resolve({ ok: !window.APART, look: KEPT.look, version: KEPT.version || '', sun: KEPT.sun || '', name: KEPT.name || '' }); } } } }; };
test('Settings in the iPhone app picks the background of the widgets, with every theme and version they have', async () => {
  const a = await app(), web = a.page; await web.waitForSelector(shown.today);
  await web.click('#bSet'); assert.equal(await web.isVisible('#wgG'), false, 'the website has no widgets'); await a.close();
  const c = await browser.newContext(); await c.addInitScript(phone);
  const b = await open({ newContext: async () => c }, site.url, {}), p = b.page; await p.waitForSelector(shown.today, { state: 'attached' });
  const say = () => p.textContent('#wgN'), kept = () => p.evaluate(() => KEPT), pick = async (id, v) => { await p.selectOption(id, v); await p.waitForTimeout(60); };
  await p.click('#bSet'); await p.click('#wgG summary');
  assert.match(await say(), /Edit Widget/); assert.equal(await p.isVisible('#wgV'), false); assert.equal(await p.isVisible('#wgS'), false);
  // the same looks and versions as Looks.swift, so a pick always means something to the widgets
  const swift = fs.readFileSync(__dirname + '/../ios/WeatherDXWidget/Looks.swift', 'utf8'), list = s => [...s.matchAll(/"([^"]+)"/g)].map(m => m[1]), keys = list(swift.match(/let KEYS = \[([^\]]*)\]/)[1]);
  const versions = Object.fromEntries([...swift.match(/let VERSIONS[^=]*= \[([\s\S]*?)\]\]/)[0].matchAll(/"(\w+)": \[([^\]]*)\]?/g)].map(m => [m[1], list(m[2])])); versions.fly = ['app', 'original'];
  const values = id => p.$$eval(id + ' option', l => l.map(o => o.value));
  assert.deepEqual((await values('#wgL')).sort(), ['own', ...keys].sort());
  for (const k of keys) { await pick('#wgL', k); assert.deepEqual(await kept(), { look: k }); assert.deepEqual(await values('#wgV'), versions[k] || [], k); assert.equal(await p.isVisible('#wgV'), !!versions[k], k); assert.equal(await p.isVisible('#wgS'), !['sky', 'chart', 'topo', 'sea', 'night'].includes(k), k); }
  await pick('#wgL', 'plains'); await pick('#wgV', 'corn'); await pick('#wgS', 'night');
  assert.deepEqual(await kept(), { look: 'plains', version: 'corn', sun: 'night' }); assert.match(await say(), /Every Weather DX widget/); assert.equal(await p.textContent('#s-wg'), 'Plains');
  await p.evaluate(() => { STG.close(); openSettings(); }); await p.waitForTimeout(60);
  assert.deepEqual(await p.evaluate(() => [$('wgL').value, $('wgV').value, $('wgS').value]), ['plains', 'corn', 'night'], 'what the phone has kept shows again');
  // the place's name has the same choices as Edit Widget, and goes on its own
  const names = [...fs.readFileSync(__dirname + '/../ios/WeatherDXWidget/WeatherDXWidget.swift', 'utf8').match(/enum NameSetting[\s\S]*?\n}/)[0].matchAll(/\.(\w+): "([^"]+)"/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(await p.$$eval('#wgP option', l => l.map(o => [o.value, o.textContent])), [['', 'Picked on each widget'], ...names]); assert.equal(names.length, 3);
  await pick('#wgP', 'city'); assert.deepEqual(await kept(), { look: 'plains', version: 'corn', sun: 'night', name: 'city' }); await pick('#wgL', 'own'); assert.deepEqual(await kept(), { look: 'own', name: 'city' }); await pick('#wgP', 'here'); assert.deepEqual(await kept(), { look: 'own', name: 'here' });
  await p.evaluate(() => { STG.close(); openSettings(); }); await p.waitForTimeout(60); assert.equal(await p.inputValue('#wgP'), 'here'); await pick('#wgP', ''); assert.deepEqual(await kept(), { look: 'own' });
  await p.evaluate(() => { window.APART = true; STG.close(); openSettings(); }); await p.waitForTimeout(60);
  assert.match(await say(), /can't reach its widgets/); assert.equal(await p.isDisabled('#wgL'), true);
  assert.deepEqual(b.errors, []); await b.close();
});

test('units follow Settings', async () => {
  const a = await app({ tab: 'drone', store: { set: { temp: 'C', wind: 'kmh' } } });
  assert.match(await a.page.textContent('#dw'), /8 km\/h/); // 5 mph
  await a.page.click('nav button[data-t=today]');
  assert.match(await a.page.textContent(shown.today), /21°/); // 70 °F
  await a.close();
});

describe('heat rules', { concurrency: 3 }, () => {
  const all = [0, 1, 2, 3, 4, 5, 6], team = (heat, ...ids) => ({ act: { sp: (ids.length ? ids : ['football']).map(id => ({ id, d: all, t: 'any' })), al: [], ...(heat ? { heat: 1 } : {}) } });
  const day = n => new Date(Date.now() - 6 * 36e5 + n * 864e5).toISOString().slice(0, 10), plan = (k = 'football', t = 'Team practice') => ({ plans: [{ id: 'p', t, d: day(1), a: '15:30', b: '18:00', k }] });
  const hot = { now: { temperature_2m: 88, apparent_temperature: 95, dew_point_2m: 74 } }, says = (a, re) => a.page.waitForFunction(s => new RegExp(s, 's').test(document.querySelector('#acts').textContent), re.source);

  test('off until it is turned on: nothing is asked for, then the sheet, the board and the rating follow it', async () => {
    const a = await app({ tab: 'acts', store: team(0), weather: { ...hot, wbgt: 91 } }), asked = [];
    a.page.on('request', r => { if (/gridpoints\/TST\/5,5$/.test(r.url())) asked.push(r.url()); });
    await a.page.waitForSelector('#acts .lnb');
    await a.page.evaluate(() => DO.act('day', W.daily.time.find(t => t > W.current.time.slice(0, 10))));
    assert.doesNotMatch(await a.page.textContent('#acts'), /WBGT/);
    await a.page.click('#acts .lnb[data-id=football]');
    assert.equal(asked.length, 0);
    const sw = a.page.getByRole('switch', { name: /^Heat rules/ });
    assert.equal(await sw.getAttribute('aria-checked'), 'false');
    await sw.click();
    await a.page.waitForFunction(() => /One hour at most. No gear and no conditioning. 20 minutes of breaks.*WBGT 91 at.*meter on the field decides.*Georgia high schools’ rule.*may differ/s.test(document.querySelector('#shtB').textContent));
    assert.equal(asked.length, 1);
    assert.equal(await a.page.evaluate(() => document.activeElement.dataset.k), 'heat', 'the switch keeps the focus');
    assert.match(await a.page.textContent('#shtB .sv1'), /WBGT 91: one hour at most/);
    assert.match(await a.page.textContent('#acts .bgrid'), /WBGT91.*One hour at most, no gear, 20 minutes of breaks/s);
    assert.equal(await a.page.getAttribute('#acts .lnb[data-id=football]', 'data-s'), '2');
    assert.equal(await a.page.evaluate(() => JSON.parse(localStorage.getItem('act')).heat), 1);
    await a.page.evaluate(() => { document.querySelector('#sht').close(); DO.settings(); });
    assert.equal(await a.page.getAttribute('#actHt', 'aria-checked'), 'true');
    await a.page.evaluate(() => document.querySelector('#actHt').click());
    assert.doesNotMatch(await a.page.textContent('#acts'), /WBGT/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('each level starts where the rule says, and holds the rating down', async () => {
    const mild = { now: { temperature_2m: 76, apparent_temperature: 78 } }, a = await app({ tab: 'acts', store: team(1), weather: { ...mild, wbgt: 80 } });
    await says(a, /No heat limits, 3 breaks of 3 minutes/);
    assert.deepEqual(await a.page.evaluate(() => [81.9, 82, 86.9, 87, 89.9, 90, 92, 92.1].map(HEAT._.level)), [0, 1, 1, 2, 2, 3, 3, 4]);
    await a.close();
    for (const [wbgt, bad, word] of [[84, 0, 'Care with hard or long drills'], [88, 1, 'Two hours at most, helmet, shoulder pads and shorts'], [92, 2, 'One hour at most, no gear'], [93, 2, 'No outdoor workouts']]) {
      const b = await app({ tab: 'acts', store: team(1), weather: { ...mild, wbgt } });
      await says(b, new RegExp(word));
      await b.page.evaluate(() => { DO.act('day', W.daily.time.find(t => t > W.current.time.slice(0, 10))); const r = document.querySelector('#actR'); r.value = 13; r.dispatchEvent(new Event('input', { bubbles: true })); });
      assert.equal(await b.page.getAttribute('#acts .lnb[data-id=football]', 'data-s'), String(bad), 'WBGT ' + wbgt);
      await b.close();
    }
  });

  test('a plan reads out warnings, then the worst level of its hours, then the storms that start later', async () => {
    const wbgt = Array(24).fill(80); wbgt[15] = 89; wbgt[16] = 91; wbgt[17] = 88; wbgt[18] = 95; // 6 pm is after practice
    const store = { ...team(1), ...plan() }, a = await app({ tab: 'acts', store, weather: { ...hot, wbgt } });
    await says(a, /Team practice3:30 pm to 6:00 pmWBGT 91\. One hour at most, no gear, 20 minutes of breaks(?!\. )/);
    await a.page.evaluate(d => { const i = W.hourly.time.indexOf(d + 'T16:00'); for (const k of [i, i + 1]) { W.hourly.weather_code[k] = 95; W.hourly.precipitation_probability[k] = 70; } ACT.render(); }, day(1));
    await says(a, /pmWBGT 91\. One hour at most, no gear, 20 minutes of breaks\. Storms after 4pm/);
    await a.close();
    const b = await app({ tab: 'acts', store, weather: { ...hot, wbgt, alerts: [soon('Heat Advisory', -10, 3600)] } });
    await says(b, /6:00 pmHeat Advisory\. WBGT 91\. One hour/);
    await b.close();
    const c = await app({ tab: 'acts', store: { ...team(1), ...plan('soccer') }, weather: { ...hot, wbgt } });
    await says(c, /pmWBGT 91\. One hour at most, 20 minutes of breaks/); // the gear part is football's alone
    await c.close();
  });

  test('with no WBGT it says so and keeps the ordinary limits', async () => {
    const store = { ...team(1), ...plan() };
    for (const [name, weather] of [['the office leaves it out', { wbgt: null }], ['another country', { abroad: true, wbgt: 91 }], ['a value in a unit it does not know', { wbgt: 91, wbgtUnit: 'wmoUnit:other' }], ['the service is down', { wbgt: 91, down: h => h === 'api.weather.gov' }]]) {
      const a = await app({ tab: 'acts', store, weather: { ...hot, ...weather } });
      await says(a, /WBGT is not available here/);
      await says(a, /6:00 pmHot, feels like 95°\. WBGT is not available here/);
      assert.equal(await a.page.evaluate(d => ACT.wxFor(ACT.items(d)[0], d).s, day(1)), 1, name);
      assert.deepEqual(a.errors, [], name);
      await a.close();
    }
  });
});

describe('fields and drives', { concurrency: 3 }, () => {
  const all = [0, 1, 2, 3, 4, 5, 6], spray = { act: { sp: [{ id: 'spray', d: all, t: 'any' }, { id: 'own:Spray herbicide', d: all, t: 'any' }], al: [] } };
  // the day after tomorrow with weather of its own: `base` for every hour, `at` for the hours named; the sun is up from 7 to 18
  const rate = (p, base, at = {}, id = 'spray', hour = 12) => p.evaluate(([base, at, id, hour]) => {
    const h = W.hourly, i = h.time.indexOf(W.daily.time[T + 1] + 'T00:00');
    for (let q = i; q < h.time.length; q++) Object.entries({ wind_speed_10m: 6, wind_gusts_10m: 9, cloud_cover: 60, precipitation_probability: 5, precipitation: 0, weather_code: 1, ...base }).forEach(([n, v]) => { h[n][q] = v; });
    for (const q in at) Object.entries(at[q]).forEach(([n, v]) => { h[n][i + +q] = v; });
    const [s, why] = ACT.rate(id, { w: W, aq: null, l: loc }, i + hour); return s + ' ' + why.map(x => x[1]).join(', ').replace(/\u00a0/g, ' ');
  }, [base, at, id, hour]);

  test('spraying goes by wind, the time of day, rain to come and still air, also under a name of its own', async () => {
    const a = await app({ tab: 'acts', store: spray }), p = a.page;
    await p.waitForSelector(shown.acts, { state: 'attached' });
    for (const id of ['spray', 'own:Spray herbicide']) assert.equal(await rate(p, {}, {}, id), '0 ', id);
    assert.equal(await rate(p, { wind_speed_10m: 2 }), '2 Too still, wind 2 mph');
    assert.equal(await rate(p, { wind_speed_10m: 13 }), '2 Too much wind, 13 mph');
    assert.equal(await rate(p, { wind_gusts_10m: 18 }), '1 Gusts 18 mph');
    assert.equal(await rate(p, {}, {}, 'spray', 7), '2 Too early, wait until 8:00 am');
    assert.equal(await rate(p, {}, {}, 'spray', 8), '0 ');
    assert.equal(await rate(p, {}, {}, 'spray', 15), '0 ');
    assert.equal(await rate(p, {}, {}, 'spray', 16), '2 Too late, stop at 4:00 pm');
    assert.match(await rate(p, {}, { 45: { precipitation_probability: 60, weather_code: 61 } }), /^2 Rain due \w+ 9pm, 60%$/);
    assert.equal(await rate(p, {}, { 61: { precipitation_probability: 60, weather_code: 61 } }), '0 ', 'rain after 49 hours');
    assert.equal(await rate(p, { cloud_cover: 10 }, {}, 'spray', 9), '2 Inversion likely');
    assert.equal(await rate(p, { cloud_cover: 10 }, {}, 'spray', 10), '0 ', '3 hours after sunrise');
    assert.equal(await rate(p, { cloud_cover: 10, wind_speed_10m: 8 }, {}, 'spray', 9), '0 ', 'the wind mixes the air');
    assert.equal(await rate(p, { cloud_cover: null }, {}, 'spray', 9), '1 Inversion not known');
    assert.equal(await rate(p, { wind_speed_10m: null }), '1 Wind is not in this forecast');
    assert.deepEqual(await p.evaluate(() => ['Spray herbicide', 'Spraying the north 80', 'pesticide', 'Spray paint the shed', 'Spray tan', 'Soccer'].map(t => ACT.guess(t))), ['spray', 'spray', 'spray', '', '', 'soccer']);
    // the limits are the person's own to change
    await p.evaluate(() => DO.act('sport', 'spray'));
    assert.match(await p.textContent('#sht'), /Follow your label/);
    await p.click('#sht summary');
    await p.selectOption('#sht [data-spl=hi]', '15');
    assert.equal(await rate(p, { wind_speed_10m: 13 }), '0 ');
    assert.ok(await p.isVisible('#sht [data-spl=hi]'), 'the sheet stays open');
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('the rain gauge adds up what fell, and never what is still to come', async () => {
    // the app opens on Today, and the rain is asked for only once Activities is on the screen
    const a = await app({ width: 320, store: { ...spray, locs: [{ lat: 31.2, lon: -97.4, name: 'North 80', s: 1, near: 'Testville, Texas' }] }, weather: { rain: { hour: .01, ahead: 9, day: .5 } } }), p = a.page, asked = []; p.on('request', r => { if (r.url().includes('/iemre/')) asked.push(r.url()); });
    await p.waitForSelector('.fgt', { state: 'attached' }); await p.waitForTimeout(300); assert.deepEqual(asked, []);
    await p.evaluate(() => { location.hash = 'acts'; });
    await p.waitForFunction(() => document.querySelectorAll('.fgt td').length === 6);
    const [d, m] = await p.evaluate(() => [new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }), new Date().getTime()]);
    const now = Math.min(24, Math.floor((m - Date.parse(d + 'T06:00Z')) / 36e5) + 1), day = now * .01, past = +d.slice(8) - 1;
    const cells = () => p.$$eval('.fgt tbody tr:last-child td', e => e.map(x => +x.textContent));
    assert.deepEqual(await cells(), [.24, 3 + day, past * .5 + day].map(v => +v.toFixed(2)));
    assert.match(await p.textContent('.fgt'), /North 80/);
    await p.fill('[data-fgs]', new Date(Date.parse(d) - 1 * 864e5).toISOString().slice(0, 10));
    await p.waitForFunction(v => +document.querySelector('.fgt tbody tr:last-child td:last-child').textContent === v, +(.5 + day).toFixed(2));
    assert.deepEqual(await p.evaluate(pastEdge), []);
    assert.deepEqual(a.errors, []);
    await a.close();
    // a service that is down is said so, with no number
    const b = await app({ tab: 'acts', store: spray, weather: { down: h => h.startsWith('mesonet') } });
    await b.page.waitForFunction(() => /Did not load/.test(document.querySelector('.fgt')?.textContent || ''));
    assert.doesNotMatch(await b.page.textContent('.fgt tbody'), /\d/);
    await b.close();
  });

  test('two drive times: a line for each on Today, snow and warnings in it, and the next day once it is over', async () => {
    const drives = [{ n: 'To work', t: '07:40', d: 'all' }, { n: 'Pickup', t: '15:15', d: 'all' }], a = await app({ width: 320, store: { drives } }), p = a.page;
    await p.waitForSelector('#drv');
    const line = (time, at = {}, base = {}) => p.evaluate(async ([time, at, base]) => {
      const h = W.hourly, d = W.daily.time[T], i = h.time.indexOf(d + 'T00:00'), o = Date.now;
      for (let q = i; q < i + 48; q++) Object.entries({ temperature_2m: 26, dew_point_2m: 5, precipitation: 0, precipitation_probability: 5, weather_code: 3, visibility: 60000, wind_gusts_10m: 9, ...base, ...(at[q - i] || {}) }).forEach(([n, v]) => { h[n][q] = v; });
      const now = Date.parse(d + 'T' + time + 'Z') - W.utc_offset_seconds * 1e3; Date.now = () => now; renderToday(); Date.now = o;
      return [...document.querySelectorAll('#drv button')].map(b => b.querySelector('.dot').className.slice(4) + ' ' + b.textContent.replace(/\u00a0/g, ' '));
    }, [time, at, base]);
    const snow = { precipitation: .05, precipitation_probability: 80, weather_code: 73 };
    assert.deepEqual(await line('06:00', { 15: snow, 16: snow }), ['s0 To work 7:40 am26°, dry with a clear view.', 's2 Pickup 3:15 pm26°, snow starting, go slow.']);
    assert.match((await line('06:00', { 13: snow, 14: snow, 15: snow }))[1], /snow falling, go slow/);
    assert.match((await line('06:00', { 7: { weather_code: 66, precipitation_probability: 60, precipitation: .02 } }))[0], /freezing rain, go slow/);
    assert.match((await line('09:00'))[0], /To work 7:40 am tomorrow/);
    // the form
    await p.click('#drv button'); await p.fill('#sht [name=n1]', 'School run'); await p.fill('#sht [name=t1]', '14:50'); await p.click('#sht .btn');
    assert.match(await p.textContent('#drv'), /School run 2:50/);
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('drives')).length), 2);
    await p.evaluate(() => { location.hash = 'acts'; }); await p.waitForSelector('#acts.on');
    assert.match(await p.textContent('.ev'), /Edit drive times/);
    assert.deepEqual(await p.evaluate(pastEdge), []);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// the usual forecast service refuses, and the National Weather Service's grid takes its place
describe('the backup forecast', { concurrency: 2 }, () => {
  const line = /^Backup forecast from the National Weather Service, because the usual one did not answer\.$/;
  const backup = p => p.waitForFunction(() => W && BK.on() && !SAVED);
  const word = (coverage, weather, intensity = null) => ({ coverage, weather, intensity });

  test('a new phone: every tab works on it, and what the grid does not have is said to be missing', async () => {
    const a = await app({ width: 320, weather: { limit: true, grid: {} } });
    await backup(a.page);
    assert.match(await a.page.textContent('#off'), line);
    const today = await a.page.textContent('#today');
    assert.match(today, /70°/); assert.match(today, /UV index\s*Unknown\s*Not in this forecast/); assert.match(today, /Pressure\s*Unknown\s*Not in this forecast/);
    assert.ok(await a.page.evaluate(() => W.daily.time.length >= 7 && W.hourly.time.length === W.daily.time.length * 24 && W.hourly.uv_index.every(v => v === null) && W.current.pressure_msl === null));
    for (const tab of TABS) {
      await a.page.evaluate(t => { location.hash = t; }, tab);
      await a.page.waitForSelector(shown[tab], { state: 'attached' });
      await a.page.waitForTimeout(300);
      assert.deepEqual(await a.page.evaluate(pastEdge), [], tab);
    }
    await a.page.evaluate(() => { DO.hours(W.daily.time[T]); $('sht').close(); DO.metric('u'); RX.expand(true); });
    assert.match(await a.page.textContent('#hsBox'), /UV index is not in this forecast/);
    assert.match(await a.page.textContent('#rxdet'), /UV indexUnknown/);
    assert.doesNotMatch(await a.page.textContent('main'), /NaN|undefined|null/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  const cases = [
    ['a calm day', [], /^Use caution.*Wind higher up is not in this forecast/s],
    ['strong wind', [[-6, 30, { windSpeed: 45, windGust: 70 }]], /^Not recommended.*Winds above the limits/s],
    ['a forecast ceiling of 400 ft', [[-6, 30, { skyCover: 100, ceilingHeight: 122 }]], /^Not recommended.*Cloud at about 400 ft leaves no height/s],
    ['a gray sky with no ceiling given', [[-6, 30, { skyCover: 90 }]], /^Use caution.*Wind higher up and cloud height are not in this forecast/s],
    ['no visibility and no gusts', [[-6, 30, { visibility: null, windGust: null }]], /^Use caution.*Wind higher up, gusts and visibility are not in this forecast/s],
    ['a slight chance of thunderstorms', [[-6, 30, { probabilityOfPrecipitation: 20, weather: [word('slight_chance', 'thunderstorms')] }]], /^Use caution.*A thunderstorm is possible/s],
  ];
  for (const [name, hours, says] of cases) test('the drone rating on ' + name, async () => {
    const a = await app({ tab: 'drone', weather: { limit: true, grid: { hours } } });
    await backup(a.page);
    await a.page.waitForFunction(() => /^(?!Checking)./.test(document.querySelector('#dw .status')?.textContent || ''));
    const s = await a.page.textContent('#dw');
    assert.match(s, says); assert.match(s, /No hour is rated good/); assert.doesNotMatch(s, /260 ft|Good to fly/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('the forecasters’ words become the sentence on Today', async () => {
    const a = await app({ weather: { limit: true, grid: {} } });
    await backup(a.page);
    const say = hours => a.page.evaluate(async hours => {
      const g = await NG.load(loc), p = JSON.parse(JSON.stringify(g.p)), h0 = Math.floor(Date.now() / 36e5) * 36e5;
      for (const [a, b, v] of hours) for (const k in v) for (const x of p[k].values) { const q = (Date.parse(x.validTime.split('/')[0]) - h0) / 36e5; if (q >= a && q < b) x.value = v[k]; }
      W = BK.make({ ...g, p }, loc, 'Etc/GMT+6', []); setIdx();
      return { text: wetText().replace(/ (today|tomorrow|overnight)/g, ''), now: W.current.weather_code, codes: [...new Set(W.hourly.weather_code.slice(I, I + 6))] };
    }, hours);
    assert.match((await say([])).text, /^No rain expected/);
    let r = await say([[1, 5, { probabilityOfPrecipitation: 80, weather: [word('likely', 'rain_showers', 'moderate'), word('slight_chance', 'thunderstorms')] }]]);
    assert.match(r.text, /^Rain is likely .*80%\. Thunderstorms are possible too\.$/); assert.ok(r.codes.includes(95));
    r = await say([[0, 5, { probabilityOfPrecipitation: 35, quantitativePrecipitation: 1, weather: [word('chance', 'snow', 'light')] }]]);
    assert.match(r.text, /^There is a 35% chance of snow/); assert.ok(r.now < 4, 'a chance of snow is not snow now');
    r = await say([[0, 5, { probabilityOfPrecipitation: 90, weather: [word('definite', 'freezing_rain', 'light'), word('likely', 'sleet', 'light')] }]]);
    assert.match(r.text, /^Freezing rain is likely to end/); assert.equal(r.now, 66);
    r = await say([[1, 4, { probabilityOfPrecipitation: 60, weather: [word('likely', 'sleet', 'light')] }]]);
    assert.match(r.text, /^Sleet is likely .* Ice on roads and steps\./);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('rain before the grid began, snow on the ground and wind higher up count as unknown in the sports, never as fine', async () => {
    const a = await app({ tab: 'acts', weather: { limit: true, grid: { back: 0 } } });
    await backup(a.page);
    const why = id => a.page.evaluate(id => ACT.rate(id, { w: W, aq: null, l: loc }, I), id);
    for (const [id, says] of [['mtb', 'Earlier rain is not in this forecast'], ['ski', 'Snow depth is not in this forecast'], ['drone', 'Wind higher up is not in this forecast']]) { const [n, r] = await why(id); assert.ok(n >= 1 && r.some(x => x[1] === says), id + ': ' + JSON.stringify(r)); }
    assert.ok((await a.page.evaluate(() => ACT.rate('soccer', { w: W, aq: null, l: loc }, I + 24)))[1].every(x => !/forecast/.test(x[1])));
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('a saved forecast under 3 hours old stays, an older one gives way and is not lost, and the usual service takes over again', async () => {
    const weather = { grid: {} }, a = await app({ weather });
    await a.page.waitForFunction(() => W && !BK.on() && store('fc'));
    weather.limit = true;
    await a.page.evaluate(() => load());
    assert.match(await a.page.textContent('#off'), /^Saved forecast/);
    const age = h => a.page.evaluate(h => { const f = store('fc'); for (const k in f) f[k].t = Date.now() - h * 36e5; store('fc', f); }, h);
    await age(5);
    await a.page.evaluate(() => load());
    assert.match(await a.page.textContent('#off'), line);
    // last night comes from the saved forecast, which is still there, and the backup has a copy of its own
    assert.ok(await a.page.evaluate(() => W.hourly.time[0] < W.daily.time[T] && W.hourly.temperature_2m[0] != null && Object.values(store('fc')).every(x => !x.W.src) && Object.values(store('fcb')).length === 1));
    weather.down = () => true; // no service at all: the newer of the two copies shows, and says what it is
    await a.page.reload();
    await a.page.waitForFunction(() => /^Saved backup forecast from the National Weather Service, downloaded/.test(document.querySelector('#off').textContent));
    weather.down = null; weather.limit = false;
    await a.page.evaluate(() => load());
    assert.deepEqual(await a.page.evaluate(() => [BK.on(), $('off').hidden, store('fcb')]), [false, true, {}]);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('another place while the service is down gets its own backup, and a place outside the US none', async () => {
    const a = await app({ weather: { limit: true, grid: {} } });
    await backup(a.page);
    await a.page.evaluate(() => { W.current.temperature_2m = 1; setLoc({ lat: 41, lon: -97, name: 'Otherville, Kansas' }); });
    await backup(a.page);
    assert.match(await a.page.textContent('#today'), /70°/); assert.equal(await a.page.textContent('#h1'), 'Weather for Otherville, Kansas');
    await a.page.evaluate(() => setLoc({ lat: 48.8, lon: 2.3, name: 'Farville, France' }));
    await a.page.waitForSelector('#today [role=alert]');
    assert.doesNotMatch(await a.page.textContent('#today'), /Weather Service/);
    assert.ok(await a.page.evaluate(() => $('off').hidden));
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('when neither service answers, the message says so', async () => {
    const a = await app({ weather: { limit: true } });
    await a.page.waitForSelector('#today [role=alert]');
    assert.match(await a.page.textContent('#today'), /daily limit.*backup from the National Weather Service did not load either.*Reload forecast/s);
    await a.close();
  });
});

describe('named spots and the drone pin', { concurrency: 2 }, () => {
  const town = p => p.route(/nominatim/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ address: { town: 'Sampleton', state: 'Texas' } }) }));
  const card = p => p.textContent('#dw .status'), rated = p => p.waitForFunction(() => /^(?!Checking)./.test(document.querySelector('#dw .status')?.textContent || ''));
  const drop = (p, lat, lon) => p.evaluate(([lat, lon]) => checkPin(L.latLng(lat, lon)), [lat, lon]), mapUp = p => p.waitForFunction(() => typeof amap !== 'undefined' && !!amap && !!W);

  test('a pin more than a mile away gets its own weather, and one tap or a restart leads back', async () => {
    const a = await app({ tab: 'drone' }), p = a.page, asked = [];
    await town(p); await mapUp(p); await rated(p); assert.match(await card(p), /Good to fly/);
    let go; const held = new Promise(ok => { go = ok; });
    await p.route(/api\.open-meteo\.com\/v1\/forecast.*daily=/, async r => { asked.push(new URL(r.request().url()).searchParams.get('latitude')); await held; await r.fallback(); });
    await p.evaluate(() => document.getElementById('amap').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
    const where = () => p.evaluate(() => [amap.getCenter().lat, amap.getCenter().lng, amap.getZoom(), Math.round(document.getElementById('amap').getBoundingClientRect().top)]), was = await where();
    await drop(p, 40.005, -98.005); await p.waitForTimeout(1100);
    assert.deepEqual(asked, [], 'half a mile away is the same weather'); assert.match(await card(p), /Good to fly/);
    // several taps are one request, and until it is answered no rating is shown
    for (const lat of [40.3, 40.4, 40.5]) { await drop(p, lat, -98); assert.ok(!await p.$('#dw .status'), 'the old rating was shown for the pin'); await p.waitForTimeout(150); }
    await p.waitForFunction(() => loc.lat === 40.5); await p.waitForTimeout(300);
    assert.deepEqual(asked, ['40.500']); assert.ok(!await p.$('#dw .status'));
    go(); await rated(p); await p.waitForFunction(() => loc.name === 'Drone pin, near Sampleton'); await p.waitForTimeout(500);
    assert.deepEqual(await where(), was, 'the map moved');
    assert.match(await p.textContent('#pinbar'), /weather at your drone pin, 35 mi from Testville\..*Back to Testville, Texas/);
    assert.equal(await p.evaluate(() => savedLocs().some(l => /pin/.test(l.name))), false);
    await p.reload(); await p.waitForSelector('#pinbar button'); await mapUp(p);
    assert.deepEqual(await p.evaluate(() => [loc.lat, pin.lat]), [40.5, 40.5]);
    await p.click('#pinbar button'); await p.waitForFunction(() => W && document.querySelector('h1').textContent === 'Weather for Testville, Texas');
    assert.ok(await p.isHidden('#pinbar')); assert.deepEqual(await p.evaluate(() => [loc.lat, pin.lat]), [40, 40]);
    assert.deepEqual(a.errors, []); await a.close();
  });

  test('when the weather at the pin can not load, the card names the other place and is never green', async () => {
    const down = {}, a = await app({ tab: 'drone', weather: { down: h => down.on && h === 'api.open-meteo.com' } }), p = a.page;
    await town(p); await mapUp(p); await rated(p);
    const says = why => p.waitForFunction(w => new RegExp('Use caution.*This weather is for Testville, Texas, 35 mi from the pin.*' + w, 's').test(document.querySelector('#dw .status')?.textContent || ''), why);
    down.on = 1; await drop(p, 40.5, -98); await says('did not load');
    assert.equal(await p.locator('.win i.s0').count(), 0); assert.equal(await p.evaluate(() => pin.lat), 40.5);
    down.on = 0; await p.click('[data-do=pinwx]'); await p.waitForSelector('#pinbar button'); await rated(p); assert.match(await card(p), /Good to fly/);
    await p.click('#pinbar button'); await p.waitForFunction(() => W && loc.lat === 40);
    await a.context.setOffline(true); await p.waitForFunction(() => !navigator.onLine); await drop(p, 40.5, -98.001); await says('You are offline');
    assert.equal(await p.locator('.win i.s0').count(), 0);
    await a.context.setOffline(false); await p.waitForFunction(() => W && loc.lat === 40.5 && !SAVED); assert.deepEqual(a.errors, []); await a.close();
  });

  test('a spot gets a name, joins the saved places, can be renamed, and a plan can use it', async () => {
    const a = await app({ tab: 'drone', store: { locs: [{ lat: 40, lon: -98, name: 'Testville, Texas' }] } }), p = a.page; await town(p); await mapUp(p); await rated(p);
    await drop(p, 40.2, -98); await p.click('#pinrow [data-do="savespot pin"]');
    await p.waitForFunction(() => /Near Sampleton, Texas/.test(document.getElementById('spN').textContent));
    await p.fill('#sht input[name=n]', '  <b>Miller</b>   roof '); await p.click('#sht .btn'); await p.waitForFunction(() => W && loc.s);
    assert.deepEqual(await p.evaluate(() => SPOTS.list()), [{ lat: 40.2, lon: -98, name: '<b>Miller</b> roof', s: 1, near: 'Sampleton, Texas' }]);
    assert.equal(await p.textContent('#locName'), '<b>Miller</b> roof, near Sampleton, Texas'); assert.deepEqual(await p.evaluate(() => [pin.lat, savedLocs().length]), [40.2, 2]);
    await p.evaluate(() => ACT.readAll()); await p.click('nav button[data-t=acts]'); await p.evaluate(() => DO.act('add'));
    await p.fill('.pf [name=t]', 'Roof check'); await p.selectOption('.pf [name=at]', { label: 'Testville, Texas' }); await p.selectOption('.pf [name=at]', { index: 0 }); await p.click('.pf .btn');
    await p.evaluate(() => openSaved()); await p.click('#svl .ren >> nth=0'); await p.fill('#sht input[name=n]', 'North 80'); await p.click('#sht .btn');
    assert.match(await p.textContent('#svl'), /North 80.*near Sampleton, Texas/); assert.equal(await p.textContent('h1'), 'Weather for North 80');
    assert.equal(await p.evaluate(() => store('plans')[0].at.name), 'North 80');
    await p.evaluate(() => sv.close()); await p.reload(); await p.waitForFunction(() => typeof W !== 'undefined' && !!W); assert.equal(await p.textContent('#locName b'), 'North 80');
    assert.deepEqual(a.errors, []); await a.close();
  });

  test('only the same coordinates replace each other, and a named spot is never pushed out or renamed by a search', async () => {
    const spots = Array.from({ length: 18 }, (_, i) => ({ lat: 41 + i / 10, lon: -98, name: 'Field ' + i, s: 1 }));
    const a = await app({ store: { locs: [{ lat: 40, lon: -98, name: 'Testville, Texas' }, ...spots, { lat: 39, lon: -98, name: 'Oldtown, Texas' }] } }), p = a.page;
    await p.waitForFunction(() => typeof W !== 'undefined' && !!W);
    const towns = () => p.evaluate(() => savedLocs().filter(l => !l.s).map(l => l.name + ' ' + l.lat)), pick = l => p.evaluate(l => setLoc(l), l);
    await pick({ lat: 40.05, lon: -98, name: 'Testville, Texas' }); assert.deepEqual(await towns(), ['Testville, Texas 40.05', 'Testville, Texas 40']);
    await pick({ lat: 41.1, lon: -98, name: 'Newtown, Texas' }); assert.equal(await p.evaluate(() => loc.name), 'Field 1');
    assert.equal(await p.evaluate(() => savedLocs().length), 20); assert.equal(await p.evaluate(() => SPOTS.list().length), 18);
    // the phone's own position is never quite the same twice: one entry for the town
    await town(p);
    for (const lat of [38.11, 38.12]) { await p.evaluate(sayWhere, [[[0, [lat, -98, 10]]]]); await p.evaluate(() => { gps(); }); await p.waitForFunction(lat => loc.lat === lat, lat); }
    assert.deepEqual((await towns())[0], 'Sampleton, Texas 38.12'); assert.equal((await towns()).filter(t => /Sampleton/.test(t)).length, 1);
    assert.deepEqual(a.errors, []); await a.close();
  });

  test('a full phone keeps the newest forecasts and says which are missing', async () => {
    const a = await app({ store: { locs: [{ lat: 40, lon: -98, name: 'Testville, Texas' }, ...Array.from({ length: 5 }, (_, i) => ({ lat: 41 + i, lon: -98, name: 'Field ' + i, s: 1 }))] } }), p = a.page;
    await p.waitForFunction(() => typeof W !== 'undefined' && !!W && !!localStorage.fc);
    await p.evaluate(() => { const one = localStorage.fc.length; let n = 0, k = 1e6; for (; k > 500; k = Math.floor(k / 2)) try { for (;;) { localStorage.setItem('z' + n, 'x'.repeat(k)); n++; } } catch {} for (let free = 0; free < one * 2.5 + 3e4;) { n--; free += localStorage['z' + n].length; localStorage.removeItem('z' + n); if (free > one * 4) localStorage.setItem('z' + n, 'x'.repeat(Math.floor(free - one * 2.5 - 3e4))); } });
    await p.evaluate(() => dlAll()); const n = await p.evaluate(() => Object.keys(fcAll()).length);
    assert.ok(n > 1 && n < 6, n + ' forecasts'); assert.match(await p.textContent('#dls'), new RegExp(n + ' of 6 saved\\. This phone has no room'));
    await p.evaluate(() => openSaved()); assert.equal(await p.locator('#svl .r', { hasText: 'this phone is full' }).count(), 6 - n); assert.match(await p.textContent('#svl'), /no room for/);
    assert.ok(await p.evaluate(() => fcAll()[fkey(loc)])); assert.deepEqual(a.errors, []); await a.close();
  });
});

// Everything here is made up: the phone is at 40, -98 (Testville) or far away at 45, -110. Sampleton is the only town the test's map knows
describe('finding where the person is', { concurrency: 4 }, () => {
  const HOME = { lat: 40, lon: -98, name: 'Testville, Texas' }, FAR = [45.12345, -110.54321], ready = p => p.waitForFunction(() => typeof W !== 'undefined' && !!W && !SAVED);
  const name = p => p.textContent('#locName b'), small = p => p.textContent('#locName small'), at = p => p.evaluate(() => [loc.lat, loc.lon]), names = p => p.evaluate(() => savedLocs().map(l => l.name));
  // waits are a tenth as long as for people
  const quick = () => document.addEventListener('DOMContentLoaded', () => { for (const k in WHERE.T) WHERE.T[k] /= 10; });
  const start = async (steps, o = {}) => {
    const a = await app({ ...o, store: { locs: [HOME], ...o.store }, init: `(${sayWhere})(${JSON.stringify([steps, o.geo])});(${quick})();${o.init || ''}` });
    a.asked = []; a.page.on('request', r => a.asked.push(r.url()));
    await a.page.route(/nominatim/, r => o.noTown ? r.abort() : r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ address: { city: 'Sampleton', state: 'Texas' } }) }));
    return a;
  };
  const tap = async p => { await ready(p); await p.click('#bGps'); }, idle = p => p.waitForFunction(() => !WHERE.busy());

  test('it says Locating… until the phone has answered, then where that is and how sure', async () => {
    const a = await start([[1200, [...FAR, 12]]]), p = a.page; await tap(p);
    assert.equal(await name(p), 'Locating…'); assert.equal(await small(p), 'Showing Testville for now'); assert.equal(await p.getAttribute('#bGps', 'aria-busy'), 'true'); assert.equal(await p.textContent('#wsay'), 'Locating…');
    await idle(p); assert.equal(await name(p), 'Sampleton'); assert.equal(await small(p), 'Texas, within 40 ft'); assert.deepEqual(await at(p), FAR); assert.match(await p.textContent('#wsay'), /^Found you: Sampleton, Texas, within 40 ft\.$/);
    assert.equal(await p.evaluate(() => LISTENING()), 0, 'the phone may stop looking'); assert.deepEqual(a.errors, []); await a.close();
  });

  test('a rough first answer is not taken, the exact one after it is', async () => {
    const a = await start([[0, [41, -99, 3000]], [300, [45.1, -110.5, 400]], [600, [...FAR, 9]]]), p = a.page; await tap(p); await idle(p);
    assert.deepEqual(await at(p), FAR); assert.doesNotMatch(await names(p) + '', /approx/); await a.close();
  });

  test('an answer from before a flight never counts, however exact', async () => {
    const a = await start([[0, [41, -99, 5, 3 * 36e5]], [700, [...FAR, 20]]]), p = a.page; await tap(p); await idle(p); assert.deepEqual(await at(p), FAR); await a.close();
    const b = await start([[0, [41, -99, 5, 3 * 36e5]]], { geo: 'ok' }); await tap(b.page); await idle(b.page); assert.deepEqual(await at(b.page), [40, -98]); assert.match(await b.page.textContent('#sht'), /could not be found/); await b.close();
  });

  for (const [why, steps] of [['says nothing', []], ['has no position', [[0, 2], [100, 2]]]]) test(`a phone that ${why}: the app stays where it was, says so and guesses nothing`, async () => {
    const a = await start(steps, { geo: 'ok' }), p = a.page; await tap(p); await p.waitForSelector('#sht[open]');
    assert.equal(await p.textContent('#shtH'), 'Your place could not be found'); assert.match(await p.textContent('#shtB'), /still shows Testville/); assert.deepEqual(await at(p), [40, -98]); assert.equal(await name(p), 'Testville'); assert.deepEqual(await names(p), ['Testville, Texas']);
    assert.deepEqual(a.asked.filter(u => /ipwho|ipapi|geoip/.test(u)), []);
    await p.evaluate(x => { window.STEPS = [[0, [...x, 10]]]; }, FAR); await p.click('#sht [data-do=whereagain]'); await idle(p); assert.deepEqual(await at(p), FAR); assert.deepEqual(a.errors, []); await a.close();
  });

  test('a phone that is silent for its best position is also asked for a quicker one', async () => {
    const a = await start([[0, [...FAR, 60, 0, false]]]), p = a.page; await tap(p); await idle(p); assert.deepEqual(await at(p), FAR); assert.deepEqual(await p.evaluate(() => WATCHED.map(o => o.enableHighAccuracy)), [true, false]); assert.ok(await p.evaluate(() => WATCHED.every(o => o.maximumAge === 0))); await a.close();
  });

  test('not allowed: it says how to allow it, and the app opens its page in Settings', async () => {
    const a = await start([[50, 1]]), p = a.page; await tap(p); await p.waitForSelector('#sht[open]'); assert.equal(await p.textContent('#shtH'), 'Location is off'); assert.equal(await p.locator('#sht [data-do=geoset]').count(), 0); await p.click('#sht [data-do=wheresearch]'); assert.equal(await p.isVisible('#dlg'), true); await a.close();
    const b = await start([[50, 1]], { geo: 'off' }), q = b.page; await tap(q); await q.waitForSelector('#sht[open]'); assert.match(await q.textContent('#shtB'), /open Weather DX, then Location/); await q.click('#sht [data-do=geoset]'); assert.deepEqual(await q.evaluate(() => POSTED), [{ settings: true }]); assert.deepEqual(await at(q), [40, -98]); await b.close();
  });

  test('while iOS asks its question the time stands still', async () => {
    const a = await start([], { geo: 'ask', store: { loc: HOME, me: 0 } }), p = a.page; await ready(p); await p.evaluate(x => { window.STEPS = [[3000, [...x, 10]]]; }, FAR); await p.click('#bGps');
    await p.waitForTimeout(2600); assert.equal(await name(p), 'Locating…', 'longer than it would wait for an answer'); await p.evaluate(() => { WXGEO = 'ok'; dispatchEvent(new Event('wxgeo')); }); await idle(p); assert.deepEqual(await at(p), FAR); await a.close();
  });

  test('Precise Location off: marked approximate, and it says how to turn it on', async () => {
    const a = await start([[0, [...FAR, 4200]]], { geo: 'rough', store: { me: 0 } }), p = a.page; await tap(p); await p.waitForSelector('#sht[open]');
    assert.equal(await p.evaluate(() => loc.name), 'Sampleton, Texas (approx.)'); assert.equal(await p.textContent('#shtH'), 'This is only roughly where you are'); assert.match(await p.textContent('#shtB'), /good to about 2\.7 mi.*turn on Precise Location/); assert.equal(await p.evaluate(() => WATCHED[0].wxPrecise), true, 'the app may ask iOS for the exact place this once');
    await p.evaluate(x => { WXGEO = 'ok'; window.STEPS = [[0, [...x, 8]]]; }, FAR); await p.click('#sht [data-do=whereagain]'); await idle(p); assert.equal(await p.evaluate(() => loc.name), 'Sampleton, Texas'); assert.deepEqual(await names(p), ['Sampleton, Texas', 'Testville, Texas'], 'the rough one is gone from the list'); await a.close();
  });

  test('a place that came from the phone follows it when the app opens, also a guess from an older version', async () => {
    const guess = { lat: 34.1, lon: -118.1, name: 'Oldtown, California (approx.)' };
    for (const [store, list] of [[{ loc: guess, locs: [guess, HOME], gpk: ['34.100,-118.100'] }, ['Sampleton, Texas', 'Testville, Texas']], [{ loc: HOME, me: { k: '40.000,-98.000', t: 1 } }, ['Testville, Texas']]]) {
      const a = await start([[900, [...FAR, 12]]], { store, allow: ['geolocation'] }), p = a.page; await p.waitForFunction(() => WHERE.busy()); assert.equal(await name(p), 'Locating…');
      await idle(p); await p.waitForFunction(() => loc.name === 'Sampleton, Texas'); assert.deepEqual(await at(p), FAR); assert.deepEqual(await names(p), list, 'nobody tapped, so nothing new joins the list'); assert.equal(await p.locator('#sht[open]').count(), 0);
      await ready(p); await p.reload(); await ready(p); assert.deepEqual(await at(p), FAR); assert.deepEqual(a.errors, []); await a.close();
    }
  });

  test('a place picked by hand is never moved, nor asked about', async () => {
    const a = await start([[0, [...FAR, 12]]], { allow: ['geolocation'] }), p = a.page; await ready(p); await p.waitForTimeout(500); assert.deepEqual(await at(p), [40, -98]); assert.equal(await p.evaluate(() => WATCHED.length), 0);
    await p.click('#bGps'); await idle(p); await p.evaluate(l => setLoc(l), HOME); await p.reload(); await ready(p); await p.waitForTimeout(400); assert.deepEqual(await at(p), [40, -98]); assert.equal(await p.evaluate(() => WATCHED.length), 0); await a.close();
    // without permission the website looks only after a tap
    const b = await start([[0, [...FAR, 12]]], { store: { me: { k: '40.000,-98.000', t: Date.now() } } }); await ready(b.page); await b.page.waitForTimeout(400); assert.equal(await b.page.evaluate(() => WATCHED.length), 0); await b.close();
  });

  test('a few steps away nothing changes, and a short way brings the saved forecast along', async () => {
    const me = { k: '40.000,-98.000', t: 1 }, a = await start([[0, [40.0005, -98, 12]]], { store: { me }, allow: ['geolocation'] }), p = a.page; await ready(p); await p.waitForFunction(() => store('me').t > 1); assert.deepEqual(await at(p), [40, -98]);
    await p.evaluate(() => { window.STEPS = [[0, [40.005, -98, 12]]]; return fcSave(loc, { W, AQ: null, KP: null }); }); await p.route(/api\.open-meteo/, r => r.abort()); await p.evaluate(() => { WHERE.auto(); }); await p.waitForFunction(() => loc.lat === 40.005);
    await p.waitForTimeout(900); assert.ok(await p.evaluate(() => !!W && !!SAVED), 'the forecast stays without a connection'); assert.equal(await p.evaluate(() => Object.keys(fcAll()).includes('40.005,-98.000')), true); await a.close();
  });

  test('when the check fails the place says that it is the last known one', async () => {
    const a = await start([[0, 2], [100, 2]], { store: { me: { k: '40.000,-98.000', t: Date.now() } }, allow: ['geolocation'] }), p = a.page; await p.waitForFunction(() => /last known place/.test(document.getElementById('locName').textContent));
    assert.equal(await small(p), 'Texas, last known place'); assert.equal(await p.locator('#sht[open]').count(), 0, 'nobody asked, so nothing opens'); await a.close();
  });

  test('the first time the iPhone app opens it finds the person by itself', async () => {
    const a = await start([], { geo: 'ask', init: 'window.STEPS=[[900,[45.12345,-110.54321,12]]];setTimeout(()=>{WXGEO="ok";dispatchEvent(new Event("wxgeo"))},700)', store: { loc: null, locs: [] } }), p = a.page; await p.waitForFunction(() => loc.lat === 45.12345); assert.equal(await p.evaluate(() => loc.name), 'Sampleton, Texas'); assert.deepEqual(a.errors, []); await a.close();
  });

  test('somebody who picks another place meanwhile keeps it, and without a town it is My location', async () => {
    const a = await start([[1000, [...FAR, 12]]], { noTown: true }), p = a.page; await tap(p); await p.evaluate(() => setLoc({ lat: 41.2, lon: -97.1, name: 'Oldtown, Texas' })); assert.equal(await name(p), 'Oldtown'); await p.waitForTimeout(1400); assert.deepEqual(await at(p), [41.2, -97.1]); assert.equal(await p.evaluate(() => LISTENING()), 0);
    await p.click('#bGps'); await idle(p); assert.equal(await name(p), 'My location'); assert.deepEqual(await at(p), FAR); await a.close();
  });
});

// Saved places, all made up: a town, a named spot, two more towns
describe('deleting saved places', { concurrency: 3 }, () => {
  const TOWN = { lat: 40, lon: -98, name: 'Testville, Texas' }, SPOT = { lat: 40.4, lon: -98.3, name: 'North 80', s: 1, near: 'Sampleton, Texas' }, OLD = { lat: 41.2, lon: -97.1, name: 'Oldtown, Texas' }, LAKE = { lat: 39.1, lon: -96.4, name: 'Fairmount Lake, Texas' };
  const LOCS = [TOWN, SPOT, OLD, LAKE], ready = p => p.waitForFunction(() => typeof W !== 'undefined' && !!W && !SAVED), names = p => p.evaluate(() => savedLocs().map(l => l.name));
  const start = async o => { const a = await app({ ...o, store: { locs: LOCS, ...o?.store } }); await ready(a.page); return a; };
  const list = { res: p => p.click('#locBtn'), svl: p => p.evaluate(() => openSaved()) }, rm = async (p, box, name) => { await p.click(`#${box} .del[aria-label="Delete ${name}"]`); await p.click(`#${box} .svq .btn`); };
  const day = n => new Date(Date.now() - 6 * 36e5 + n * 864e5).toISOString().slice(0, 10);
  // everything the phone keeps, except the settings
  const kept = p => p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));

  for (const [box, width, text] of [['res', 390, 'm'], ['svl', 390, 'm'], ['res', 320, 'xl'], ['svl', 320, 'xl']]) test(`every place in ${box === 'res' ? 'the place list' : 'Saved places'} can be deleted by thumb, ${width} px, text ${text}`, async () => {
    const a = await start({ width, store: { set: { text } } }), p = a.page, axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
    await list[box](p); const B = p.locator(`#${box} .del`); assert.equal(await B.count(), 4, 'also the place on screen');
    const fits = async () => { for (const e of await p.locator(`#${box} button`).all()) { const r = await e.boundingBox(); assert.ok(r.width >= 44 && r.height >= 44 && r.x >= 0 && r.x + r.width <= width, JSON.stringify(r)); } };
    await fits(); await B.nth(1).click(); assert.equal((await names(p)).length, 4, 'one tap only asks'); assert.match(await p.textContent(`#${box} .svq`), /Delete North 80\?.*forecast and warnings are deleted too/); await fits();
    await p.evaluate(axe); assert.deepEqual(await p.evaluate(() => axe.run(document.querySelector('dialog[open]'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }).then(r => r.violations.map(v => v.id))), []);
    await p.click(`#${box} .svq .lk2`); assert.equal((await names(p)).length, 4); assert.equal(await B.count(), 4);
    await rm(p, box, 'North 80'); assert.deepEqual(await names(p), ['Testville, Texas', 'Oldtown, Texas', 'Fairmount Lake, Texas']); assert.doesNotMatch(await p.textContent('#' + box), /North 80/);
    assert.equal(await p.evaluate(() => loc.name), 'Testville, Texas'); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width); assert.deepEqual(a.errors, []); await a.close();
  });

  test('with a keyboard and a screen reader: the question has the focus, then the next place, and the result is said', async () => {
    const a = await start(), p = a.page, at = () => p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent), key = k => p.keyboard.press(k);
    await p.focus('#locBtn'); await key('Enter'); await key('Tab'); await key('Tab'); assert.equal(await at(), 'Delete Testville, Texas'); await key('Tab'); await key('Tab'); assert.equal(await at(), 'Delete North 80');
    await key('Enter'); assert.equal(await at(), 'Delete North 80'); assert.match(await p.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-describedby')).textContent), /^Delete North 80\?/);
    await key('Tab'); assert.equal(await at(), 'Keep North 80'); await key('Enter'); assert.equal(await at(), 'Delete North 80'); assert.equal((await names(p)).length, 4);
    await key('Enter'); await key('Enter'); assert.equal((await names(p)).length, 3); assert.equal(await at(), 'Delete Oldtown, Texas');
    assert.equal(await p.textContent('#dlg .svsay'), 'North 80 is deleted.'); assert.equal(await p.getAttribute('#dlg .svsay', 'role'), 'status'); await a.close();
  });

  test('the place on screen: the next one opens, and the deleted one is not back after a refresh, a late answer or a restart', async () => {
    const a = await start(), p = a.page; let go; const held = new Promise(ok => { go = ok; });
    await p.route(/api\.open-meteo\.com.*latitude=40\.000/, async r => { await held; await r.fallback(); }); await p.evaluate(() => { load(); });
    await list.svl(p); await p.click('#svl .del >> nth=0'); assert.match(await p.textContent('#svl .svq'), /Delete Testville, Texas\?.*The app then shows North 80\./); await p.click('#svl .svq .btn');
    assert.equal(await p.evaluate(() => loc.name), 'North 80'); await ready(p); go(); await p.waitForTimeout(400); await p.evaluate(() => load()); await p.evaluate(() => dlAll());
    assert.deepEqual(await names(p), ['North 80', 'Oldtown, Texas', 'Fairmount Lake, Texas']); assert.doesNotMatch(await kept(p), /Testville|40\.0+,-98\.0+/);
    await p.reload(); await ready(p); assert.equal(await p.textContent('#locName b'), 'North 80'); assert.equal((await names(p)).length, 3); assert.doesNotMatch(await kept(p), /Testville/); assert.deepEqual(a.errors, []); await a.close();
  });

  test('on Radar the map moves on to the next place', async () => {
    const a = await start({ tab: 'radar' }), p = a.page, off = () => p.evaluate(() => { const q = map.latLngToContainerPoint([loc.lat, loc.lon]); return [Math.round(q.x), Math.round(q.y)]; }); await p.waitForFunction(() => typeof map !== 'undefined' && !!map); await p.waitForTimeout(300);
    const was = await off(); await list.svl(p); await rm(p, 'svl', 'Testville, Texas'); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => loc.name), 'North 80'); assert.deepEqual(await off(), was); assert.deepEqual(a.errors, []); await a.close();
  });

  test('the last one left: the app starts over, and the place it shows meanwhile is not saved', async () => {
    const a = await start({ store: { locs: [TOWN] } }), p = a.page; await list.res(p); await p.click('#res .del'); assert.match(await p.textContent('#res .svq'), /The app shows Los Angeles until you pick a place\./); await p.click('#res .svq .btn');
    const empty = async () => { await ready(p); assert.deepEqual(await names(p), []); assert.equal(await p.evaluate(() => loc.name), 'Los Angeles, California'); await p.evaluate(() => { dlg.close(); openSaved(); }); assert.equal(await p.locator('#svl button').count(), 0); assert.match(await p.textContent('#svl'), /^No saved places\. The app shows Los Angeles until you pick one\.$/); assert.doesNotMatch(await kept(p), /Testville/); };
    assert.match(await p.textContent('#res'), /No saved places/); assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Use my location'); await empty(); await p.evaluate(() => load()); await empty(); await p.reload(); await empty();
    await p.evaluate(l => setLoc(l), OLD); await ready(p); assert.deepEqual(await names(p), ['Oldtown, Texas']); assert.deepEqual(a.errors, []); await a.close();
    // the same for a phone that has never picked a place, and for one where an older version had put Los Angeles on the list
    const b = await app({ store: { loc: null } }); await ready(b.page); await b.page.waitForTimeout(500); assert.deepEqual(await names(b.page), []); await b.close();
    const c = await start({ store: { loc: null, locs: [{ lat: 34.0522, lon: -118.2437, name: 'Los Angeles, California' }] } }); await list.svl(c.page); await rm(c.page, 'svl', 'Los Angeles, California'); assert.deepEqual(await names(c.page), []); assert.equal(await c.page.locator('#svl .del').count(), 0); await c.close();
  });

  test('everything that was kept for the place goes with it, and nothing of the others', async () => {
    const t = Date.now(), W0 = { hourly: { time: [] } }, both = v => ({ '41.200,-97.100': v, '39.100,-96.400': v }), near = v => ({ '41.20,-97.10': v, '39.10,-96.40': v });
    const a = await start({ store: { fc: both({ t, W: W0 }), fcb: both({ t, W: W0 }), al: both({ t, list: [] }), pfc: both({ t, w: W0 }), pt: near({ t, z: 'America/Chicago', u: '', g: '' }), stn: near({ t, s: [] }), norm: { '41.2,-97.1|01-20': { h: 1, l: 1 }, '39.1,-96.4|01-20': { h: 1, l: 1 } }, gauge: { open: 0, p: both({ t }) }, gpk: Object.keys(both(1)), me: { k: '41.200,-97.100', t }, fcx: Object.keys(both(1)), plans: [{ id: 'over', t: 'Old plan', d: day(-3), a: '', b: '', rep: '', k: '', at: OLD }] } }), p = a.page;
    await p.evaluate(l => store('pinat', { k: '1,1', back: l }), OLD); await list.svl(p); assert.match(await p.textContent('#svl'), /Oldtown/); await rm(p, 'svl', 'Oldtown, Texas');
    assert.doesNotMatch(await kept(p), /Oldtown|41\.2|97\.1/); const left = await p.evaluate(() => Object.keys(localStorage).filter(k => /39\.10?0?,-96\.40?0?/.test(localStorage[k])));
    for (const k of ['fc', 'al', 'pfc', 'pt', 'stn', 'norm', 'gauge', 'gpk']) assert.ok(left.includes(k), k + ' of another place is gone'); assert.deepEqual(a.errors, []); await a.close();
  });

  test('a plan there stays, with its forecast and warnings, and takes the last of the place with it when it is deleted', async () => {
    const asked = [], plan = { id: 'p1', t: 'Fence work', d: day(0), a: '00:00', b: '23:59', rep: '', k: 'hike', at: SPOT }, hour = n => new Date(Date.now() + n * 36e5).toISOString();
    const a = await start({ tab: 'acts', store: { plans: [plan] }, weather: { alerts: [{ event: 'Winter Storm Warning', status: 'Actual', onset: hour(-2), ends: hour(30), headline: 'Test', description: 'Test', instruction: '' }] } }), p = a.page; a.context.on('request', r => asked.push(r.url()));
    await list.svl(p); await p.click('#svl .del >> nth=1'); assert.match(await p.textContent('#svl .svq'), /The plan there stays, with its own forecast\./); await p.click('#svl .svq .btn'); assert.equal((await names(p)).length, 3); await p.evaluate(() => sv.close());
    await p.evaluate(() => store('al', {})); await p.reload(); await ready(p); await p.waitForFunction(() => /Fence work[^]*North 80[^]*Winter Storm Warning/.test(document.getElementById('acts').textContent)); assert.ok(asked.some(u => /alerts.*40\.400,-98\.300/.test(u)), 'its warnings are looked up'); assert.doesNotMatch(await p.textContent('#acts'), /warnings there were not checked/);
    await p.evaluate(() => DO.act('del', 'p1')); assert.doesNotMatch(await kept(p), /North 80|40\.40?0?,-98\.30?0?/); assert.deepEqual(a.errors, []); await a.close();
  });

  test('from the Drone tab, a place from the phone’s location, the pin and its way back, during a download, and with no signal', async () => {
    const a = await start({ tab: 'drone' }), p = a.page; await p.route(/nominatim/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ address: { town: 'Sampleton', state: 'Texas' } }) }));
    await p.evaluate(sayWhere, [[[0, [38.11111, -98, 10]]]]); await p.evaluate(() => { gps(); }); await p.waitForFunction(() => loc.name === 'Sampleton, Texas'); await ready(p);
    await list.res(p); await rm(p, 'res', 'Sampleton, Texas'); assert.doesNotMatch(await kept(p), /38\.11/); await p.evaluate(() => dlg.close()); assert.equal(await p.evaluate(() => loc.name), 'Testville, Texas');
    // the pin moves the app; the place it came from is deleted, so there is no way back to it
    await p.waitForFunction(() => typeof amap !== 'undefined' && !!amap && !!W); await p.evaluate(() => checkPin(L.latLng(40.5, -98))); await p.waitForSelector('#pinbar button'); await list.svl(p); await rm(p, 'svl', 'Testville, Texas');
    assert.equal(await p.locator('#pinbar button').count(), 0); assert.doesNotMatch(await kept(p), /Testville/); assert.match(await p.textContent('#svl .sv'), /^Drone pin.*not one of your saved places/); await p.click('#svl .del >> nth=0'); await p.click('#svl .svq .btn'); assert.equal(await p.evaluate(() => loc.name), 'North 80'); await p.evaluate(() => sv.close());
    // Rename leads to Delete as well
    await p.waitForFunction(() => /North 80/.test(document.getElementById('pinrow').textContent)); await p.click('#pinrow [data-do="savespot pin"]'); await p.click('#sht [data-do=delspot]'); assert.match(await p.textContent('#svl .svq'), /Delete North 80\?/); await p.click('#svl .svq .btn'); assert.deepEqual(await names(p), ['Oldtown, Texas', 'Fairmount Lake, Texas']); await ready(p);
    // deleted while the forecasts are being downloaded
    let go; const held = new Promise(ok => { go = ok; }); await p.route(/api\.open-meteo\.com.*latitude=39\.100/, async r => { await held; await r.fallback(); }); const dl = p.evaluate(() => dlAll()); await p.waitForFunction(() => /2 of 2/.test(document.getElementById('dls').textContent)); await rm(p, 'svl', 'Fairmount Lake, Texas'); go(); await dl;
    assert.match(await p.textContent('#dls'), /^Saved\./); assert.doesNotMatch(await kept(p), /Fairmount|39\.1/);
    await a.context.setOffline(true); await p.waitForFunction(() => !navigator.onLine); await rm(p, 'svl', 'Oldtown, Texas'); assert.deepEqual(await names(p), []); await a.context.setOffline(false); await ready(p); assert.deepEqual(await names(p), []); assert.deepEqual(a.errors, []); await a.close();
  });

  test('the names of places and plans never leave the phone, and coordinates are rounded except for the airspace at the pin', async () => {
    const A = { lat: 40.1234567, lon: -98.7654321, name: 'Zebrafinch pasture', s: 1, near: 'Sampleton, Texas' }, B = { lat: 41.2345678, lon: -97.3456789, name: 'Quokka ridge', s: 1 }, sent = [];
    const a = await start({ store: { loc: A, locs: [A, B], act: { sp: [{ id: 'spray', d: [0, 1, 2, 3, 4, 5, 6], t: 'any' }], al: [], heat: 1 }, gauge: { open: 1 }, plans: [{ id: 'p1', t: 'Wombat meeting', d: day(1), a: '10:00', b: '11:00', rep: '', k: '', at: B }] }, weather: { grid: {}, obs: { layers: [['CLR', null]] }, rain: { hour: 0, ahead: 0, day: 0 } } }), p = a.page;
    a.context.on('request', r => { if (!r.url().startsWith(site.url)) sent.push([r.url(), r.postData() || '', JSON.stringify(r.headers())].map(decodeURIComponent)); }); await p.reload(); await ready(p);
    for (const t of TABS) { await p.evaluate(t => { location.hash = t; }, t); await p.waitForTimeout(1500); } await p.evaluate(() => dlAll());
    assert.ok(sent.length > 40 && sent.some(([u]) => /latitude=41\.235&longitude=-97\.346/.test(u)));
    for (const [u, ...x] of sent) { assert.doesNotMatch(u + x.join(), /zebra|quokka|wombat|sampleton/i, u); if (!/arcgis\.com/.test(new URL(u).host)) assert.doesNotMatch(u, /40\.12345|98\.76543|41\.23456|97\.34567/, u); }
    assert.deepEqual(await p.evaluate(async () => [document.cookie, location.search, Object.keys(sessionStorage).length, (await caches.keys()).length]), ['', '', 0, 0]); assert.deepEqual(a.errors, []); await a.close();
  });
});

// the drone's good hours, read off a made-up day: tomorrow, so that the real clock is always before it. cur is the weather right now, hours is [from hour, to hour, {values}], counted from that day's midnight
describe('the drone’s good hours', { concurrency: 3 }, () => {
  const show = (p, time, o = {}) => p.evaluate(([time, { cur = {}, hours = [], sun = ['07:26', '18:04'], set = {} }]) => {
    window.H0 ||= structuredClone([W.hourly, W.current]); [W.hourly, W.current] = structuredClone(H0); Object.assign(W.current, cur);
    const h = W.hourly, D = W.daily, d = D.time[D.time.indexOf(W.current.time.slice(0, 10)) + 1], i0 = h.time.indexOf(d + 'T00:00');
    D.time.forEach((t, j) => { const n = new Date(Date.parse(t) + 864e5).toISOString().slice(0, 10); D.sunrise[j] = t + 'T' + sun[0]; D.sunset[j] = sun[1] === '24:00' ? n + 'T00:00' : t + 'T' + sun[1]; });
    const min = t => +t.slice(11, 13) * 60 + +t.slice(14, 16);
    h.time.forEach((t, k) => { h.is_day[k] = sun[1] === '24:00' || min(t) >= min('0000-00-00T' + sun[0]) && min(t) < min('0000-00-00T' + sun[1]) ? 1 : 0; });
    for (const [a, b, v] of hours) for (let k = i0 + a; k < i0 + b; k++) for (const x in v) h[x][k] = v[x];
    W.current.time = d + 'T' + time; setIdx(); SET = { ...SDEF, ...set }; ACT.render(); renderDrone();
    const q = s => (document.querySelector(s)?.textContent || '').replace(/\u00a0/g, ' ');
    return { head: q('#dw h2'), note: q('.dwl'), card: q('#dw .status'), acts: q('#acts .av'), faded: document.querySelectorAll('.win .n').length };
  }, [time, o]);
  const gusts = { wind_gusts_10m: 45 }, rain = { precipitation_probability: 80, precipitation: .05, weather_code: 61 };
  const act = { act: { sp: [{ id: 'drone', d: [0, 1, 2, 3, 4, 5, 6], t: 'any' }], al: [] } };

  test('the heading names the day, ends at sunset to the minute, and says why there is none', async () => {
    const a = await app({ tab: 'drone', store: act });
    await a.page.waitForSelector(shown.drone);
    await a.page.waitForFunction(() => TFR.state() === 'ok' && AIRS.st !== 'wait');
    const is = async (time, o, want) => assert.equal((await show(a.page, time, o)).head, want, time);
    await is('14:20', {}, 'Next good window: now to 6:04 pm');
    await is('14:20', { hours: [[17, 20, gusts]] }, 'Next good window: now to 5pm');
    await is('14:20', { cur: gusts, hours: [[14, 16, gusts]] }, 'Next good window: 4pm to 6:04 pm');
    await is('13:00', { cur: gusts, hours: [[13, 32, gusts], [37, 40, gusts]] }, 'Next good window: tomorrow, 8am to 1pm');
    await is('18:20', {}, 'Next good window: tomorrow, 7:26 am to 6:04 pm');
    await is('00:30', {}, 'Next good window: 7:26 am to 6:04 pm');
    await is('23:30', { set: { clock: '24' } }, 'Next good window: tomorrow, 07:26 to 18:04');
    await is('11:00', { cur: gusts, hours: [[11, 40, gusts]] }, 'No good daylight window in the next 24 hours, because of wind');
    await is('11:00', { cur: rain, hours: [[11, 40, rain], [15, 18, { ...gusts, precipitation_probability: 5, precipitation: 0, weather_code: 1 }]] }, 'No good daylight window in the next 24 hours, mostly because of rain');
    await is('14:00', { sun: ['00:00', '24:00'] }, 'Next good window: now, for the next 24 hours');
    await is('14:00', { sun: ['00:00', '24:00'], hours: [[27, 40, rain]] }, 'Next good window: now to 3am tomorrow');
    await is('14:00', { sun: ['00:00', '00:00'] }, 'No daylight in the next 24 hours');
    assert.equal((await show(a.page, '14:20')).faded, 13); // the night hours stay in the strip, faded
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('with Fly after sunset on, a window runs through the night and says what the dark hours ask for', async () => {
    const a = await app({ tab: 'drone', store: act });
    await a.page.waitForSelector(shown.drone);
    await a.page.click('#bSet');
    await a.page.click('#dgrp summary');
    await a.page.click('#dgrp label:has([name=dusk][value=on])');
    assert.equal(await a.page.evaluate(() => JSON.parse(localStorage.getItem('set')).dusk), 'on');
    assert.match(await a.page.textContent('#s-drone'), /after sunset too/);
    await a.page.evaluate(() => document.querySelector('#stg').close());
    const set = { dusk: 'on' }, r = await show(a.page, '14:20', { set, hours: [[27, 40, rain]] });
    assert.equal(r.head, 'Next good window: now to 3am tomorrow');
    assert.equal(r.note, 'You need a flashing light, seen from 3 miles away, from 6:04 pm on. You also need night training from 6:34 pm on.');
    assert.equal((await show(a.page, '14:20', { set })).note, 'You need a flashing light, seen from 3 miles away, from 6:04 pm to 7:26 am. You also need night training from 6:34 pm to 6:56 am.');
    assert.equal((await show(a.page, '14:20')).note, '');
    assert.match((await show(a.page, '18:20')).card, /In twilight you need a flashing light/);
    assert.match((await show(a.page, '05:30')).card, /At night you need night training and a flashing light/);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('Activities gives the same hours for a drone, and says when a flight runs into the dark', async () => {
    const a = await app({ tab: 'acts', store: act });
    await a.page.waitForSelector(shown.acts, { state: 'attached' });
    // here the clock moves too: Activities leaves out the hours that are over
    const show2 = async (time, o) => { const day = await a.page.evaluate(() => { window.DAY1 ||= W.daily.time[W.daily.time.indexOf(W.current.time.slice(0, 10)) + 1]; return DAY1; });
      await a.page.clock.setFixedTime(Date.parse(day + 'T' + time + 'Z') + 6 * 36e5); await a.page.evaluate(() => { TFR.state = () => 'ok'; return DGR.load(loc, 1); }); return show(a.page, time, o); };
    assert.equal((await show2('10:00')).acts, 'Drone flying: best 10am to 6:04 pm');
    assert.equal((await show2('06:10')).acts, 'Drone flying: best 7:26 am to 6:04 pm');
    assert.equal((await show2('18:30')).acts, 'Your sports are done for today');
    assert.equal((await show2('10:00', { hours: [[12, 24, rain]] })).acts, 'Drone flying: best 10am to 12pm');
    assert.equal((await show2('10:00', { set: { dusk: 'on' } })).acts, 'Drone flying: good all day');
    await show2('10:00');
    const say = (m0, m1) => a.page.evaluate(([m0, m1]) => DWIN.plan(W, W.current.time.slice(0, 10), m0, m1).replace(/\u00a0/g, ' '), [m0, m1]);
    assert.deepEqual([await say(600, 660), await say(1050, 1110), await say(420, 480), await say(1200, 1260)], ['', 'Goes on after sunset at 6:04 pm', 'Starts before sunrise at 7:26 am', '']);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('rain is a no: the word that falls and its chance, the worst reason first', async () => {
    const a = await app({ tab: 'drone' });
    await a.page.waitForSelector(shown.drone);
    const r = await a.page.evaluate(() => { const ok = { ws: 5, g: 8, w120: 10, vis: 10, precip: 0, pop: 0, temp: 70, dew: 50, lowC: 0, day: 1 }, f = x => { const r = fly({ ...ok, ...x }, LIMS.mid); return r.st + ' ' + (r.why[0] || ''); };
      return [f({ pop: 80, code: 61 }), f({ pop: 65, code: 73 }), f({ pop: 30, code: 3 }), f({ pop: 29, code: 3 }), f({ pop: 45, code: 53, precip: .02 }), f({ pop: 15, code: 61, precip: .02 }), f({ pop: 20, code: 51, precip: .004 }), f({ pop: null, code: 61, precip: .02 }), f({ now: 51, pop: 20 }), f({ pop: 70, code: 95 }), f({ pop: 65, code: 56 }), f({ g: 25, pop: 80, code: 61 }), f({ few: 500, base: 1e6, ws: 40 })]; });
    assert.deepEqual(r, ['2 Rain likely, 80%', '2 Snow likely, 65%', '1 Chance of rain, 30%', '0 ', '1 Chance of drizzle, 45%', '1 Rain is possible, 15%', '0 ', '2 Rain likely', '2 Drizzle is falling now', '2 Thunderstorms likely, 70%', '2 Freezing drizzle ices up propellers, 65% chance', '2 Rain likely, 80%', '2 Winds above the limits for your drone']);
    assert.deepEqual(a.errors, []);
    await a.close();
  });
});

// what the app showed for one flight, kept on the device
describe('the flight record', { concurrency: 2 }, () => {
  test('it keeps the rating, the airspace and the ticks with what the person adds, and makes a PDF', async () => {
    const a = await app({ tab: 'drone', weather: { sun: [0, 24], air: { cls: 'D', ceiling: 100 }, obs: { layers: [['OVC', 3000]], vis: 10 } } }), p = a.page;
    await p.waitForFunction(() => /FAA approval needed/.test(document.querySelector('#dw .status')?.textContent || ''));
    await p.evaluate(() => { document.querySelector('.chkd').open = true; }); await p.check('#chk [name=wx]');
    await p.click('#recNew');
    await p.fill('.recf [name=job]', '<img src=x onerror=window.bad=1> Roof'); await p.fill('.recf [name=auth]', 'TEST-1'); await p.fill('.recf [name=notes]', 'One\nTwo é');
    await p.click('.recf .btn');
    await p.waitForSelector('.recr');
    const r = await p.evaluate(() => { const x = REC.list()[0], d = REC.pdf(x); return { n: REC.list().length, text: REC.text(x), pdf: d.slice(0, 8), end: d.slice(-5), xref: d.startsWith('xref', +d.match(/startxref\n(\d+)/)[1]), ascii: /^[\x00-\x7f]*$/.test(d), bad: window.bad, imgs: document.querySelectorAll('#sht img').length }; });
    assert.match(r.text, /Rating: FAA approval needed/); assert.match(r.text, /FAA approval number: TEST-1/); assert.match(r.text, /ceiling 3,000 ft/); assert.match(r.text, /Ticked: 1 of 18/); assert.match(r.text, /Not measured at the site/);
    assert.deepEqual([r.n, r.pdf, r.end, r.xref, r.ascii, r.bad, r.imgs], [1, '%PDF-1.4', '%%EOF', true, true, undefined, 0]);
    // it takes two taps to remove one
    await p.click('#sht [data-k=d]'); assert.equal(await p.evaluate(() => REC.list().length), 1);
    await p.click('#sht [data-k=d]'); assert.equal(await p.evaluate(() => REC.list().length), 0);
    assert.deepEqual(a.errors, []);
    await a.close();
  });

  test('what was not checked is said in it', async () => {
    const a = await app({ tab: 'drone', weather: { down: h => /weather\.gov|vercel|arcgis/.test(h) } }), p = a.page;
    await p.waitForFunction(() => /could not be checked/.test(document.querySelector('#dw .status')?.textContent || ''));
    await p.click('#recNew'); await p.click('.recf .btn'); await p.waitForSelector('.recr');
    const t = await p.evaluate(() => REC.text(REC.list()[0]));
    assert.match(t, /Airspace: .*could not be checked/i); assert.match(t, /The FAA list was not complete/); assert.match(t, /Weather warnings: Could not be checked/); assert.match(t, /Nearest airport: No reading/);
    await a.close();
  });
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
