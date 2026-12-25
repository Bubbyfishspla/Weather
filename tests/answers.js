// Made-up answers in the shape each service uses, so the tests need no internet and always see the same weather.
const HOUR = 36e5, OFFSET = -6 * HOUR; // the test place is on Central standard time all year
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

// a calm, mild day: every value the drone rating looks at is well inside the limits
const CALM = { temperature_2m: 70, apparent_temperature: 69, dew_point_2m: 50, relative_humidity_2m: 49, wind_speed_10m: 5, wind_gusts_10m: 8, wind_speed_80m: 8, wind_speed_120m: 10, wind_direction_10m: 190,
  visibility: 52800, precipitation: 0, precipitation_probability: 5, cloud_cover: 20, cloud_cover_low: 0, weather_code: 1, is_day: 1, uv_index: 4, pressure_msl: 1018, snowfall: 0, snow_depth: 0 };
const DAILY = { temperature_2m_max: 78, temperature_2m_min: 55, precipitation_probability_max: 10, weather_code: 1, daylight_duration: 36000 };

// one flight restriction, hundreds of miles from the test place: an empty list would count as a list that did not load
const FAR = { id: '6/0001', type: 'SECURITY', name: 'Test Area', rule: 'uas', a: [{ g: [[31.5, -99], [31.5, -98.8], [31.7, -98.8], [31.7, -99], [31.5, -99]], t: [], lo: 'SFC', hi: '400 ft above ground' }] };

function forecast(q, w) {
  const now = Date.now(), v = { ...CALM, ...w.now }, past = +(q.get('past_days') || 0), days = past + +(q.get('forecast_days') || 7);
  const midnight = Math.floor((now + OFFSET) / 864e5) * 864e5 - past * 864e5, unix = q.get('timeformat') === 'unixtime', at = ms => unix ? (ms - OFFSET) / 1e3 : new Date(ms).toISOString().slice(0, 16);
  const list = (k, n, f) => (q.get(k) || '').split(',').filter(Boolean).reduce((o, x) => (o[x] = Array.from({ length: n }, (_, i) => f(x, i)), o), {});
  const o = { latitude: +q.get('latitude'), longitude: +q.get('longitude'), utc_offset_seconds: OFFSET / 1e3, timezone: 'America/Chicago' };
  o.current = { time: at(Math.floor((now + OFFSET) / 9e5) * 9e5) };
  for (const x of (q.get('current') || '').split(',')) o.current[x] = x in { ...w.now, ...w.current } ? { ...w.now, ...w.current }[x] : v[x] ?? 0; // null: the service left it out
  o.current_units = { visibility: 'ft' }; o.hourly_units = { visibility: 'ft', snow_depth: 'ft' };
  o.hourly = { time: Array.from({ length: days * 24 }, (_, i) => at(midnight + i * HOUR)), ...list('hourly', days * 24, x => v[x] ?? null) };
  o.daily = { time: Array.from({ length: days }, (_, i) => unix ? at(midnight + i * 864e5) : at(midnight + i * 864e5).slice(0, 10)),
    ...list('daily', days, (x, i) => x === 'sunrise' ? at(midnight + i * 864e5 + (w.sun || [7, 18])[0] * HOUR) : x === 'sunset' ? at(midnight + i * 864e5 + (w.sun || [7, 18])[1] * HOUR) : DAILY[x] ?? null) };
  return o;
}

// the closest airport's own instruments: { layers: [['OVC', feet]], vis: miles, age: minutes, raw: the line it sent }. quick: a newer 5 minute reading in the same shape, which has no raw line
const reading = o => ({ properties: { rawMessage: o.raw || '', timestamp: new Date(Date.now() - (o.age ?? 20) * 6e4).toISOString(), cloudLayers: o.layers.map(([amount, ft]) => ({ amount, base: { value: ft == null ? null : ft / 3.28084 } })), visibility: { value: o.vis === null ? null : (o.vis ?? 10) * 1609.34 } } });

// the National Weather Service's hourly grid, as far as heat rules read it: w.wbgt is the wet bulb globe temperature in °F, one number or one for each hour of the day; null: the office leaves it out
function heatGrid(w) {
  const t0 = Math.floor((Date.now() + OFFSET) / 864e5) * 864e5 - OFFSET, t = h => new Date(t0 + h * HOUR).toISOString().slice(0, 19) + '+00:00', C = f => (f - 32) * 5 / 9;
  return { properties: { updateTime: new Date().toISOString(), temperature: { uom: 'wmoUnit:degC', values: [{ validTime: t(0) + '/P7D', value: 30 }] },
    wetBulbGlobeTemperature: { uom: w.wbgtUnit || 'wmoUnit:degC', values: w.wbgt === null ? [] : Array.from({ length: 168 }, (_, h) => ({ validTime: t(h) + '/PT1H', value: C(Array.isArray(w.wbgt) ? w.wbgt[h % 24] : w.wbgt) })) } } };
}

