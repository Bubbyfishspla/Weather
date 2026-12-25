// Plains: the red tractor stands in the middle, just clear of the words, and the hay at the right, with the chosen field in front of them.
// Everything is the app's own drawing (scenes/plains.js); only the horizon, the sizes and the places differ, because a widget is much lower than a screen.
module.exports = {
  look: 'plains', scene: true, layout: 'scene',
  // the place and the temperature may be long, but beside the tractor the words end before it (see words in Views.swift)
  words: { wide: [[.03, .03, .51, .2], [.03, .2, .38, .375]] }, soft: .03,
  sets: Object.fromEntries(['wheat', 'grass', 'corn', 'sunflower'].map(f => ['plains-' + f, { v: 'auto', set: { field: f }, by: 'pw' }])),
  // both pretend screens are 764 points high, so a unit of the drawing is .849 points there; the width of at sets how big the plants come out
  frame: { small: { view: [764, 764], at: [270, 0, 230] }, wide: { view: [728, 764], at: [40, 0, 520] } },
  build: async (draw, k, s, L) => {
    const sm = L.W > 880, corn = s.field === 'corn', sunf = s.field === 'sunflower', tall = corn || sunf, fair = /clear|partly/.test(s.w), [cx, cw, pw] = sm ? [270, 230, 170] : [40, 520, 364];
    // from points of the finished widget to units of the drawing
    const p = pw / cw * L.u, X = x => x / p + cx / L.u, Y = y => y / p, hz = Y(sm ? (tall ? 127 : 124) : tall ? 126 : 130), M = { ...L, hz };
    const set = (e, o) => { for (const [n, v] of Object.entries(o)) e.style[n] = k.U(v); return e; };
    const sun = s.p === 'dawn' ? (sm ? [134, 111] : [250, 110]) : sm ? [140, 34] : [226, 40], night = s.p === 'night', moon = sm ? [158.5, 25] : [228, 40];
    const kit = { ...k,
      sky: (s, L, o) => k.sky(s, L, { ...o, few: 0, sunXY: [X(sun[0]), Y(sun[1])], moonXY: [X(moon[0]), Y(moon[1])] }),
      bolts: (s, L, o) => k.bolts(s, L, { ...o, x: .5, x2: .5, y0: 0, y1: 450, glow: sm ? .3 : .6 }).slice(0, 1),
      fog: (s, L) => k.fog(s, L, { amt: night ? .5 : .62 }),
    };
    const [sky, bolts, land, things, fog, air, near, fall] = await draw(kit, s, M);
    // bright stars between the words would read as full stops
    if (night && fair) for (const c of [sky[1], sky[2]].flatMap(e => [...e.querySelectorAll('circle')])) if (+c.getAttribute('r') > 1.1 && +c.getAttribute('cx') < X(sm ? 150 : 180) && +c.getAttribute('cy') < Y(128)) c.remove();
    // on the small one the moon is smaller, in the corner beyond the words, which its light would drown
    if (sm && night && fair) [[3, 110], [4, 16]].forEach(([i, r]) => set(sky[i], { left: X(moon[0]) - r, top: Y(moon[1]) - r, width: r * 2, height: r * 2 }));
    // clouds: one before the sun, the others clear of the words. [which, middle, base, width] in points
    if (s.w === 'partly') {
      const all = sky.splice(-14), dawn = s.p === 'dawn';
      for (const [i, x, y, w] of (sm ? [night ? [13, 146, 50, 44] : [13, 156, 62, 62], [12, 78, 13, 74], !dawn && [9, 152, 100, 26]] : [[13, 262, 68, 82], [12, 150, 27, 66], [11, 330, 26, 84], [10, 34, 13, 70], [9, 345, 90, 40], !dawn && [8, 252, 108, 30]]).filter(Boolean)) {
        const e = all[i], r = parseFloat(e.style.height.match(/[\d.]+(?=\))/)) / parseFloat(e.style.width.match(/[\d.]+(?=\))/)), W = w / p;
        set(e, { width: W, height: W * r, top: Y(y) - W * r }); e.style.setProperty('--x', k.U(X(x) - W / 2)); sky.push(e);
      }
    }
    // a drawing of w x h units whose point ox,oy stands on x,y, z times its size
    const stand = (e, x, y, z, [w, h, ox, oy]) => set(e, { left: X(x) - ox * z, top: Y(y) - oy * z, width: w * z, height: h * z });
    const [tr, hay] = things, T = sm ? (tall ? [163, 162, 42] : [161, 163, 45]) : tall ? [146, 143, 66] : [147, 152, 70], B = sm ? [46, 160, 40] : tall ? [326, 141, 50] : [326, 150, 54];
    stand(tr, T[0], T[1], T[2] / p / 167, [520, 195, sm ? 480 : 40, 180]); if (sm) tr.style.transform = 'scaleX(-1)'; // on the small one it faces left, so its low end is under the words
    stand(hay, B[0], B[1], B[2] / p / 183, [310, 205, 155, 190]);
    for (const e of bolts) stand(e, sm ? 151 : 254, sm ? 122 : 126, (sm ? 66 : 98) / p / 450, [420, 450, 190, 450]); // the strike comes down clear of the words
    // a few plants of the field right in front, from the ones the app has in its corners: [which, middle, top, height] in points
    const front = [];
    if (tall) {
      const src = (s.w === 'partly' ? (await draw(kit, { ...s, w: 'clear' }, M))[6] : near).map(e => e.querySelector('canvas'));
      const at = corn ? (sm ? [[0, 52, 130, 56], [3, 84, 136, 52], [2, 22, 125, 62], [1, 118, 149, 48], [0, 152, 151, 48]] : [[1, 92, 137, 60], [2, 246, 137, 58], [3, 14, 131, 64], [0, 52, 135, 62], [3, 134, 134, 62], [1, 318, 150, 46]])
        : sm ? [[0, 58, 138, 62], [1, 22, 130, 70], [2, 95, 143, 60], [3, 128, 151, 54], [0, 157, 150, 54]] : [];
      for (const [i, x, y, h] of at) {
        const a = src[i], c = k.canvas(a.width, a.height), H = h / p, W = H * a.width / a.height; c.getContext('2d').drawImage(a, 0, 0);
        front.push(k.image(c, X(x) - W / 2, Y(y), W, H));
      }
    }
    // an ear of corn, its husk pulled open, so the field reads as corn at this size: [x, y of its foot, height, lean]
    if (corn && s.w !== 'snow') {
      const [k0, k1, k2, h0, h1, h2] = k.pick(s, { dawn: 'fccd6d fcae3e e28f31 efd180 c3b65c 949648', 'dawn-grey': 'f3cd90 e2af62 c59151 dccf9f b5b379 8b9360', 'dawn-rain': 'd4c094 c3a36a a88757 c3c1a0 a0a67c 7a8762', day: 'ffe27a f2b92e d08f1c d8e89c a5c662 6f9c44', 'day-grey': 'ebdc9c dab963 bd964f d2deb1 a8bf82 7d9b64', 'day-rain': 'd5cc97 c3ad66 a78c51 c0cea7 9bb07d 728d60', 'day-storm': 'a59c60 857838 6a5a2c 7d8259 5f6b40 444f30', night: 'a39a68 7f7650 5c5548 5a7090 465f70 334556', 'night-storm': '7f7a5c 625c48 48443c 4a5a6c 3a4a55 2b3a42' }).split(' ').map(c => '#' + c);
      let g = ''; for (let i = 0; i < 9; i++) for (let j = -2; j < 3; j++) g += `<ellipse cx="${j * 6.2 * (1 - (i / 11) ** 3)}" cy="${6 - i * 6.6}" rx="2.7" ry="2.9"/>`;
      const cob = `<path d="M-15 8C-18 -22 -10 -50 0 -56C10 -50 18 -22 15 8Z" fill="${k1}"/><path d="M4 8Q9 -30 0 -56C10 -50 18 -22 15 8Z" fill="${k2}" opacity=".7"/><g fill="${k0}">${g}</g><path d="M0 30C-20 22 -27 0 -23 -30C-19 -14 -10 0 4 28Z" fill="${h0}"/><path d="M0 30C-22 24 -30 4 -23 -30C-23 -6 -14 10 0 30Z" fill="${h1}"/><path d="M0 30C20 22 27 0 23 -34C19 -14 10 0 -4 28Z" fill="${h1}"/><path d="M0 30C22 24 30 4 23 -34C23 -6 14 10 0 30Z" fill="${h2}"/><path d="M0 30C-13 18 -13 4 -3 -12C8 2 12 18 0 30Z" fill="${h1}"/><path d="M0 30Q-3 10 -3 -10" fill="none" stroke="${h0}" stroke-width="1.6"/>`;
      for (const [x, y, h, a] of sm ? [[37, 167, 30, -14], [68, 169, 27, 13]] : [[34, 168, 29, -12], [74, 170, 27, 14], [115, 169, 28, -10], [252, 169, 28, 13], [300, 171, 22, -12]]) {
        const z = h / p / 88; front.push(k.part(X(x) - 45 * z, Y(y) - 75 * z, 90 * z, 110 * z, `<g transform="rotate(${a} 0 30)">${cob}</g>`, { vb: '-45 -65 90 110' }));
      }
    }
    // below the medium widget lies the card of the large one: the field goes on there out of focus
    const soft = sm ? null : k.el('scl', `top:${k.U(Y(174))};backdrop-filter:blur(9px);mask-image:linear-gradient(transparent,#000 ${k.U(Y(22))})`);
    // the few dry sunflowers left in the snow would be cut by the lower edge: snow lies there instead
    if (soft && sunf && s.w === 'snow') soft.style.background = `linear-gradient(transparent,${k.pick(s, { 'dawn-snow': '#e3d7cc', 'day-snow': '#e4eaf1', 'night-snow': '#4f5c8c' })} ${k.U(Y(70))})`;
    return [sky, bolts, land, tr, sm && tall ? null : hay, front, fog, fair ? null : air.filter(e => !e.classList.contains('sflash')), soft, fall];
  },
};
