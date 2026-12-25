// Launch day. One picture of the app's own rocket, whole from nose to pad: in the wide one it stands between the words and the buttons, in the small one at the right edge.
// The scene is drawn on a pretend screen whose horizon is set so that the rocket has the right height; only its top part is used, and all numbers called at() below are points of the widget.
module.exports = {
  look: 'launch', scene: true, layout: 'scene',
  sets: { launch: { v: 'auto', by: 'pw' } },
  frame: { small: { view: [402, 700], at: [0, 98, 402] }, wide: { view: [728, 820], at: [0, 28, 728] } },
  build: async (draw, k, s, L) => {
    const wide = L.wide, m = wide ? L.W / 364 : L.W / 170, at = (x, y) => [x * m, (y + (wide ? 14 : 98 * 170 / 402)) * m], dawn = s.p === 'dawn', night = s.p === 'night';
    // one dawn for sunrise and sunset, and one moon for every night: a saved picture can't follow the real ones
    s = { ...s, rise: true, moon: .5 };
    const partly = s.w === 'partly', light = wide ? at(199, dawn ? 128 : partly ? 74 : 48) : at(dawn ? 111 : 129, dawn ? 122 : partly ? 58 : 40);
    const W = L.W, strike = wide ? 183 : 113, q = { ...k };
    // sun, moon and lightning stand in the open strip between the words and the rocket
    q.moonAt = () => light;
    q.sky = (s, l, o) => { if (o.sunXY) [o.sunXY[0], o.sunXY[1]] = light; return k.sky(s, l, { ...o, sunXY: o.sunXY || light, moonXY: light }); };
    q.bolts = (s, l, o) => k.bolts(s, l, { ...o, x: strike * m / l.W, y0: at(0, wide ? 42 : 76)[1] });
    // the lightning's shine on the water moves with it, and the reeds and the bird, which would stand half behind the large widget's card, are left out
    q.part = (x, y, w, h, b, o = {}) => {
      if (o.cls === 'sflash' && w === 140) x = strike * m - 98;
      const e = k.part(x, y, w, h, b, o);
      if (o.vb === '0 0 150 124' || wide && Math.abs(w - h * 1.5) < .1) e.style.display = 'none';
      return e;
    };
    // no water tower and no far masts behind the words
    q.full = (l, body, defs) => {
      if (wide) {
        let n = 0;
        body = body.replace(/<path d="M104 0L109 [^]*?(?=<\/g>)/, '').replace(/<path d="M[\d.]+ [\d.]+L[\d.]+ [\d.]+H[\d.]+L[\d.]+ [\d.]+Z" fill="[^"]+"\/><path d="M[\d.]+ [\d.]+V[\d.]+" stroke="[^"]+" stroke-width="[\d.]+"\/><path d="M[\d.]+ [\d.]+L[\d.]+ [\d.]+M[\d.]+ [\d.]+L[\d.]+ [\d.]+" stroke="[^"]+" stroke-width="[\d.]+" opacity=".6"\/>/g, a => n++ < 2 ? '' : a);
        if (n < 2) console.warn('launch: the far masts were not found');
      }
      // at night the words are white and lie over the edge of the small one's floodlit rocket: a dimmer rocket spares the sky a dark veil
      if (!wide && night) body = body.replace('<g id="launch-r">', '<g id="launch-r" style="filter:brightness(.66)">');
      return k.full(l, body, defs);
    };
    // u is a pretend size of a unit: with it the scene puts the rocket about 232 points across. A little more width moves the small one's rocket to the edge
    return draw(q, s, wide ? { ...L, hz: 338, u: -11 } : { ...L, hz: 801, W: W + 30 });
  },
};
