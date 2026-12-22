// The FAA's temporary flight restrictions as one small list, for both websites and the iPhone app.
// The FAA's server doesn't answer browser pages from other sites, so this function (it runs on Vercel, next to the website) reads three public FAA sources and joins them:
//  - the shapes on the FAA's own TFR map
//  - the FAA's full list of notices, so a notice with no shape is named instead of silently missing
//  - each notice's own file, which has the times, the altitudes and any part the map leaves out
// It is the same answer for everyone: nothing about the person asking is read, sent on or kept. The app does the check for a spot on the device.
// Whatever can't be read is said so in the answer (ok, x and gap), because an empty map must never look like a clear one.
const FAA = 'https://tfr.faa.gov', FRESH = 4 * 60e3, ID = /^\d\/\d{4}$/;
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; weather app)' };

async function get(path, ms, max) {
  const r = await fetch(FAA + path, { headers: UA, redirect: 'error', signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(path.slice(0, 40) + ' ' + r.status);
  const t = await r.text();
  if (t.length > max) throw new Error(path.slice(0, 40) + ' is too large');
  return t;
}
const json = async (path, ms, max) => JSON.parse(await get(path, ms, max));
const twice = f => f().catch(() => f());

// ---------- text ----------
const plain = (s, n) => String(s ?? '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// "BROWNSVILLE, TX, Friday, December 4, 2026 through ..." is a place and then its dates; the dates come from the notice itself
const KEEP = /^(AFB|AAF|NAS|NASA|US|USA|U\.S\.?|DC\.?|[A-Z]{2})$/, STATE = /, ([A-Z]{2})$/;
function place(title) {
  let s = plain(title, 200).replace(/,?\s*(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day,.*$/i, '').replace(/\.,/g, ',').replace(/\s*,\s*/g, ', ').trim();
  const body = s.replace(STATE, '');
  if (body && (body == body.toUpperCase() || body == body.toLowerCase()))
    s = s.replace(/[A-Za-z][A-Za-z.'’]*/g, (w, at) => KEEP.test(w) && (w.length > 2 || at > 0 || /^US$/.test(w)) ? w : w[0].toUpperCase() + w.slice(1).toLowerCase());
  return s.slice(0, 90);
}
// Notices with no shape are often titled only "USA", so the well-known ones are named from what their text says.
// The ones about a single area also get its center and a generous radius in nautical miles, so a spot near it can be pointed to the notice.
const DCA = [[38.8594, -77.0364, 30]]; // the area's center and size in 14 CFR 93.335
const ABOUT = [[/SPORTING EVENTS|STADIUM/, 'Stadiums and large sporting events'], [/CAPE CANAVERAL/, 'Cape Canaveral and Kennedy Space Center, FL', [[28.52, -80.65, 12]]],
  [/KITSAP|KINGS BAY/, 'Naval bases Kitsap, WA and Kings Bay, GA', [[47.7, -122.7, 10], [30.8, -81.52, 8]]], [/UNMANNED AIRCRAFT SYSTEM \(UAS\) OPERATIONS FOR MULTIPLE LOCATIONS/, 'Drones near secure sites nationwide'],
  [/LEESBURG MANEUVERING AREA \(LMA\) OF/, 'Leesburg area near Washington, DC', [[39.08, -77.56, 10]]], [/UNMANNED AIRCRAFT OPERATIONS \(UAS\) IN THE WASHINGTON/, 'Drones around Washington, DC', DCA],
  [/WASHINGTON DC FRZ/, 'Washington, DC flight restricted zone', [[38.8594, -77.0364, 15]]], [/WASHINGTON DC SPECIAL FLIGHT RULES AREA/, 'Washington, DC special flight rules area', DCA],
  [/U\.S\.\/CANADA BORDER/, 'Near US borders and coasts'], [/CRITICAL INFRASTRUCTURE/, 'Power plants, dams and other sensitive sites'],
  [/NAVIGABLE WATERS/, 'US coastal and navigable waters'], [/AIR DEFENSE IDENTIFICATION ZONE|TERRITORIAL AIRSPACE/, 'Aircraft entering or leaving the US']];

// ---------- a notice's own file ----------
const one = (s, t) => { const m = s.match(new RegExp('<' + t + '>([^<]*)</' + t + '>')); return m ? m[1].trim() : ''; };
const all = (s, t) => s.match(new RegExp('<' + t + '>[\\s\\S]*?</' + t + '>', 'g')) || [];
// every time in the file is UTC with no letter to say so
const utc = s => /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(s) ? Date.parse(s + 'Z') || null : null;
const tod = s => { const t = utc(s); return t == null ? null : Math.floor(t / 60e3) % 1440; };
const SCHED = /^(ScheduleGroup|isTimeSeparate|dateEffective|dateExpire|startTime|endTime)$/;
// one period: [start, end, daily from, daily to, unsure]. Start and end are ms, null when the notice gives none; the daily hours are minutes after 00:00 UTC.
function period(g) {
  const s = one(g, 'dateEffective'), e = one(g, 'dateExpire'), dly = one(g, 'isTimeSeparate') == 'TRUE', a = dly ? tod(one(g, 'startTime')) : null, b = dly ? tod(one(g, 'endTime')) : null;
  const odd = (g.match(/<([A-Za-z]\w*)/g) || []).some(t => !SCHED.test(t.slice(1))) || s && utc(s) == null || e && utc(e) == null || dly && (a == null || b == null);
  return [utc(s), utc(e), a, b, odd ? 1 : 0];
}
// "SFC", "4,999 ft above ground", "17,999 ft above sea level", "FL180", "unlimited"
function height(a, side) {
  const c = one(a, 'codeDistVer' + side), v = +one(a, 'valDistVer' + side), u = one(a, 'uomDistVer' + side);
  if (!one(a, 'valDistVer' + side) || !isFinite(v) || v < 0) return '';
  if (side == 'Lower' && c == 'HEI' && v == 0) return 'SFC';
  if (u == 'FL') return v >= 999 ? 'unlimited' : 'FL' + v;
  if (u != 'FT' || !/^(HEI|ALT)$/.test(c)) return '';
  return v.toLocaleString('en-US') + (c == 'HEI' ? ' ft above ground' : ' ft above sea level');
}
const round = v => Math.round(v * 1e5) / 1e5, good = p => p.length > 3 && p.every(([y, x]) => isFinite(y) && isFinite(x) && Math.abs(y) <= 90 && Math.abs(x) <= 180);
function ring(area) {
  const m = all(area, 'abdMergedArea')[0]; if (!m) return null;
  const p = all(m, 'Avx').map(v => { const y = one(v, 'geoLat'), x = one(v, 'geoLong'); return /^[\d.]+[NS]$/.test(y) && /^[\d.]+[EW]$/.test(x) ? [round(parseFloat(y) * (y.endsWith('S') ? -1 : 1)), round(parseFloat(x) * (x.endsWith('W') ? -1 : 1))] : [NaN, NaN]; });
  return good(p) ? p : null;
}
// what the notice bans, only when it says so in one of the FAA's set phrases: "uas" for drones, "all" for every aircraft, "" for read the notice
const rule = t => /(UNMANNED (ACFT|AIRCRAFT)|\bUAS\b)[^.:]{0,60}\bPROHIBITED\b/.test(t) && !/\b(ACFT|AIRCRAFT) (FLT |FLIGHT )?(OPS|OPERATIONS) (INCLUDING[^.:]{0,40} )?ARE PROHIBITED/.test(t.replace(/(UNMANNED (ACFT|AIRCRAFT)( SYSTEM)?)( -)? ?\(?(UAS)?\)? ?/g, 'UAS ')) ? 'uas'
  : /\b(ACFT|AIRCRAFT) (FLT |FLIGHT )?(OPS|OPERATIONS) (INCLUDING[^.:]{0,40} )?ARE PROHIBITED/.test(t) ? 'all' : '';
function notice(xml) {
  const areas = all(xml, 'TFRAreaGroup'), text = plain((all(xml, 'txtDescrUSNS')[0] || '').replace(/<[^>]*>/g, ' '), 20000);
  if (!areas.length || !/<XNOTAM-Update/.test(xml.slice(0, 400))) throw new Error('not a notice');
  // coordinates in the text, for a notice whose area the FAA didn't draw: [lat, lon, radius in nautical miles]
  const near = [...text.matchAll(/(?:(\d+(?:\.\d+)?) ?NMR?(?: RADIUS)? OF )?\b(\d\d)(\d\d)(\d\d)([NS]) ?\/?0?(\d{2,3})(\d\d)(\d\d)([EW])\b/g)].slice(0, 80)
    .map(m => [round((+m[2] + m[3] / 60 + m[4] / 3600) * (m[5] == 'S' ? -1 : 1)), round((+m[6] + m[7] / 60 + m[8] / 3600) * (m[9] == 'W' ? -1 : 1)), +m[1] || 0]);
  return { rule: rule(text), text, near, areas: areas.map(a => {
    const t = all(a, 'ScheduleGroup').map(period), odd = one(a, 'isScheduledTfrArea') == 'TRUE' && !t.some(p => p[2] != null);
    return { g: ring(a), t: odd ? t.map(p => [...p.slice(0, 4), 1]) : t, lo: height(a, 'Lower'), hi: height(a, 'Upper') };
  }) };
}
// notices don't change once issued (the FAA gives a new number), so each file is read once and kept while this copy of the function runs
const files = new Map();
async function details(id, mod) {
  const k = id + '|' + mod; if (files.has(k)) return files.get(k);
  const n = notice(await twice(() => get('/download/detail_' + id.replace('/', '_') + '.xml', 7000, 3e6)));
  if (files.size > 400) files.clear();
  files.set(k, n); return n;
}

// ---------- everything together ----------
const mid = g => { let a = 90, b = -90, c = 180, d = -180; for (const [y, x] of g) { a = Math.min(a, y); b = Math.max(b, y); c = Math.min(c, x); d = Math.max(d, x); } return [a, b, c, d]; };
const same = (g, h) => { const a = mid(g), b = mid(h); return a.every((v, k) => Math.abs(v - b[k]) < .002); };
async function build() {
  const at = Date.now();
  const [w, l] = await Promise.allSettled([
    twice(() => json('/geoserver/TFR/ows?service=WFS&version=1.1.0&request=GetFeature&typeName=TFR:V_TFR_LOC&maxFeatures=1000&outputFormat=application/json&srsname=EPSG:4326', 9000, 8e6)),
    twice(() => json('/tfrapi/exportTfrList', 9000, 2e6))]);
  if (w.status != 'fulfilled') throw w.reason;
  const fs = w.value && w.value.features;
  // the permanent ones are always there, so an empty answer is a fault and not a quiet day
  if (!Array.isArray(fs) || !fs.length) throw new Error('no shapes');
  let whole = !(w.value.numberMatched > fs.length);
  const by = new Map();
  for (const f of fs) {
    const p = f && f.properties || {}, id = String(p.NOTAM_KEY || '').split('-')[0], q = f && f.geometry;
    const polys = !q ? [] : q.type == 'Polygon' ? [q.coordinates] : q.type == 'MultiPolygon' ? q.coordinates : [];
    const rings = polys.map(c => Array.isArray(c) && Array.isArray(c[0]) ? c[0].map(v => [round(+v[1]), round(+v[0])]) : []).filter(good);
    if (!ID.test(id) || !rings.length || rings.length < polys.length) { whole = false; if (!ID.test(id)) continue; }
    const o = by.get(id) || { id, type: plain(p.LEGAL, 40), name: place(p.TITLE), mod: String(p.LAST_MODIFICATION_DATETIME || ''), g: [] };
    o.g.push(...rings); by.set(id, o);
  }
  const rows = l.status == 'fulfilled' && Array.isArray(l.value) && l.value.length ? l.value.filter(r => r && ID.test(r.notam_id)) : null;
  const bare = (rows || []).filter(r => !by.has(r.notam_id));
  // read the notices, eight at a time
  const todo = [...[...by.values()].map(o => ({ id: o.id, mod: o.mod })), ...bare.map(r => ({ id: r.notam_id, mod: String(r.creation_date || '') }))], read = new Map();
  await Promise.all(Array.from({ length: 8 }, async () => { for (let j; (j = todo.shift());) if (Date.now() - at < 20e3) try { read.set(j.id, await details(j.id, j.mod)); } catch (e) { } }));
  const tfr = [...by.values()].map(o => {
    const n = read.get(o.id), a = [];
    if (n) for (const x of n.areas) if (x.g) a.push({ g: x.g, t: x.t, lo: x.lo, hi: x.hi });
    // a shape on the FAA's map that the notice's file doesn't have stays, without times or heights
    for (const g of o.g) if (!a.some(x => same(x.g, g))) a.push({ g, x: 1 });
    return { id: o.id, type: o.type, name: o.name, rule: n ? n.rule : '', ...(n ? {} : { x: 1 }), a };
  });
  const no = bare.map(r => {
    const n = read.get(r.notam_id), drawn = n ? n.areas.filter(x => x.g) : [], wide = /^(USA|DC)?$/.test(String(r.state || '')), hit = n && ABOUT.find(([re]) => re.test(n.text.slice(0, 2500)));
    // the notice has a shape that the FAA's map left out: it goes on the map after all
    if (drawn.length) { tfr.push({ id: r.notam_id, type: plain(r.type, 40), name: place(r.description), rule: n.rule, a: drawn.map(x => ({ g: x.g, t: x.t, lo: x.lo, hi: x.hi })) }); return null; }
    return { id: r.notam_id, name: wide && hit ? hit[1] : place(r.description).replace(/^(\d\d )?[A-Z]{3} [A-Z]{2}, /i, 'US and Mexico border, ').replace(/^U\.?s\.? Mexico border/i, 'US and Mexico border'), ...(wide ? { us: 1 } : {}), ...(hit && hit[2] ? { near: hit[2] } : n && n.near.length > 2 ? { near: n.near } : {}), ...(n ? {} : { x: 1 }) };
  }).filter(Boolean);
  return { v: 1, at, ok: { shapes: whole, list: !!rows, unread: [...tfr, ...no].filter(o => o.x).length }, tfr, no };
}

let memo = null, busy = null;
const handler = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // public FAA data, the same for everyone; the GitHub Pages site and the iPhone app ask from another address
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method != 'GET' && req.method != 'HEAD') { res.statusCode = 405; res.setHeader('Allow', 'GET, HEAD'); return res.end(); }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    if (!memo || Date.now() - memo.at > FRESH) memo = await (busy = busy || build().finally(() => { busy = null; }));
    const whole = memo.ok.shapes && memo.ok.list && !memo.ok.unread;
    // Vercel keeps one copy for everyone for a few minutes, so the FAA is asked rarely however many people look
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + (whole ? 120 : 45));
    res.statusCode = 200; res.end(JSON.stringify(memo));
  } catch (e) {
    console.error('TFR feed:', e && e.message);
    res.setHeader('Cache-Control', 'no-store'); res.statusCode = 502; res.end('{"error":"The FAA\'s TFR data could not be read"}');
  }
};
module.exports = handler;
module.exports.parts = { notice, place, rule, period, height, build };
