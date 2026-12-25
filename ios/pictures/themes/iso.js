// Isobars: the app's own drawing code (scenes/iso.js), laid out for a widget: one big letter on the right with its rings, one front and what falls behind it.
// Only the plan (where the letters, fronts and lines stand) is new. It takes the place of the one in scenes/iso.js, which is made for a whole screen, so the bands, lines, teeth, rain and snow stay the app's own and follow any change to it.
// No pressure figures: they would come from the forecast. A widget has no room for the label beside the app's tab bar, so the picture carries one itself.
const fs = require('node:fs'), path = require('node:path');
let code = fs.readFileSync(path.join(__dirname, '../../../scenes/iso.js'), 'utf8');
const swap = (a, b) => { if (!code.includes(a)) throw new Error('scenes/iso.js has changed: themes/iso.js looks for ' + a); code = code.replace(a, () => b); };
swap('function plan(s,L,hp,near,inset){', 'function plan(s,L,hp,near,inset){return PLAN(s,L);');
swap("SCN.reg('iso',", 'APP=(');
swap('if(!best||labs.length>9)continue;', 'continue;'); // the figures on the lines, and the gaps they stand in
swap('font-weight="700" fill="${C.lab}">${p}</text>', 'font-weight="700"></text>'); // the figure under a letter

swap(':[300,pl.here[1]+60,430,205]', ':pl.fog');
swap('const st=pc?30:34,', 'const st=26,'); // more snow
swap('if(o.length>2||!okm(x,y,30)', 'if(1'); // the marks for fog: see marks() below
swap('if(c.length>2||', 'if(c.length||'); // one bolt
swap('[.62,.44,.28][j]', '[.86,.72,.5][j]'); swap('${pc?1.8:2.3}', '2.7'); // rain that is seen from an arm's length

// All places are in units, two to a point.
function PLAN(s, L) {
  const { wide, high, z } = L, base = { pc: 0, arc: null, q: L.q, here: [0, 0], fade: 1, fog: wide ? [500, 190, 330, 170] : [190, 270, 230, 100], words: wide ? [[-20, -20, 372, 288], [530, -20, 740, 146]] : [[-20, -20, 360, 240]] };
  if (high) {
    const B = wide ? [484, 228, z] : [262, 302, z], [x, y] = [B[0], B[1] - z * .3];
    return { ...base, B, A: [-900, 1500, 60], more: 1.7, warm: [-900, 1400, -880, 1400, -860, 1400, -840, 1400],
      cold: wide ? [790, 268, 560, 268, 330, 200, -60, 560] : [400, 262, 320, 338, 230, 322, 130, 400],
      src: [['l', -900, 1500, 200, 200, 0, -.3], ['l', x, y, wide ? 200 : 120, wide ? 130 : 96, -.08, .75], ['g', x - 10, y, wide ? 420 : 260, wide ? 260 : 220, .15, .55], ['g', wide ? 60 : 20, wide ? 560 : 40, 260, 200, .2, -.45]] };
  }
  const A = wide ? [520, 226, z] : [268, 302, z], [x, y] = [A[0], A[1] - z * .3];
  return { ...base, A, B: [-900, 1500, 60], more: 1.5,
    cold: wide ? [x - 26, y + 48, x - 60, y + 92, x - 180, y + 80, 40, 560] : [x - 30, y + 22, x - 66, y + 48, x - 170, y + 38, 30, 380],
    warm: wide ? [x + 34, y + 44, x + 80, y + 18, x + 160, y + 26, 790, 296] : [x + 26, y + 22, x + 50, y + 10, x + 80, y + 20, 380, 270],
    src: [['l', x, y, wide ? 170 : 110, wide ? 125 : 90, -.12, -.72], ['g', x - 30, y + 10, wide ? 420 : 260, wide ? 260 : 220, .15, -.55], ['l', -900, 1500, 200, 200, 0, .3], ['g', 40, wide ? 640 : 40, 260, 200, .2, .4]] };
}