// the National Weather Service's hourly grid, in its own units, for a mild day (70°F, wind 5 mph). `hours` are changes: [from, to, {values}], counted from this hour
const GRID = { temperature: ['degC', 21.111], dewpoint: ['degC', 10], apparentTemperature: ['degC', 21.111], relativeHumidity: ['percent', 49], skyCover: ['percent', 15], windSpeed: ['km_h-1', 8.047], windGust: ['km_h-1', 12.875], windDirection: ['degree_(angle)', 190], probabilityOfPrecipitation: ['percent', 5], quantitativePrecipitation: ['mm', 0], snowfallAmount: ['mm', 0], visibility: ['m', 16093.44], ceilingHeight: ['m', null], weather: ['', [{ coverage: null, weather: null, intensity: null }]] };
function grid(g) {
  const back = g.back ?? 6, t0 = Math.floor(Date.now() / HOUR) * HOUR, n = back + (g.ahead ?? 175), p = { updateTime: new Date(Date.now() - (g.made ?? 2) * HOUR).toISOString() };
  for (const k in GRID) p[k] = { uom: 'wmoUnit:' + GRID[k][0], values: Array.from({ length: n }, (_, i) => { const q = i - back, x = (g.hours || []).filter(([a, b, v]) => q >= a && q < b && k in v).pop(); return { validTime: new Date(t0 + q * HOUR).toISOString().slice(0, 19) + '+00:00/PT1H', value: x ? x[2][k] : GRID[k][1] }; }) };
  return { properties: p };
}

// the Weather Prediction Center's coded map of fronts: w.fronts is { text, nws: false (the first source has none), iem: false (nor has the second) }. front(hours ago, lines) writes one
const front = (ago, lines) => { const d = new Date(Math.round((Date.now() - ago * HOUR) / HOUR) * HOUR).toISOString(); return `ASUS02 KWBC 240900\nCODSUS\n\nCODED SURFACE FRONTAL POSITIONS\nNWS WEATHER PREDICTION CENTER COLLEGE PARK MD\n555 AM EST THU DEC 24 2026\n\nVALID ${d.slice(5, 7)}${d.slice(8, 10)}${d.slice(11, 13)}Z\n${lines}\n\n$$\n`; };

