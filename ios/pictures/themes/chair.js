// First chair: one big chair with its two riders in front of the peak, the top station far behind it (not in the small one). The app's own drawing, with its layers moved closer together and a new, steeper rope.
// At night and in a thunderstorm the chair is empty, as in the app. The tower, the other chairs and the near firs are left out.
module.exports = {
  look: 'chair', scene: true, layout: 'scene',
  sets: { chair: { v: 'auto', by: 'pw' } },
  frame: { small: { view: [900, 900], at: [0, 0, 450] }, wide: { view: [728, 764], at: [0, 0, 728] } },
  build: async (draw, k, s, L) => {
    const small = innerWidth === innerHeight, m = small ? 170 / 450 : 364 / L.W, nt = s.p == 'night', dawn = s.p == 'dawn', X = pt => pt / m; // m: points to a unit
    // everything in points of the finished picture
    const Z = small ? { chair: [141, 98], z: .245, st: [52, 146], sz: .62, peak: [112, 78, .82], sun: [150, 30], low: [30, 122], moon: [156.5, 28], bolt: [146, 44, 104, .55], cloud: [-62, 30], flash: 60 }
      : { chair: [226, 46], z: .425, st: [318, 144], sz: .6, peak: [271, 58, 1.2], sun: [243, 24], low: [190, 100], moon: [243, 24], bolt: [322, 56, 146, .7], cloud: [84, 14], flash: 105 };
    const R = { ...L, W: small ? 450 : L.W }, F = { ...L, W: 2000 }, cx = 1000, mx = cx - 713 + (2263 + 120) * .262, my = 540 - 784 * .262; // R the real picture, F the wide page the scene is drawn for; mx, my its station
    const P = a => a.map(X), k2 = { ...k,
      sky: async (s, l, o) => { const e = await k.sky(s, { ...R, hz: l.hz }, { ...o, sunXY: P(dawn ? Z.low : Z.sun), moonXY: P(Z.moon) });
        if (small) for (const x of e) if (x.classList.contains('scl') && x.firstElementChild) x.style.right = '50%';
        if (s.w == 'partly') Object.assign(e.at(-1).style, { marginLeft: `calc(var(--u)*${X(Z.cloud[0])})`, marginTop: `calc(var(--u)*${X(Z.cloud[1])})` }); // the largest cloud, off the sun and moon
        if (s.w == 'storm') e.at(-1).style.marginLeft = `calc(var(--u)*${X(Z.flash)})`; // the cloud lights up over the strike
        return [...e, k.el('')]; },
      bolts: s => k.bolts(s, R, { x: Z.bolt[0] / m / R.W, y0: X(Z.bolt[1]), y1: X(Z.bolt[2]), glow: .7 }).slice(0, 1).map(e => { e.style.scale = Z.bolt[3] + ' 1'; return e; }),
      fog: (s, l, o) => k.fog(s, R, o), fall: s => k.fall(s, R) };
    const [sky, bolts, peak, fog1, , band, wheel, , , ups, ground, , , fog2, fall] = await draw(k2, s, F);
    const [dx, dy] = [X(Z.st[0]) - mx, X(Z.st[1]) - my], move = (...e) => { const b = k.el('scl', `transform:translate(calc(var(--u)*${dx}),calc(var(--u)*${dy}))`); b.append(...e); return b; };
    // the peak, wherever it looks best behind the chair; the moon stands on its left, so at night it is turned round
    const [px, py, pz] = Z.peak; peak.style.left = `calc(var(--u)*${X(px) - 927.5 * .82})`; peak.style.top = `calc(var(--u)*${X(py)})`; peak.style.transformOrigin = `${927.5 * 130 / 2366}% 0`; peak.style.transform = `scale(${nt ? -pz : pz},${pz})`;
    // far woods and the station stay; its ropes and the tower give way to one rope that suits this picture
    const svg = band.firstElementChild, all = [...svg.children], g = all.findIndex(e => e.tagName == 'g'), ro = all[g + 1].getAttribute('fill'); all.slice(g + 1).forEach(e => e.remove());
    const less = (e, x, y) => e.setAttribute('transform', `translate(${x} ${y}) scale(${.86 * Z.sz})`), cy = my + 14; // the crest under the station
    less(all[g], mx, my + 8 * (1 - Z.sz)); wheel.style.scale = Z.sz; wheel.style.transformOrigin = '50% 50%';
    const a = [X(Z.st[0]) - dx, X(Z.st[1]) - dy], c = [X(Z.chair[0]) - dx, X(Z.chair[1]) - dy], e = [c[0] + (c[0] - a[0]) * 1.3, c[1] + (c[1] - a[1]) * 1.3], side = Math.sign(c[0] - a[0]);
    const rope = (p, q, w0, w1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (p[1] - q[1]) / l, ny = (q[0] - p[0]) / l; return k.poly([[p[0] - nx * w0, p[1] - ny * w0], [q[0] - nx * w1, q[1] - ny * w1], [q[0] + nx * w1, q[1] + ny * w1], [p[0] + nx * w0, p[1] + ny * w0]]); };
    // the near firs go, and the hut stands close by the station
    const gs = ground.firstElementChild, hut = [...gs.children].find(e => /^translate/.test(e.getAttribute('transform') || '')); less(hut, mx - 100 * .86 * Z.sz, cy + 6);
    const fir = [...gs.children].findIndex(e => e.getAttribute('opacity') == '.8'); if (fir > 0) [...gs.children].slice(fir).forEach(e => e.remove());
    if (small) { all[g].remove(); hut.remove(); } // too small to see there, and under the words on a small phone; the rope goes on over the crest
    svg.insertAdjacentHTML('beforeend', `<path d="${rope(small ? [a[0] - (c[0] - a[0]) * .3, a[1] - (c[1] - a[1]) * .3] : [a[0] + side * 31 * Z.sz, a[1] + 4], e, .9, 2.2)}" fill="${ro}"/>`);
    // the chair
    const ch = ups[1], st = ch.querySelector('path').getAttribute('fill'), sl = ch.querySelector('[stroke-width="9"]').getAttribute('stroke'), hi = k.mix(ro, '#ffffff', nt ? .1 : .42);
    if (nt || s.w == 'storm') ch.innerHTML = ch.innerHTML.replaceAll(st, hi).replaceAll(sl, k.mix(hi, st, .38)); // dark steel would be lost against a dark sky
    ch.style.transform = `translate(calc(var(--u)*${X(Z.chair[0])}),calc(var(--u)*${X(Z.chair[1])})) scale(${Z.z / m / (.62 * 1.16)}) rotate(-1deg)`;
    return [sky, small ? bolts : null, peak, small ? null : bolts, fog1, small ? move(band) : move(band, wheel), move(ground), fog2, ch, fall];
  },
};
