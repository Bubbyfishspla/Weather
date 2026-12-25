// The four papers of the Flight chart. Each is drawn by the app's own scenes/chart-*.js on a pretend wide screen, of which the widget is a window: the big rose, the airport or the aircraft then stands where the widget has room for it.
module.exports = {
  quality: 46, look: 'chart', scene: true, layout: 'scene',
  sets: {
    'chart-sectional': { v: 'sectional', by: 'dpw' },
    'chart-ifr': { v: 'ifr', by: 'pw' },
    'chart-tac': { v: 'tac', by: 'pw' },
    'chart-nightops': { v: 'nightops', by: 'pw' },
  },
  frame: { small: { view: [340, 340], at: [0, 0, 340] }, wide: { view: [728, 764], at: [0, 0, 728] } },
  build: async (draw, k, s, L) => {
    // All places below are in points of the widget. q: how many points one of the chart's own units gets. at: where its main feature stands, y: the height the chart itself gives that. gap: the room the feature has, in the chart's units, which sets its size.
    // cloud: single clouds [x, y, half width, half height]. cell: the thundercloud [x, foot, width, height]. note: the right end and the foot of the words "Not for navigation".
    const small = innerWidth < 500, [PW, PH] = small ? [170, 170] : [364, 382], v = s.v, w = s.w, C = k.carto, FAR = 9999;
    const P = { q: .42, at: small ? [143, 138] : [236, 104], cell: small ? [140, 150, 52, 35] : [327, 126, 64, 50], note: small ? [104, 158] : [351, 158], cloud: small ? [[146, 104, 20, 11], [96, 138, 22, 11]] : [[318, 100, 26, 14], [212, 141, 28, 12], [292, 136, 20, 10], [262, 62, 17, 9]],
      ...{ sectional: { y: 212, gap: 244, a: -300, left: -400, rim: 400 },
        ifr: { y: 196, q: small ? .42 : .38, gap: small ? 248 : 543, a: small ? 20 : 93, rim: 500, left: -600 },
        tac: { y: 212, q: .6, gap: 282, at: small ? [134, 134] : [252, 104], left: 90 },
        nightops: { y: 271, q: small ? .38 : .5, gap: 200, at: small ? [138, w === 'storm' ? 230 : 153] : [246, 148], field: small ? [156, 108] : [320, 102] } }[v] }, q = P.q, W = PW / q, H = PH / q, X = n => n / q, off = X(P.at[1]) - P.y;
    const night = v === 'nightops', gx = night ? X(P.field[0]) - 51 : X(P.at[0]) + (v === 'tac' ? 5 : 0), rim = W + (P.rim || 0) - 60, left = P.left || 150, m = night ? W - X(P.at[0]) - 202 : 0;
    // On Night ops the city and its airport move up beside the arc.
    const cy = night && X(P.field[1]) - 38, Y = n => night ? n >= 271 ? n + off : n >= 214 ? cy + (n - 214) / 57 * (271 + off - cy) : cy + (n - 214) * .5 : n + off;
    const words = [[m - 10, -FAR, 0, -FAR + 9], [m - 10, -FAR, -FAR, -FAR + 9], [-FAR, 0, -FAR + 9, 9], [-FAR, -FAR, X(P.a ?? 40), -FAR + 9], ...(small ? [[0, 0, 134, 104], [0, 100, 108, 124]] : [[0, 0, 186, 143]]).map(b => b.map(X))];
    words.pop = () => [0, 0, 0, 0]; words.push = () => 0;
    const old = { ...C }; let cb;
    C.page = () => ({ Y, arc: null, words, open: { gap: [gx - P.gap / 2, 0, gx + P.gap / 2, H], left: [0, 0, left, H], rim: [rim, 0, W, H], right: [0, 0, W, H], band: [0, 0, W, H] } });
    C.station = C.barb = () => ''; // what a station would report belongs to the forecast
    // The weather keeps clear of the words themselves and not of a box round them, with a softer edge, so that it does not end in an upright line.
    const rows = (small ? [[0, 0, 56, 24], [0, 24, 84, 70], [0, 70, 116, 92], [0, 92, 78, 112]] : [[0, 0, 112, 78], [0, 78, 128, 96], [0, 96, 92, 128]]).map(b => b.map(X));
    C.softly = (b, to) => old.softly(rows, to, X(small ? v === 'tac' || night ? 24 : 14 : 44));
    C.sign = (w, x, y, r, ...o) => r === 9 || !small && y * q > 150 ? '' : old.sign(w, x, y, r, ...o);
    C.blob = (n, x, y, a, b, o) => { const c = P.cloud[n % 10]; return n > 19 && n < 40 && w === 'partly' ? c ? old.blob(n, ...c.map(X), o) : old.blob(n, -FAR, 0, a, b, o) : old.blob(n, x, y, a, b, o); };
    C.thunder = (...a) => { cb = cb || a; return { body: '', bolt: () => '', spot: [-FAR, 0, 1] }; };
    let ls; try { ls = (await draw(k, { ...s, wind: 4, gust: 5, moon: .4, rise: true }, { wide: true, W, H, hz: H * .6, u: 1 })).flat().filter(Boolean); } finally { Object.assign(C, old); }
    const e = k.el('', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;transform:scale(${2 * q});--u:1px`); e.append(...ls);
    const all = c => [...e.querySelectorAll(c)], gone = l => l.forEach(x => x && x.remove());
    // the wind sock, the information box and the storm's label. Also the small plane of Sectional and the other aircraft of Night ops, which would stand half behind the card of the large widget.
    gone([...e.children].filter(x => /#f0641e|#f0701e|M31 4C34 4/.test(x.innerHTML) || night && /\b110(px)?\)?$/.test(x.style.width)));
    for (const r of all('rect[fill="#fffaf0"]')) { let n = r.nextElementSibling; while (n && /rect|text/.test(n.tagName)) { const o = n; n = n.nextElementSibling; o.remove(); } r.remove(); }
    for (const p of all('path[stroke-dasharray="14 8"],path[stroke-dasharray="13 7"]')) { for (let i = v === 'sectional' ? 3 : v === 'tac' ? 2 : 1; i--;) gone([p.previousElementSibling]); p.remove(); }
    if (v === 'sectional') gone(all('rect[width="104"]'));
    if (night) { gone(all('circle').filter(c => /#4be38a|#5aa2ff|#ff5a5a|#f065ff/i.test(c.getAttribute('fill')))); for (const p of all('path[stroke="#ff8fcc"]')) gone([p.previousElementSibling, p]); } // how each airport's weather is, and the way round the storm
    if (v === 'ifr') for (const g of all('g[mask*="ifq"]')) while (g.nextElementSibling) g.nextElementSibling.remove(); // the scale of miles along the edge
    if (v === 'tac') { // tanks under the aircraft, a bridge at the very top, and a line between two heights that go below
      gone(all('path').filter(p => /a4.6 4.6/.test(p.getAttribute('d')) || p.getAttribute('stroke') === '#1b2232' && /^(5|1.8|0.9)$/.test(p.getAttribute('stroke-width')) || !small && /h26$/.test(p.getAttribute('d')) && p.getAttribute('d').split(/[ h]/)[1] * q > 152));
      ls[0].style.filter = 'blur(.7px)'; // streets this fine only make the file bigger
      if (small && w === 'partly') [...e.children].filter(x => x.style.opacity === '0.9').forEach((x, i) => { if (i) return x.remove(); Object.assign(x.style, { left: '0', top: '0', translate: `calc(${X(143)}px - 50%) calc(${X(101)}px - 50%)`, scale: '.62' }); });
    }
    const mist = w === 'fog' && (s.v === 'sectional' && s.dark ? '#c3b2f2' : '#5b4a86');
    if (mist && v === 'sectional') { gone(all(`path[stroke="${mist}"]`)); e.append(...k.fog({ ...s, p: s.dark ? 'night' : s.p === 'night' ? 'dawn' : s.p }, { W, H, hz: 0 }, { y: X(small ? 150 : 122), amt: .62 }).flat()); }
    // boxes whose lettering would be too small to read here. The beacon of Sectional keeps its name.
    if (v === 'ifr') for (const r of all('rect').filter(x => !x.closest('mask'))) { if (+r.getAttribute('width') > 100) { let n = r.previousElementSibling; gone([n]); n = r.nextElementSibling; while (n && n.tagName === 'text') { const o = n; n = n.nextElementSibling; o.remove(); } gone([n]); } r.remove(); }
    if (v === 'sectional') for (const t of all('text').filter(t => t.textContent === 'TALLOW')) { const [x, y] = t.getAttribute('transform').match(/[\d.]+/g).map(Number); if (small) gone([t.previousElementSibling, t]); else { t.setAttribute('font-size', 23); t.setAttribute('transform', `translate(${x} ${y + 9})`); } }
    if (night) { gone(all('g[transform*="rotate(450)"]')); const o = e.querySelector('circle[fill="#0b1424"]'); if (o) gone([o.nextElementSibling, o]); }
    // lettering that is too small, comes from the forecast, or would be cut in two by the edge of the medium widget or by the card of the large one
    const lost = all('text').filter(t => { const z = +t.getAttribute('font-size'), y = +t.getAttribute('transform')?.match(/translate\([-\d.]+ ([-\d.]+)/)?.[1] * q; return z * q < 7 || /^\d\d%$|^\d+°$/.test(t.textContent) && night && t.textContent !== '360°' || v === 'sectional' && [20, 26, 44].includes(z) || /KT|^(IFR|IN FOG|OVC|BKN|ICE)$/.test(t.textContent) || !small && y > 160; });
    if (v === 'tac') for (const t of lost) { const a = t.previousElementSibling, b = a?.previousElementSibling; if (a?.tagName === 'path' && b?.tagName === 'path') gone([a, b]); } // a tower goes with its height
    if (v === 'ifr') for (const t of lost.filter(t => t.textContent === 'ICE')) gone([t.previousElementSibling?.previousElementSibling, t.previousElementSibling]);
    gone(lost);
    const css = getComputedStyle(document.querySelector('main')), va = n => css.getPropertyValue('--' + n).trim(), over = [];
    if (cb) { const [x, y, a, b] = P.cell, c = old.thunder('wt', x, y, a, b, { ...cb[5], side: -1, tone: small && s.dark && v === 'sectional' ? cb[5].tone.map(c => k.mix(c, '#0e1a2c', .3)) : cb[5].tone, lw: small ? .8 : 1 }); over.push(c.body + c.bolt()); }
    if (mist && v !== 'tac' && !night) { const at = small ? [152, 118, 9] : v === 'ifr' ? [304, 110, 11] : [322, 104, 13]; over.push((v === 'ifr' ? old.sign('fog', ...at, '#fff', 1, small ? 5 : 6) : '') + old.sign('fog', ...at, mist, 1, small ? 2 : 2.6)); }
    const [nx, ny] = P.note, tw = 88;
    over.push(`<rect x="${nx - tw - 4}" y="${ny - (small ? 9 : 10)}" width="${tw + 8}" height="${small ? 12 : 13.5}" rx="2" fill="${va('base')}" fill-opacity=".86" stroke="${va('tx')}" stroke-opacity=".5" stroke-width=".6"/><text x="${nx - tw / 2}" y="${ny}" text-anchor="middle" textLength="${tw}" font-family="Inter,sans-serif" font-size="10" font-weight="600" fill="${va('tx')}">Not for navigation</text>`);
    return [e, k.el('', 'position:absolute;inset:0', `<svg viewBox="0 0 ${PW} ${PH}">${over.join('')}</svg>`)];
  },
};