// `w` is what one test asks for: { fronts: see above,  now: {values}, current: {values that only "now" has}, alerts: [..], down: host => true, obs: an airport reading, air: { cls, ceiling } at the pin, tfr: [..], sun: [rise, set] in hours, limit: the usual forecast service refuses, grid: { hours, back, ahead, made } for the backup forecast, wbgt: the heat level, rain: { hour, ahead, day } for the rain gauge }
async function answer(route, w) {
  const u = new URL(route.request().url()), h = u.host, head = { 'access-control-allow-origin': '*' };
  const json = (o, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: head, body: JSON.stringify(o) });
  if (w.down && w.down(h)) return route.abort('connectionfailed');
  if (h === 'api.open-meteo.com' && w.limit) return json({ error: true, reason: 'Daily API request limit exceeded. Please try again tomorrow.' }, 429);
  if (h === 'api.open-meteo.com') {
    const n = (u.searchParams.get('latitude') || '').split(',').length, o = forecast(u.searchParams, w);
    if (u.searchParams.get('minutely_15')) { const t = Math.floor(Date.now() / 9e5) * 900; o.minutely_15 = { time: Array.from({ length: 8 }, (_, i) => t + i * 900), precipitation: Array(8).fill((w.now?.precipitation || 0) / 4) }; }
    return json(n > 1 ? Array.from({ length: n }, () => o) : o);
  }
  // the rain that fell: w.rain is { hour: inches in each hour that is over, ahead: inches in each hour to come, day: inches on each day before today }
  if (h === 'mesonet.agron.iastate.edu' && u.pathname.startsWith('/iemre/') && w.rain) {
    const [, , kind, a, b] = u.pathname.split('/'), r = w.rain, t0 = Date.parse(a + 'T06:00Z'), days = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1, stamp = t => new Date(t).toISOString().slice(0, 16) + 'Z';
    if (kind === 'hourly') return json({ data: Array.from({ length: 24 }, (_, i) => ({ valid_utc: stamp(t0 + i * HOUR), hourly_precip_in: t0 + i * HOUR <= Date.now() ? r.hour : r.ahead })) });
    return json({ data: Array.from({ length: days }, (_, i) => ({ date: stamp(Date.parse(a) + i * 864e5).slice(0, 10), daily_precip_in: r.day })) });
  }
  if (h === 'air-quality-api.open-meteo.com') {
    const o = forecast(u.searchParams, { now: { us_aqi: 42, pm2_5: 8, ozone: 60, dust: 2 } });
    return json({ ...o, current: { ...o.current, us_aqi: 42 } });
  }
  if (h === 'api.weather.gov' && u.pathname.startsWith('/alerts')) return json({ features: (w.alerts || []).map(properties => ({ properties })) });
  if (h === 'api.weather.gov' && u.pathname.startsWith('/points/')) return w.abroad ? json({}, 404) : json({ properties: { timeZone: w.grid ? 'Etc/GMT+6' : 'America/Chicago', observationStations: 'https://api.weather.gov/gridpoints/TST/5,5/stations', ...(w.afd ? { cwa: 'TST' } : {}), ...(w.grid || w.wbgt !== undefined ? { forecastGridData: 'https://api.weather.gov/gridpoints/TST/5,5' } : {}) } });
  if (h === 'api.weather.gov' && w.grid && u.pathname.endsWith('/gridpoints/TST/5,5')) return json(grid(w.grid));
  if (h === 'api.weather.gov' && w.wbgt !== undefined && u.pathname === '/gridpoints/TST/5,5') return json(heatGrid(w));
  if (h === 'api.weather.gov' && w.obs) {
    if (u.pathname.endsWith('/stations')) return json({ features: [{ geometry: { coordinates: [-98.05, 40.02] }, properties: { stationIdentifier: 'KTST', name: 'Test Field' } }] });
    if (u.pathname.endsWith('/observations/latest')) return json(reading(w.obs.quick || w.obs));
    if (u.pathname.endsWith('/observations')) return json({ features: [...(w.obs.quick ? [w.obs.quick] : []), w.obs].map(reading) });
  }
  // the forecasters' notes of the local office: afd is the text as the office sent it
  if (h === 'api.weather.gov' && w.afd) {
    if (u.pathname === '/products/types/AFD/locations/TST') return json({ '@graph': [{ id: '00000000-0000-4000-8000-00000000afd0', issuanceTime: new Date(Date.now() - HOUR).toISOString() }] });
    if (u.pathname === '/products/00000000-0000-4000-8000-00000000afd0') return json({ productText: w.afd, issuanceTime: new Date(Date.now() - HOUR).toISOString() });
  }
  // airport forecasts, the newest first: taf: { TST: [text, ...] }, each written 30 minutes before the one after it
  if (h === 'api.weather.gov' && w.taf) {
    const m = /^\/products\/(types\/TAF\/locations(?:\/(\w+))?|0{8}-0000-4000-8000-0{9}(\d)(\d\d))$/.exec(u.pathname), all = Object.keys(w.taf);
    if (m && m[3]) return json({ productText: w.taf[all[+m[3]]][+m[4]] });
    if (m && m[2]) return json({ '@graph': (w.taf[m[2]] || []).map((_, i) => ({ id: '00000000-0000-4000-8000-000000000' + all.indexOf(m[2]) + String(i).padStart(2, '0'), issuanceTime: new Date(Date.now() - (i + 1) * 18e5).toISOString() })) });
    if (m) return json({ locations: Object.fromEntries([...Array.from({ length: 60 }, (_, i) => 'Z' + (10 + i)), ...all].map(k => [k, null])) });
  }
  if (w.fronts && h === 'api.weather.gov' && w.fronts.nws !== false) {
    const id = '00000000-0000-4000-8000-00000000c0d', at = new Date(Date.now() - HOUR).toISOString();
    if (u.pathname === '/products/types/COD/locations/SUS') return json({ '@graph': [{ id: '../../alerts', issuanceTime: at }, { id: id + '1', wmoCollectiveId: 'ASUS01', issuanceTime: at }, { id: id + '2', wmoCollectiveId: 'ASUS02', issuanceTime: new Date(Date.now() - HOUR - 6e4).toISOString() }] });
    if (u.pathname === '/products/' + id + '2') return json({ productText: w.fronts.text });
  }
  if (w.fronts && h === 'mesonet.agron.iastate.edu' && u.pathname.endsWith('/afos/retrieve.py') && w.fronts.iem !== false) return route.fulfill({ status: 200, contentType: 'text/plain', headers: head, body: '\u0001\n060 \n' + w.fronts.text + '\u0003' });
  if (h === 'services.swpc.noaa.gov') return json([{ time_tag: 'now', Kp: 2.33 }]);
  if (h === 'weather-dx.vercel.app') return json({ v: 1, at: Date.now(), ok: { shapes: true, list: true, unread: 0 }, tfr: [FAR, ...(w.tfr || [])], no: [] });
  if (/\.(png|jpe?g|webp)$|tile|WMS|wms|export/.test(u.pathname)) return route.fulfill({ status: 200, contentType: 'image/png', headers: head, body: PIXEL });
  if (/arcgis\.com$/.test(h) && w.air && /Class_Airspace/.test(u.pathname) && w.air.cls) return json({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { NAME: 'TEST CLASS ' + w.air.cls, CLASS: w.air.cls }, geometry: null }] });
  if (/arcgis\.com$/.test(h) && w.air && /FacilityMap/.test(u.pathname)) return json({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { CEILING: w.air.ceiling, APT1_FAAID: 'TST', APT1_LAANC: 1 }, geometry: null }] });
  if (/arcgis\.com$/.test(h)) return json({ type: 'FeatureCollection', features: [] });
  return json({}, 404); // every other service is simply not there, and the app has to cope
}
module.exports = { answer, front };
