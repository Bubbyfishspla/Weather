// The four papers of the Nautical chart, drawn by the app's own scenes/sea-*.js. Only where things stand is different: each of those files has a function plan() that lays its sheet out for a phone or a computer, and here seaPlan() below takes its place and lays the same things out for a widget.
const fs = require('node:fs'), path = require('node:path');
const src = Object.fromEntries(['harbor', 'admiralty', 'deep', 'arctic'].map(v => {
  const file = path.join(__dirname, '../../../scenes/sea-' + v + '.js'), t = fs.readFileSync(file, 'utf8');
  if (t.split('function plan(').length !== 2) throw new Error(file + ' has no plan() of its own any more, see themes/sea.js');
  if (v === 'admiralty' && !t.includes('rose(G.rose,s.dir,calm?0:z)')) throw new Error(file + ' draws its rose in another way now: its red arrow shows the wind and must stay off the widget');
  return [v, t.replace('function plan(', 'const plan=(...a)=>window.seaPlan(...a);function plan0(').replace('rose(G.rose,s.dir,calm?0:z)', 'rose(G.rose,0,0)')
    .replace('*8.3*z', '*5.6*z').replace('font-size="${f(14*z)}" font-weight="500" font-style="italic"', 'font-size="${f(9.5*z)}" font-weight="500" font-style="italic"').replace('i<9000', 'i<3600').replace('j<6500', 'j<4200').replace('streaks(9,1)', 'streaks(5,1)').replace('h:f(3.9*z)', 'h:f(5.4*z)').replace('(L.wide?30:38)*z', '40*z')]; // the depths of Arctic smaller beside its larger floes, and less of what makes a picture big: dots in fog, streaks of snow, the ruling of clouds
}));