// The sun, moon and cloud stand on the map as they do on a television one: the sun as the app's own marker on the sun's path, the cloud as one more layer of paper.
function marks(k, s, L) {
  const night = s.p == 'night', c = getComputedStyle(document.querySelector('main')), v = n => c.getPropertyValue(n).trim(), sun = v('--sun'), out = [];
  const [x, y, r] = L.wide ? s.w == 'cloudy' ? [410, 188, 25] : [630, 214, 25] : [s.w == 'cloudy' ? 100 : 170, s.w == 'cloudy' ? 268 : 274, 19];
  if (/clear|partly/.test(s.w)) out.push(`<circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="${sun}" opacity=".25"/>` + (night
    ? `<path transform="translate(${x} ${y}) scale(${r / 20})" d="M4-19A20 20 0 1 0 18 9A16 16 0 0 1 4-19Z" fill="${sun}"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${sun}"/>`));
  const cloud = (x, y, z, col, edge) => { const d = 'M-34 20A17 17 0 0 1-33-13A25 25 0 0 1 14-22A19 19 0 0 1 37-6A13.5 13.5 0 0 1 36 20Z'; return `<g transform="translate(${x} ${y}) scale(${z})"><path d="${d}" fill="${night ? '#040720' : s.p == 'dawn' ? '#7a4f8c' : '#2f6a96'}" opacity="${night ? .5 : .30}" transform="translate(1.5 5)"/><path d="${d}" fill="${col}" stroke="${edge}" stroke-width="1.8"/></g>`; };
  const pal = night ? ['#4a5d9c', '#7f95d8'] : s.p == 'dawn' ? ['#fff4ec', '#ffffff'] : ['#ffffff', '#ffffff'], dim = night ? ['#33457c', '#5a70b8'] : s.p == 'dawn' ? ['#e4cfdc', '#fff1e6'] : ['#dbe7ee', '#ffffff'];
  const at = L.wide ? 1 : .74;
  if (s.w == 'partly') out.push(cloud(x + 22 * at, y + 20 * at, .9 * at, ...pal));
  if (s.w == 'cloudy') out.push(cloud(x + 24 * at, y - 14 * at, at, ...dim), cloud(x - 6 * at, y + 12 * at, 1.15 * at, ...pal));
  if (s.w == 'fog') { // banks of fog that lie across the map, and the app's mark of three short lines
    const m = night ? '#a9c0f5' : s.p == 'dawn' ? '#5d4684' : '#2b5b84', f = night ? '#8d9cd0' : s.p == 'dawn' ? '#fffaf6' : '#ffffff';
    for (const [x, y, w, h, o] of L.wide ? [[600, 262, 230, 46, .8], [420, 214, 170, 34, .7], [650, 150, 150, 26, .5]] : [[90, 300, 170, 40, .8], [280, 306, 110, 26, .8]]) out.push(`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#wfog)" opacity="${o}"/>`);
    out.push(`<defs><radialGradient id="wfog"><stop offset="0" stop-color="${f}"/><stop offset=".5" stop-color="${f}" stop-opacity=".7"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient></defs>`);
    for (const [x, y, z] of L.wide ? [[636, 204, 1.5], [404, 180, 1]] : [[92, 268, 1.1], [168, 280, .9]]) out.push(`<path d="M${x - 20 * z} ${y - 11 * z}h${40 * z}m${-40 * z} ${11 * z}h${40 * z}m${-40 * z} ${11 * z}h${40 * z}" fill="none" stroke="${m}" stroke-width="${4.5 * z}" stroke-linecap="round" opacity=".85"/>`);
  }
  // the label: the app's own words
  const t = L.wide ? 'Drawn, not the real pressure map' : 'Drawn map', f = 19.5, ctx = document.createElement('canvas').getContext('2d'); ctx.font = `600 ${f}px Inter,sans-serif`;
  const w = ctx.measureText(t).width + 16, h = 27, X = L.wide ? L.W - 26 - w : 26, Y = 299;
  out.push(`<rect x="${X}" y="${Y}" width="${w}" height="${h}" rx="7" fill="${night ? '#141c49' : s.p == 'dawn' ? '#fdeee8' : '#f4fafc'}" opacity="${night ? .82 : .86}"/><text x="${X + 8}" y="${Y + 20.5}" font-size="${f}" font-weight="600" fill="${v('--tx')}">${t}</text>`);
  return k.full(L, out.join(''));
}

module.exports = {
  look: 'iso', scene: true, layout: 'scene',
  sets: { iso: { v: 'auto', by: 'pw' } },
  frame: { small: { view: [340, 340], at: [0, 0, 340] }, wide: { view: [728, 764], at: [0, 0, 728] } },
  build: `(draw,k,s,L)=>{let APP;const PLAN=${PLAN},marks=${marks};
${code}
const wet=/rain|snow|storm/.test(s.w);Object.assign(L,L.wide&&innerWidth<500?{wide:false,W:340,H:340}:{wide:true,W:728,H:764},{u:1,q:innerWidth<500?.8:1,z:innerWidth<500?84:128,high:/clear|partly|fog/.test(s.w)});
s={...s,left:false,pres:L.high?1024:1003,amt:.8,wind:{clear:6,partly:8,cloudy:9,fog:3,rain:14,snow:12,storm:22}[s.w]};
return[...APP.build(k,s,L),marks(k,s,L)]}`,
};
