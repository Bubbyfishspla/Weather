// Sky: the app's own gradients (sky() in app.js, and app.css for the three fixed versions), with the weather of the hour drawn softly over them.
// The colours are read from the page, so they follow any change there. Only where they stand is new: a widget is much lower than a screen, so the whole range of a sky is told in the top 200 points and its lowest colour goes on below.
// The app draws no weather over its sky. The widget always has, because it is seen for a second from an arm's length: light or stars, clouds, rain, snow, fog, a bolt. They are faint on the left, under the words, and clearer on the right.
const init = async () => {
  const wide = innerWidth > 200, W0 = innerWidth, H0 = innerHeight, G = wide ? 206 : 170, root = document.documentElement;
  const stars = [...new DOMParser().parseFromString(await (await fetch('stars.svg')).text(), 'image/svg+xml').querySelectorAll('circle')].map(c => ['cx', 'cy', 'r'].map(a => +c.getAttribute(a)));
  const box = document.createElement('div'); box.id = 'wsky'; document.body.append(box);
  const rnd = n => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }, f = n => +n.toFixed(2);
  const X = (small, big) => wide ? big : small;
  // the colours of the page's own background: the linear gradient's stops, and the glow of the radial one over it
  const read = () => {
    const bg = getComputedStyle(document.body, '::before').backgroundImage, [glow, line] = /^radial/.test(bg) ? [bg.slice(0, bg.indexOf('linear-gradient')), bg.slice(bg.indexOf('linear-gradient'))] : ['', bg], col = s => (s.match(/rgba?\([^)]*\)/g) || []).filter(q => !/, 0\)$/.test(q) || /^rgb\(/.test(q));
    if (col(line).length !== 3) throw new Error('the sky has changed: themes/sky.js expects three colours, not ' + line);
    return { line: col(line), glow: col(glow)[0] || 'transparent', lights: col(getComputedStyle(root, '::after').backgroundImage) };
  };
  // a heap of round tops on a flat foot, as one outline: [middle, height of the middle, radius] in parts of its width
  const HEAPS = [[[.13, -.1, .1], [.29, -.19, .15], [.5, -.27, .2], [.7, -.18, .145], [.87, -.09, .095]], [[.11, -.08, .085], [.25, -.17, .125], [.43, -.21, .155], [.62, -.27, .18], [.79, -.15, .13], [.91, -.07, .07]], [[.12, -.09, .095], [.33, -.24, .17], [.55, -.18, .16], [.74, -.13, .12], [.89, -.07, .075]]];
  const heap = (x, y, w, i, flip) => {
    const h = HEAPS[i % 3], c = (a, b, r) => `M${f(a - r)} ${f(b)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0Z`;
    return h.map(([a, b, r]) => c(x + (flip ? 1 - a : a) * w, y + b * w, r * w)).join('') + `M${f(x + .1 * w)} ${f(y)}V${f(y - .13 * w)}H${f(x + .9 * w)}V${f(y)}Z`;
  };
  let id = 0;
  // one cloud: light on its tops, thinning out to nothing at its foot. top and foot are colours
  const cloud = (x, y, w, i, top, foot, o = 1, flip = false, soft = .5) => {
    const n = 'c' + id++, d = heap(x, y, w, i, flip);
    return `<defs><linearGradient id="${n}" x1="0" y1="${f(y - .47 * w)}" x2="0" y2="${f(y + .02 * w)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${top}"/><stop offset=".45" stop-color="${top}" stop-opacity=".72"/><stop offset="1" stop-color="${foot}" stop-opacity="0"/></linearGradient></defs><path d="${d}" fill="url(#${n})" opacity="${o}" style="filter:blur(${soft}px)"/>`;
  };
  const glow = (x, y, rx, ry, c, o, mid = .35) => { const n = 'g' + id++; return `<defs><radialGradient id="${n}"><stop offset="0" stop-color="${c}"/><stop offset=".45" stop-color="${c}" stop-opacity="${mid}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${n})" opacity="${o}"/>`; };
  // the app's own stars, spread over the widget; the bright ones stay away from the words, where they would read as full stops
  const field = (size, x0, y0, end, o, z = 1) => {
    let s = '';
    for (let a = 0; a < 2; a++) for (const [cx, cy, r] of stars) {
      const k = size / 420, x = cx * k + a * size + x0, y = cy * k + y0, words = x < X(118, 178) && y < X(150, 150);
      if (x > W0 || y > end || y < 3 || words && r > .9) continue;
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(.45, r * .62) * z)}" opacity="${f(o * (1 - .75 * y / end) * (words ? .6 : 1))}"/>`;
    }
    return `<g fill="#fff">${s}</g>`;
  };
  const glint = (x, y, r, o) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff" opacity="${o}"/>` + glow(x, y, r * 1.5, r * 1.5, '#fff', o * .45);

  function marks(w, p) {
    const night = p === 'night', dawn = p === 'dawn', o = [], tops = night ? '#c3d0f5' : dawn ? (/clear|partly/.test(w) ? '#ffd9c4' : '#f8dbd3') : '#fff', low = night ? '#8fa2dc' : dawn ? '#ff9f7c' : '#cfe4ff';
    const fair = w === 'clear' || w === 'partly', sx = X(188, 392), sy = X(-22, -30);
    if (fair && p === 'day') { // light that falls in from the corner
      o.push(glow(X(160, 330), X(0, 2), X(120, 190), X(110, 150), '#ffecb4', X(.24, .36)));
      const n = 'r' + id++, R = X(230, 430); o.push(`<defs><radialGradient id="${n}" cx="${sx}" cy="${sy}" r="${R}" gradientUnits="userSpaceOnUse"><stop offset=".08" stop-color="#ffe9ae" stop-opacity="${X(.3, .4)}"/><stop offset=".5" stop-color="#ffe3a0" stop-opacity="${X(.13, .15)}"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient></defs><g fill="url(#${n})" style="filter:blur(${X(2.6, 3.6)}px)">`);
      for (const [a, d] of [[99, 3], [110, 4.4], [122.5, 3.4], [134, 5], [147, 3.6], [159, 4.6], [171, 3]]) { const q = v => { const t = v * Math.PI / 180; return `${f(sx + R * Math.cos(t))} ${f(sy + R * Math.sin(t))}`; }; o.push(`<path d="M${sx} ${sy}L${q(a - d)}L${q(a + d)}Z"/>`); }
      o.push('</g>');
    }
    if (fair && dawn) { // the sun just under the edge of the land, and thin bars of cloud lit from below
      const cx = X(132, 270), cy = X(172, 172);
      o.push(glow(cx, cy, X(120, 210), X(74, 82), '#ffb866', X(.5, .62)), glow(cx, cy, X(52, 86), X(34, 40), '#ffe0a0', X(.4, .55)));
      for (const [x, y, l, h, a] of wide ? [[232, 128, 150, 3.4, .5], [286, 118, 100, 2.4, .36], [170, 141, 150, 3, .4], [262, 148, 130, 3.6, .55], [330, 98, 90, 2.4, .26], [196, 107, 80, 2, .2]] : [[124, 126, 92, 2.8, .42], [150, 115, 60, 2, .3], [82, 138, 96, 2.6, .32], [142, 146, 80, 3, .42]]) o.push(`<ellipse cx="${x}" cy="${y}" rx="${l / 2}" ry="${h / 2}" fill="#ffcf9a" opacity="${a}" style="filter:blur(.7px)"/>`);
    }
    if (fair && night) {
      o.push(glow(X(150, 318), X(20, 30), X(100, 160), X(90, 120), '#aabeff', .2));
      o.push(`<g opacity="${w === 'partly' ? .85 : 1}">` + field(X(230, 300), X(-30, 8), X(0, -14), X(168, 200), .95, X(.95, 1.1)) + '</g>');
      for (const g of wide ? [[253, 98, 6, .95], [337, 82, 5, .85], [188, 88, 4.4, .75], [258, 148, 4, .65], [204, 28, 4.4, .8]] : [[146, 62, 4.8, .9], [156, 122, 3.6, .7], [118, 92, 3, .6]]) if (w === 'clear' || g[1] < 89 && g[0] < 300) o.push(glint(...g));
    }
    if (dawn && !fair && w !== 'storm') o.push(glow(X(136, 280), X(178, 186), X(120, 210), X(74, 88), '#ffb48c', X(.3, .42))); // under a cover the sun only warms the lowest part
    if (w === 'partly') {
      const a = (night ? .5 : dawn ? .62 : .78) * X(.72, 1);
      for (const [x, y, z, i, k, fl] of wide ? [[196, 150, 128, 0, .62], [268, 118, 118, 1, .95], [140, 40, 62, 2, .3, true]] : [[62, 154, 92, 0, .5], [100, 118, 84, 1, .85]]) o.push(cloud(x, y, z, i, tops, low, a * k, fl));
    }
    if (/cloudy|rain|snow|storm/.test(w)) { // a full cover: banks one behind the other, each a little clearer than the last
      const deep = w !== 'cloudy', a = (night ? .3 : dawn ? .42 : .42) * (deep ? .85 : 1) * X(.75, 1), t = w === 'storm' ? '#9a90c4' : tops, l = w === 'storm' ? '#5d5490' : low;
      const L = wide ? (deep ? [[-40, 34, 210, 1, .3], [120, 40, 190, 0, .5], [232, 52, 190, 2, .7], [86, 62, 150, 2, .3, true], [176, 82, 176, 1, .85], [270, 84, 130, 0, .7]]
        : [[-50, 52, 220, 1, .3], [108, 92, 200, 0, .42], [236, 92, 190, 2, .7], [10, 128, 190, 0, .24, true], [160, 126, 170, 1, .8], [250, 164, 180, 0, .95], [104, 176, 170, 2, .5]])
        : (deep ? [[-34, 34, 130, 1, .3], [54, 40, 130, 0, .6], [18, 62, 96, 2, .3], [88, 72, 110, 1, .85]]
        : [[-40, 56, 140, 1, .3], [60, 64, 140, 0, .55], [-20, 128, 130, 2, .25], [76, 112, 116, 1, .8], [44, 160, 150, 0, .7]]);
      for (const [x, y, z, i, k, fl] of L) o.push(cloud(x, y, z, i, t, l, a * k, fl, .8));
    }
    if (w === 'rain' || w === 'storm') { // two depths of streaks out of the clouds, thicker on the right
      const n = 'd' + id++, st = w === 'storm', m = X(st ? 34 : 62, st ? 90 : 126); o.push(`<defs><linearGradient id="${n}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9dcff" stop-opacity="0"/><stop offset="1" stop-color="#c6e2ff"/></linearGradient></defs>`);
      const cols = wide ? 18 : 10;
      for (let i = 0; i < m; i++) {
        const near = i % 3 === 0, c = i % cols, r = Math.floor(i / cols), x = (c + .15 + .7 * rnd(i + 3)) / cols * (W0 + 30), y = X(56, 66) + (r + rnd(i + 90) * .9) / Math.ceil(m / cols) * (H0 - X(56, 66)), len = near ? X(15, 18) : X(9, 11), side = Math.min(1, Math.max(0, (x - X(20, 90)) / X(110, 170)));
        o.push(`<path d="M${f(x)} ${f(y)}l${f(-len * .3)} ${f(len)}h${near ? 1.8 : 1.1}l${f(len * .3)} ${f(-len)}Z" fill="url(#${n})" opacity="${f((near ? .85 : .5) * (.28 + .72 * side) * (night ? .8 : 1) * (st ? .7 : 1))}"/>`);
      }
    }
    if (w === 'snow') {
      const cols = wide ? 14 : 8, m = X(34, 112);
      for (let i = 0; i < m; i++) {
        const c = i % cols, r = Math.floor(i / cols), x = (c + .1 + .8 * rnd(i + 11)) / cols * W0, y = X(44, 50) + (r + rnd(i + 70)) / Math.ceil(m / cols) * (H0 - X(44, 50)), z = [1, 1.5, 2.1, 1.2, 2.8][i % 5] * X(.9, 1), side = Math.min(1, Math.max(0, (x - X(20, 90)) / X(110, 170)));
        if (side < .45 && z > 1.8) continue;
        o.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(z)}" fill="#fff" opacity="${f((z > 2.3 ? .5 : .8) * (X(.22, .3) + .7 * side) * (night ? .8 : 1) * X(.8, 1))}" style="filter:blur(${z > 2.3 ? .9 : .25}px)"/>`);
      }
      const flake = (x, y, r, a, t) => `<g transform="translate(${x} ${y}) rotate(${t})" stroke="#fff" stroke-width="${f(r * .13)}" stroke-linecap="round" fill="none" opacity="${a}">${[0, 60, 120, 180, 240, 300].map(q => `<path transform="rotate(${q})" d="M0 0V${-r}M0 ${f(-r * .62)}l${f(r * .27)} ${f(-r * .24)}M0 ${f(-r * .62)}l${f(-r * .27)} ${f(-r * .24)}"/>`).join('')}</g>`;
      for (const q of wide ? [[327, 86, 14.5, .85, 12], [187, 90, 9, .6, -8], [252, 146, 9.5, .7, 20], [350, 152, 7, .5, 4]] : [[146, 88, 10.5, .8, 12], [120, 124, 7.5, .6, -8], [156, 146, 6, .5, 20]]) o.push(flake(...q));
    }
    if (w === 'fog') { // sheets of mist: a soft upper edge, thinning out below, each shifted against the last
      const c = night ? '#b6c3da' : dawn ? '#ffe9dc' : '#fff', a = night ? .26 : .3, ys = wide ? [58, 84, 110, 136, 162, 204, 250, 300, 346] : [52, 78, 104, 130, 154];
      ys.forEach((y, j) => {
        const n = 'f' + id++, A = X(3.4, 4.6), h = X(26, 30), P = X(150, 230), q = j * 1.9; let d = '';
        for (let x = -10; x <= W0 + 10; x += 6) d += `${d ? 'L' : 'M'}${x} ${f(y + A * Math.sin(x / P * 6.283 + q) + A * .4 * Math.sin(x / P * 15 + q * 2))}`;
        const e = X([.1, .55, 1], [.2, .62, 1]);
        o.push(`<defs><linearGradient id="${n}" x1="0" y1="${y - A}" x2="0" y2="${y + h}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient><linearGradient id="${n}m"><stop offset="0" stop-color="#fff" stop-opacity="${j % 2 ? .34 : .16}"/><stop offset="${e[0]}" stop-color="#fff" stop-opacity=".3"/><stop offset="${e[1]}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${j % 2 ? .55 : 1}"/></linearGradient><mask id="${n}k" maskUnits="userSpaceOnUse" x="-20" y="0" width="${W0 + 40}" height="${H0}"><rect x="-20" width="${W0 + 40}" height="${H0}" fill="url(#${n}m)"/></mask></defs><g mask="url(#${n}k)"><path d="${d}V${y + h}H-10Z" fill="url(#${n})" opacity="${a}" style="filter:blur(1.1px)"/></g>`);
      });
    }
    if (w === 'storm') {
      const [x, y, z, t] = wide ? [322, 60, .92, .92] : [144, 66, .38, .66];
      o.push(glow(x, y - 6, X(56, 96), X(40, 56), '#b9a4ff', X(.4, .55)), `<g transform="translate(${x} ${y}) scale(${z} ${t})"><path d="M6-10L-13 26H-1L-11 62L20 15H6L17-10Z" fill="#ffc861" opacity="${X(.25, .45)}" style="filter:blur(5px)"/><path d="M6-10L-13 26H-1L-11 62L20 15H6L17-10Z" fill="#ffd98a" stroke="#ffd98a" stroke-width="${X(.5, 1.6)}" stroke-linejoin="round"/></g>`);
    }
    return o.join('');
  }

  const fixed = { // the three versions that don't follow the weather
    golden: c => [glow(X(134, 276), X(176, 178), X(150, 250), X(100, 112), c.glow, 1.0, .5), glow(X(134, 276), X(178, 176), X(60, 104), X(34, 44), '#ffd28a', X(.4, .55)),
      ...(wide ? [[238, 122, 170, 3.4, .42], [300, 110, 110, 2.4, .3], [186, 136, 150, 3, .3], [268, 144, 150, 3.8, .46], [330, 92, 100, 2.2, .2]] : [[124, 122, 96, 2.8, .36], [150, 110, 64, 2, .26], [88, 134, 96, 2.4, .26], [138, 144, 92, 3, .36]]).map(([x, y, l, h, a]) => `<ellipse cx="${x}" cy="${y}" rx="${l / 2}" ry="${h / 2}" fill="#ffc98c" opacity="${a}" style="filter:blur(.7px)"/>`)],
    twilight: c => [glow(X(110, 250), X(184, 196), X(150, 270), X(80, 96), c.glow, 1.25, .5), field(X(230, 300), X(-30, 8), X(0, -14), X(160, 190), .95, X(1, 1.15)), ...(wide ? [[253, 98, 6, .95], [337, 82, 5, .85], [188, 88, 4.4, .7], [204, 28, 4.4, .8]] : [[146, 62, 4.8, .9], [156, 118, 3.4, .6]]).map(g => glint(...g))],
    aurora: c => { // the app's four lights, and in them two curtains that hang in folds, in the same colours
      const [g, pale, violet, pink] = c.lights, solid = q => q.replace(/rgba?\(([^,]+,[^,]+,[^,)]+).*/, 'rgb($1)'), al = q => +(q.match(/,\s*([\d.]+)\)$/) || [0, 1])[1], out = [];
      for (const [q, x, y, rx, ry] of wide ? [[g, 176, 96, 170, 96], [pale, 262, 62, 130, 80], [violet, 330, 120, 150, 110], [pink, 40, 176, 130, 60]] : [[g, 96, 92, 96, 78], [pale, 130, 52, 74, 60], [violet, 160, 110, 84, 86], [pink, 14, 160, 70, 46]]) out.push(glow(x, y, rx, ry, solid(q), al(q) * X(.8, .85), .42));
      const n = 'u' + id++; out.push(`<defs><linearGradient id="${n}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${solid(pale)}" stop-opacity="0"/><stop offset=".07" stop-color="${solid(pale)}"/><stop offset=".28" stop-color="${solid(g)}" stop-opacity=".62"/><stop offset=".62" stop-color="${solid(violet)}" stop-opacity=".34"/><stop offset="1" stop-color="${solid(violet)}" stop-opacity="0"/></linearGradient></defs>`);
      for (const [x0, x1, y0, amp, tall, a, q] of wide ? [[96, 380, 92, 13, 92, .34, 2.2], [150, 390, 142, 17, 118, .72, 0]] : [[40, 180, 84, 8, 70, .3, 2.2], [66, 184, 138, 11, 92, .62, 0]]) {
        let d = '';
        for (let i = 0; i <= 150; i++) { // each fold is a strip that leans on the last; where the curtain turns towards the eye it is brighter
          const t = i / 150, x = x0 + (x1 - x0) * (t + .035 * Math.sin(t * 19 + q)), y = y0 + amp * Math.sin(t * 7.5 + q) + amp * .3 * Math.sin(t * 19 + q * 2), h = tall * (.72 + .28 * Math.sin(t * 11 + q) + .12 * rnd(i + q * 50)), b = (.5 + .5 * Math.sin(t * 19 + q + 1.2)) * .6 + .28 + .22 * rnd(i * 3 + q * 9), side = Math.min(1, t / .35, (1 - t) / .06 + .4);
          d += `<rect x="${f(x)}" y="${f(y - h)}" width="${f((x1 - x0) / 95)}" height="${f(h)}" fill="url(#${n})" opacity="${f(a * b * side * .62)}"/>`;
        }
        out.push(`<g style="filter:blur(${q ? 2.2 : 1.1}px)">${d}</g>`);
      }
      return out.concat(`<g opacity=".8">${field(X(230, 300), X(-30, 8), X(0, -14), X(168, 200), .8, X(.9, 1))}</g>`);
    },
  };
  const real = paintSky;
  window.paintSky = () => {
    real();
    const c = read(), C = W.current, k = C.weather_code, near = [W.daily.sunrise[T], W.daily.sunset[T]].some(t => Math.abs(new Date(C.time) - new Date(t)) < 27e5), v = root.dataset.v;
    const w = k >= 95 ? 'storm' : k >= 71 && k <= 77 ? 'snow' : k >= 51 ? 'rain' : k >= 45 ? 'fog' : k === 3 ? 'cloudy' : k ? 'partly' : 'clear', p = near ? 'dawn' : C.is_day ? 'day' : 'night';
    box.style.cssText = `position:fixed;inset:0;z-index:-1;overflow:hidden;background:linear-gradient(${c.line[0]},${c.line[1]} ${G * .55}px,${c.line[2]} ${G}px)`;
    id = 0;
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W0}" height="${H0}" viewBox="0 0 ${W0} ${H0}" style="display:block">${(fixed[v] ? fixed[v](c).join('') : marks(w, p))}</svg>`;
  };
};

module.exports = {
  look: 'sky', scene: false, layout: 'arc',
  sets: { 'sky-live': { v: 'live', by: 'pw' }, 'sky-golden': { v: 'golden' }, 'sky-twilight': { v: 'twilight' }, 'sky-aurora': { v: 'aurora' } },
  frame: { small: { view: [170, 170], at: [0, 0, 170] }, wide: { view: [364, 382], at: [0, 0, 364] } },
  // the app's own lights (html::after) go behind the picture and are drawn again in it. The button that skips to the page's text stands above a page of any usual width, but not above one this narrow
  css: '#wsky,#wsky *{visibility:visible!important} html::after,.skip{display:none!important}',
  init,
};