// Every plan is in units: two to a point, as on a phone. m([[x, y], ...]) and n() turn points of the widget into units.
function seaPlan(L, p) {
  const small = L.small, w = L.wx, n = v => v * 2, P = (x, y, ...o) => [x * 2, y * 2, ...o], m = a => a.map(q => P(...q)), F = -9999, off = [F, F], away = (k = 8) => Array.from({ length: k }, (_, i) => [F + i * 30, F]), W = L.W, H = L.H;
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  if (L.v === 'harbor') {
    const none = { river: away(), isles: [], shoal: [F, F, 90, 40], chan: away(), basin: [F, F, 30], front: [off, [F + 300, F]], moles: [away(3), away(3)], marks: [off, [F + 50, F]], at: [], range: [1, 4], dred: [2, 4], town: [[0, -1], [1, -1], [1, -2]], roads: [], names: [], labs: [], wreck: off, anch: null, cable: [], marksL: [], arrows: [], bar: null, wx: off, mast: off, bay: () => 0, ln: [F, F, 'end'], sr: 64 };
    if (small) return { ...none, coast: m([[144, -30], [146, 0], [144, 26], [147, 46], [143, 60], [140, 70], [146, 78], [157, 82], [168, 92], [190, 100], [240, 110], [240, -30]]), rose: [...P(130, 128), 66], lh: P(149, 68), sr: 46, hills: [[...P(176, 30), 60, 70, 150]],
      rain: [m([[60, 60], [90, 20], [180, 10], [190, 200], [40, 190], [40, 128]])], squall: m([[84, 60], [104, 20], [180, 6], [190, 200], [50, 190], [62, 130]]), line: m([[36, 190], [50, 140], [74, 120], [82, 70], [92, 20], [90, -10]]), fogs: [[...P(136, 130), 150, 70], [...P(40, 150), 130, 50]], signs: [w === 'storm' ? off : P(24, 138), ...away(3)] };
    return { ...none,
      coast: m([[352, -40], [350, 0], [346, 28], [344, 54], [338, 72], [326, 80], [314, 88], [309, 98], [314, 107], [328, 111], [340, 118], [347, 130], [345, 144], [348, 160], [357, 182], [352, 212], [340, 238], [330, 262], [326, 280], [322, 300], [318, 318], [306, 336], [280, 350], [240, 360], [180, 372], [120, 392], [60, 420], [460, 460], [460, -40]]),
      river: m([[312, 326], [322, 344], [330, 362], [344, 380], [350, 400]]), chan: m([[-30, 262], [30, 266], [90, 272], [150, 279], [210, 284], [260, 287], [290, 289], [308, 290]]), basin: [...P(304, 292), 36], front: [P(330, 262), P(318, 318)], moles: [m([[331, 256], [312, 256], [296, 264], [288, 276]]), m([[317, 322], [300, 322], [288, 314], [284, 302]])],
      marks: [P(332, 291), P(350, 292.5)], at: n(1) && [60, 180, 400], town: [[8, -13], [106, -13], [130, -40], [110, -120], [20, -110]], shoal: [...P(120, 214), 90, 36], wreck: P(236, 226), bay: (x, y) => ease((y - 400) / 160) * .5,
      hills: [[...P(376, 60), 90, 120, 170], [...P(376, 230), 60, 90, 120], [...P(300, 400), 200, 70, 150]], roads: [m([[352, 60], [350, 100], [356, 150], [366, 200], [352, 250], [340, 300], [326, 336], [280, 366], [230, 390]])],
      rose: [...P(222, 108), 100], lh: P(319, 98), sr: 58, rest: .5,
      rain: [m([[150, 150], [186, 130], [190, 70], [212, 20], [270, -10], [380, -10], [390, 200], [390, 260], [160, 250], [120, 226]])], squall: m([[196, 60], [220, 10], [280, -12], [380, -12], [390, 400], [150, 400], [130, 260], [176, 170]]), line: m([[120, 400], [118, 280], [160, 190], [186, 130], [186, 70], [208, -10]]), fogs: [[...P(262, 110), 270, 130], [...P(120, 280), 240, 120]], signs: [w === 'storm' ? off : P(334, 134), ...away(3)] };
  }
  if (L.v === 'admiralty') {
    const none = { z: 1, isles: [], shoal: [], hills: [], tn: off, far: 0, cart: 0, heads: [[0, F, F]], coast: [[W + 60, -90], [W + 90, -90], [W + 90, H + 90], [W + 60, H + 90]] };
    if (small) return { ...none, sky: P(146, 36, .42), ship: [n(76), n(176), n(142), .72, .5], rose: [F, F, 80], nodes: [P(121, 170)], hang: x => 10 + 62 * ease((x - 150) / 110), puffs: [[...P(118, 40), .5, 0], [...P(152, 60), .46, 1]], bell: P(150, 60, .5), bolts: [[...P(152, 34), n(82)], [F, F, F + 90]], fogs: [[...P(120, 120), 150, 60]] };
    return { ...none, coast: m([[420, 180], [372, 196], [352, 206], [344, 222], [330, 232], [318, 246], [322, 266], [336, 280], [330, 300], [310, 312], [296, 330], [300, 350], [320, 366], [330, 400], [460, 460], [460, 180]]), hills: m([[332, 262], [320, 326], [331, 342], [330, 364]]).map(q => [...q, 1]), tn: P(330, 286), isles: [],
      sky: P(214, 58, .5), ship: [n(254), n(350), n(142), .92, .5], rose: [...P(214, 169), 110], nodes: [P(60, 330)], serp: P(110, 260, .7), hang: x => 14 + 96 * ease((x - 330) / 130), puffs: [[...P(248, 74), .62, 1], [...P(180, 50), .55, 0], [...P(262, 40), .5, 1]], bell: P(228, 66, .8), bolts: [[...P(214, 48), n(112)], [...P(266, 50), n(110)]], fogs: [[...P(270, 120), 240, 80], [...P(120, 280), 260, 90]] };
  }
  if (L.v === 'deep') {
    const none = { z: 1, drifter: null, buoy: off, strip: null, AB: null, key: null, scale: null, deep: null, wreck: null, float: null, warn: off, vents: [], names: [], gully: [], cable: away(), whale: away(), clouds: [] }, c = (x, y) => [x * 2, y * 2];
    if (small) return { ...none, z: 1.35, rise: [F, F, 260, 200, 0], tw: 40, ridge: { o: P(112, 138), a: -20, cut: [-120, 90], off: [10, -14, 12], w: 40, top: 1500 }, great: P(166, 128, 64, 4400), mounts: [P(30, 168, 30, 2000)], canyon: m([[-20, 120], [20, 130], [40, 144], [60, 190]]), trench: m([[-20, 200], [80, 220], [200, 240]]), lanes: [0, 1, 60, [-130, 120], [0, 0]], lead: [m([[-10, 190]]), m([[200, 90]])], grid: [...P(100, 128), 268], moon: P(150, 24),
      deck: [P(150, 60, 150, 130), P(150, 150, 150, 90)], wet: [P(140, 110, 130, 150)], mist: [P(130, 120, 190, 130)], clouds: [P(150, 96, 34, 17), P(40, 139, 44, 18)], signs: [w === 'storm' ? off : P(24, 136), ...away(4)], eye: P(150, 120), mass: [P(150, 118, 100, 90)] };
    return { ...none, z: 1.55, rise: [-60, -60, 420, 260, 2100], tw: 60, ridge: { o: P(232, 120), a: -16, cut: [-150, 76, 160], off: [14, -16, 15, -12], w: 50, top: 2300 }, great: P(312, 100, 88, 4500), mounts: [P(120, 300, 50, 2400), P(330, 330, 60, 2900), P(214, 28, 30, 1700)], canyon: m([[-20, 40], [30, 90], [90, 130], [130, 180], [150, 240], [190, 300], [230, 380]]), trench: m([[-40, 400], [60, 380], [200, 400], [400, 430]]),
      lanes: [0, 1, 74, [-190, 90], [0, 0]], lead: [m([[60, 200], [120, 164]]), m([[330, 60], [390, 20]])], grid: [...P(238, 116), 268], names: [], moon: P(226, 40), whale: m([[60, 330], [110, 300], [170, 270], [240, 250], [330, 230]]),
      deck: [P(290, 90, 250, 170), P(240, 300, 280, 160)], wet: [P(290, 90, 220, 180), P(230, 290, 230, 150)], mist: [P(280, 100, 280, 150), P(150, 290, 300, 160)], clouds: [P(322, 110, 60, 28), P(206, 74, 44, 20), P(270, 146, 50, 20), P(110, 260, 80, 34), P(290, 290, 90, 36)], signs: [w === 'storm' ? off : P(338, 126), ...away(4)], eye: P(306, 94), mass: [P(306, 90, 130, 110), P(330, 220, 120, 140)] };
  }
  const none = { Y: v => v, eggs: [], names: [], labs: [], north: null, bar: null, mast: null, arrows: [], more: [], bear: [off, off], track: away(), huts: off, plot: off, tongues: [[away(4), 20]], rocks: [away(3)] }, PL = [[-92, -22], [-60, -74], [4, -92], [62, -70], [96, -14], [84, 48], [30, 86], [-38, 80], [-84, 40]];
  if (small) return { ...none, z: 1.4, fogY: [0, H], pole: P(120, -640), deg: 140, coast: m([[-300, 300], [-280, 300], [-260, 310], [-300, 320], [-300, 330], [-300, 300]]), pack: m([[134, -40], [130, 20], [136, 56], [128, 84], [112, 106], [88, 122], [58, 134], [34, 152], [14, 176], [10, 220], [260, 260], [260, -60], [134, -60]]), leads: [[m([[200, 100], [160, 84], [152, 40], [156, -20]]), 9]], camp: [...P(230, 60), PL], edge: m([[126, -20], [122, 20], [128, 56], [118, 80], [102, 100], [80, 114], [48, 127], [24, 146], [4, 170], [0, 200]]), route: m([[-10, 206], [50, 180], [96, 158], [130, 143], [168, 120], [220, 84]]), rest: .58, bergs: [], trough: m([[0, 0], [40, 80], [20, 200]]),
    wet: [[300, 300, 170, 190]], deck: [[250, 150, 140, 190]], signs: [w === 'storm' ? off : P(26, 136), ...away(3)], low: [...P(140, 104), 74], fog: [[240, 240, 200, 130]], glow: P(130, 120), oval: [10.7, -16, 18], shadows: [[.8, .6, 60, 30, 150], [.4, .88, 60, 26, 180]] };
  return { ...none, z: 1.65, fogY: [0, H], pole: P(300, -640), deg: 160, coast: m([[-60, 232], [0, 226], [40, 232], [70, 246], [96, 268], [90, 292], [104, 316], [96, 344], [110, 372], [120, 420], [-300, 460], [-300, 220], [-200, 220]]), rocks: [m([[20, 270], [50, 300], [40, 340]])], tongues: [[m([[-30, 330], [20, 320], [60, 312], [104, 310]]), 24]],
    pack: m([[214, -40], [206, 10], [196, 44], [204, 76], [190, 104], [184, 134], [170, 160], [186, 190], [200, 230], [230, 262], [280, 290], [330, 330], [420, 350], [560, 360], [560, -80], [214, -80]]), leads: [[m([[400, 60], [340, 80], [300, 60], [286, 20], [290, -30]]), 10], [m([[400, 200], [330, 180], [280, 200], [230, 190]]), 11]], camp: [...P(306, 226), PL], edge: m([[200, -30], [194, 10], [184, 44], [190, 76], [178, 104], [172, 134], [158, 160], [174, 194], [190, 236], [222, 272], [276, 302], [330, 344], [420, 366]]),
    route: m([[120, 200], [160, 176], [200, 146], [240, 122], [290, 100], [340, 86], [400, 60]]), rest: .5, bergs: [[...P(150, 330), 30, 7], [...P(210, 356), 16, 8]], trough: m([[60, 0], [100, 100], [120, 200], [200, 330]]),
    wet: [[560, 200, 210, 190], [420, 540, 230, 180]], deck: [[570, 170, 200, 170], [420, 560, 260, 170]], signs: [w === 'storm' ? off : P(338, 126), ...away(3)], low: [...P(312, 92), 122], fog: [[540, 210, 260, 170], [300, 560, 300, 170]], glow: P(300, 100), oval: [9.6, -50, 10], shadows: [[.72, .20, 90, 40, 150], [.90, .36, 90, 40, 180], [.40, .60, 120, 50, 165], [.8, .8, 120, 50, 200]] };
}

