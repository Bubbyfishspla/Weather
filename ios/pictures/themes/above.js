// Above the clouds: one plane, large and whole, over the sea of cloud (or over the fields when it is clear), with the horizon and the sun or moon behind it.
// The scene draws itself (scenes/above.js decides how each kind of weather looks from up there); here its plane is brought closer and to the right, and the sun and moon are moved clear of the words and the buttons.
module.exports = {
  look: 'above', scene: true, layout: 'scene',
  sets: { above: { v: 'auto', by: 'pw' } },
  // in both shapes the horizon lies 116 points down
  frame: { small: { view: [402, 874], at: [0, 28, 402] }, wide: { view: [364, 420], at: [0, 30, 364] } },
  build: async (draw, k, s, L) => {
    const wide = L.wide, far = wide ? 1.5 : 1; // the wide one is drawn from further back, so more of the clouds is in sight between the horizon and the medium widget's edge
    L.W *= far; L.H *= far; L.u /= far;
    const hz = k.f(L.H * .347), pt = L.W / (wide ? 364 : 170), top = wide ? 30 : 11.85, X = x => x * pt, Y = y => (top + y) * pt; // points of the widget to units
    const day = s.p == 'day', dawn = s.p == 'dawn', night = s.p == 'night', storm = s.w == 'storm', fog = s.w == 'fog', rain = s.w == 'rain';
    s.moon = .42; // always the same moon: a picture can't follow its phases
    // the sun, or the moon, between the words and the plane
    const sx = X(wide ? storm ? 204 : 212 : 147), sun = [sx, dawn ? fog ? hz - X(wide ? 20 : 14) : hz - X(4) : Y(wide ? 80 : 66)], moon = wide ? [sx, Y(78)] : [X(157), Y(25)];
    const kk = { ...k, moonAt: () => moon,
      sky: async (s, L, o) => { const l = await k.sky(s, L, { ...o, sunXY: o.sunXY[0] < 0 ? o.sunXY : sun, moonXY: moon }); if (wide) for (const e of l) if (e.classList.contains('scp')) e.style.scale = 1.4; return l; },
      el: (c, css, ...a) => { const e = k.el(c, css, ...a); if (css.includes(`height:${k.U(250)};background:linear`)) e.style.opacity = .6; if (css.includes('closest-side,rgba(255,240,196')) e.style.left = k.U(sx - parseFloat(css.match(/width:[^\d]*([\d.]+)/)[1]) / 2); return e; } }; // less haze, as the clouds nearest the horizon are most of what shows; and the sun's light on the clouds goes with the sun
    const all = (await draw(kk, s, L)).slice(), fly = all.splice(wide ? -6 : storm ? -3 : -4), [liner, jet, prop] = wide ? [fly[1], fly[2], fly[4]] : storm ? [null, fly[1]] : [fly[1]];
    if (storm) { // one thunderhead, on the right, lit from inside
      const T = all[2].slice(1); all[2] = T; T.forEach((e, i) => { if (!wide) { e.style.transformOrigin = '50% 100%'; e.style.transform = `translateX(${k.U(X(18))}) scale(.8)`; if (night) e.style.filter = 'brightness(.85)'; } else e.style.translate = k.U(-X(18)); if (i) e.style.setProperty('--o', i > 1 ? .3 : wide || !night ? 1 : .5); });
    }
    if (rain) all[2] = all[2].slice(0, 1); // no cloud tower behind the words
    if (fog && !wide) all.splice(4, 1); // only the far hills: the near ones would just peek in at the bottom
    if (fog && wide) for (const e of all[4]) e.style.translate = k.U(-X(34)); // the radio mast stood in the words
    if (day && s.w == 'cloudy') { const g = all.pop(); if (wide) { g.style.left = k.U(X(296) - 64); g.style.top = k.U(Y(146) - 64); all.push(g); } } // the drone's shadow in its ring of colours
    // a plane at x, y (the middle of its box, in points), z times the size it has in the scene
    const put = (e, x, y, z) => { const n = q => parseFloat(e.style[q].match(/[\d.]+/)[0]), w = n('width'), h = n('height'); z *= far; e.style.top = k.U(Y(y) - h * z / 2); e.style.transform = `translate3d(${k.U(X(x) - w * z / 2)},0,0) scale(${z})`; e.style.transformOrigin = '0 0'; return e; };
    if (wide) all.push(put(prop, 212, 149, .85), storm ? put(jet, 286, 104, 1.7) : put(liner, 252, 102, 1.3));
    else all.push(storm ? put(jet, 102, 146, 1.9) : put(liner, 82, 146, 1.8));
    return all;
  },
};