async function build(draw, k, s, L) {
  const small = innerWidth < 500, [PW, PH] = small ? [170, 170] : [364, 382], W = PW * 2, H = PH * 2, w = s.w, v = s.v, C = k.carto, F = -9999, none = [F, F, F, F];
  // what a station would report belongs to the forecast
  const old = { ...C }, [r1, r2] = (small ? [[0, 0, 84, 70], [0, 70, 112, 112]] : [[0, 0, 112, 78], [0, 78, 126, 116]]).map(b => b.map(x => x * 2)), clear = (small ? [0, 0, 112, 116] : [0, 0, 180, 143]).map(x => x * 2);
  C.page = () => ({ Y: x => x, arc: null, words: [[...none], r1, [...none], r2, clear], open: {} });
  C.station = () => '';
  // lettering that is too small to read here goes, and the figures round a rose are larger than in the app
  C.text = (x, y, t, o = {}) => (o.size || 18) < 10 || v === 'deep' && (o.w >= 600 && /^\d+$/.test(t) || /′/.test(t)) ? '' : old.text(x, y, t, o);
  C.figures = (x, y, r, o) => r < 58 && v === 'harbor' && !small ? '' : old.figures(x, y, r, { ...o, size: Math.max(14, o.size), every: small ? 90 : 30 });
  if (typeof SEA[v] === 'function') { const f = SEA[v]; f({ kit: k, reg: (n, d) => SEA[v] = d }); }
  // rain and snow on the old paper grow faint below the medium widget, where they only made the file bigger
  if (v === 'admiralty' && !small && /rain|snow|storm/.test(w)) C.drift = (...a) => { const d = old.drift(...a); d.style.maskImage = 'linear-gradient(#000 44%,#0002 64%)'; return d; };
  const L1 = { wide: true, W, H, hz: H * .6, u: 1, small, wx: w, v };
  let ls; try { ls = (await SEA[v].build(k, { ...s, wind: v === 'deep' ? 2 : 7, gust: 9, dir: 262, left: false, moon: .42, rise: true, temp: 36, amt: .5 }, L1)).flat().filter(Boolean); } finally { Object.assign(C, old); }
  const e = k.el('', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;--u:1px`); e.append(...ls);
  // the lighthouse and its light, larger than a chart would print them
  if (v === 'harbor') for (const x of e.querySelectorAll('path[transform$="rotate(205)"]')) { const [lx, ly] = x.getAttribute('transform').match(/[\d.]+/g), g = x.nextElementSibling, z = small ? 1.3 : 1.6; for (const q of [x, g, g.nextElementSibling]) q.setAttribute('transform', `translate(${lx} ${ly}) scale(${z}) translate(${-lx} ${-ly}) ` + (q.getAttribute('transform') || '')); }
  // Its beam is shorter than in the app, so that it stays off the words, and the star stands on top of its own light.
  if (v === 'harbor') for (const q of e.querySelectorAll('path[fill="url(#hs0)"]')) { q.closest('.scp').style.scale = small ? '.5' : '.85'; const g = e.querySelector('path[transform$="rotate(205)"]').nextElementSibling; e.append(k.full(L1, g.outerHTML + g.nextElementSibling.outerHTML)); }
  // depths that the note, the edge of the medium widget or the card of the large one would cut in two
  const [nx, ny] = small ? [100, 162] : [351, 158], tw = 88, cut = (x, y) => y > (small ? 164 : 163) && y < 184 || x > nx - tw - 12 && x < nx + 8 && y > ny - 13 && y < ny + 14;
  for (const q of e.querySelectorAll('text')) { const X = q.getAttribute('x')?.split(' '), Y = q.getAttribute('y')?.split(' '); if (X) { const ok = Y.map((y, i) => !cut(X[i] / 2, y / 2) && !(v === 'admiralty' && y > 368 && Math.round(y * 10) % 3)), o = q.textContent; q.textContent = [...o].filter((_, i) => ok[i]).join(''); q.setAttribute('x', X.filter((_, i) => ok[i]).join(' ')); q.setAttribute('y', Y.filter((_, i) => ok[i]).join(' ')); } else { const p = q.getAttribute('transform')?.match(/translate\(([-\d.]+) ([-\d.]+)/); if (p && cut(p[1] / 2, p[2] / 2)) q.remove(); } }
  if (v === 'admiralty') { ls[0].style.filter = 'blur(.8px)'; if (!small) for (const q of e.querySelectorAll('path[d^="M-33 1C"]')) if (q.parentNode.getAttribute('transform').match(/[\d.]+/)[0] < 540) q.parentNode.remove(); } // paper grain only makes the file bigger; waves that would stand on the rose
  if (v === 'arctic' && w === 'storm') for (const q of e.querySelectorAll('text')) if (q.textContent === 'L') { q.setAttribute('font-size', 30); q.setAttribute('transform', q.getAttribute('transform').replace(/ ([\d.]+)\)/, (_, y) => ` ${y - 1})`)); q.previousElementSibling.setAttribute('r', 21); }
  if (v === 'deep' && w === 'cloudy') for (const q of e.querySelectorAll('path[fill-opacity=".15"],path[fill-opacity=".13"]')) q.setAttribute('fill-opacity', .26);
  const css = getComputedStyle(document.querySelector('main')), va = n => css.getPropertyValue('--' + n).trim(), over = [], night = s.p === 'night', dark = v === 'deep' || v === 'harbor' && s.dark;
  // what these papers tell only by a shadow or a small sign, told plainly: single clouds, and a thundercloud as on the Flight chart
  const heavy = w === 'cloudy' && v === 'deep' && small;
  if (heavy || w === 'partly' && v !== 'admiralty' && v !== 'deep') for (const [i, [x, y, a, b]] of (heavy ? [[42, 138, 32, 11], [147, 98, 19, 11]] : v === 'harbor' ? small ? [[80, 138, 20, 9], [150, 104, 15, 8]] : [[274, 66, 22, 10], [180, 146, 24, 10], [292, 137, 20, 8]] : small ? [[60, 138, 22, 9], [148, 100, 17, 8]] : [[226, 62, 26, 12], [324, 126, 28, 12], [196, 146, 20, 9]]).entries()) {
    const d = old.scallop(old.blob(20 + i, x, y, a, b, { n: 12, wob: .3 }), 5.5);
    over.push(`<path d="${d}" transform="translate(3 5)" fill="#0c2438" fill-opacity=".2"/><path d="${d}" fill="${dark ? '#2c4255' : night ? '#ccd3e2' : s.p === 'dawn' ? '#fff1e8' : '#ffffff'}" fill-opacity=".94" stroke="${dark ? '#a9bfcd' : '#35566d'}" stroke-width="1.1"/>`);
  }
  if (w === 'storm' && v !== 'admiralty') {
    const [x, y, a, b] = v === 'harbor' ? small ? [68, 141, 40, 23] : [282, 121, 64, 52] : v === 'deep' ? small ? [36, 141, 40, 23] : [318, 128, 70, 46] : small ? [52, 141, 40, 23] : [224, 92, 62, 50];
    const c = old.thunder('wt', x, y, a, b, { side: -1, tone: (dark ? ['#dfe9f0', '#a9bccb', '#73899c', '#465a6e', '#25364a'] : ['#ffffff', '#dbe3ea', '#a9b7c4', '#74869a', '#46586c']).map(q => night ? k.mix(q, '#1a2748', .22) : q), ink: dark ? '#050d16' : '#1b2c3a', drop: dark ? '#a9c9e0' : '#33586f', edge: dark ? '#1a1200' : '#4a2c00', core: '#ffd23f', lw: small ? .7 : 1 });
    over.push(c.body + c.bolt());
  }
  over.push(`<rect x="${nx - tw - 4}" y="${ny - (small ? 9 : 10)}" width="${tw + 8}" height="${small ? 12 : 13.5}" rx="2" fill="${va('base')}" fill-opacity=".86" stroke="${va('tx')}" stroke-opacity=".5" stroke-width=".6"/><text x="${nx - tw / 2}" y="${ny}" text-anchor="middle" textLength="${tw}" font-family="Inter,sans-serif" font-size="10" font-weight="600" fill="${va('tx')}">Not for navigation</text>`);
  return [e, k.el('', 'position:absolute;inset:0', `<svg viewBox="0 0 ${PW} ${PH}">${over.join('')}</svg>`)];
}

module.exports = {
  quality: 46, look: 'sea', scene: true, layout: 'scene',
  sets: {
    'sea-harbor': { v: 'harbor', by: 'dpw' },
    'sea-admiralty': { v: 'admiralty', by: 'pw' },
    'sea-deep': { v: 'deep', by: 'pw' },
    'sea-arctic': { v: 'arctic', by: 'pw' },
  },
  frame: { small: { view: [340, 340], at: [0, 0, 340] }, wide: { view: [728, 764], at: [0, 0, 728] } },
  // as one text, with the four drawings and seaPlan() in it
  build: `(()=>{window.seaPlan=${seaPlan};const SEA={${Object.entries(src).map(([v, t]) => `${v}:SCN=>{${t}\n}`).join(',\n')}};return ${build}})()`,
};
