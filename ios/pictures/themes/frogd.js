// Frog valley: the cloud frog whole, from its eyes to its smile, between a row of words above it and one below. The same place and size in the drawn and in the photo version.
// Drawn: the app's own drawing, seen from a little further away, with the big cloud moved aside and the pale hills under the lower words.
// Photo: the app's own three pictures for sunrise, day and night (bg/). They are upright and end at the frog's right cheek, so for this shape the missing cheek, sky and wood are made from the photo itself, once and before any picture is taken.
module.exports = {
  look: 'frogd', scene: false, layout: 'frog',
  sets: { 'frogd-drawn': { v: 'auto', by: 'p' }, 'frogd-photo': { v: 'photo', by: 'p' } },
  frame: { small: { view: [340, 340], at: [0, 0, 340] }, wide: { view: [728, 764], at: [0, 0, 728] } },
  // the veil over the drawn land is finish.py's work, and at night the glow in the sky has no moon in it
  css: 'canvas.wf{display:none}'+['dawn','day','night'].map(p=>`html[data-sky=${p}] canvas.wf.${p}{display:block}`).join('')+'html[data-look=frog][data-sky=day] main{--base:#ecf3f7!important}#frv::after{display:none!important}#frv *{animation:none!important}html[data-look=frogd][data-sky=night]{--page:linear-gradient(#1b2647,#2b3a66 50%,#3e5584)!important}',
  init: async () => {
    const small = innerWidth < 500, photo = document.documentElement.dataset.look === 'frog';
    if (photo) {
      // Z: the part of the photo in view. The photo ends at the frog's right cheek, so the land and sky beyond its edges are made from the photo itself.
      const Z = small ? [78, 0, 988, 988] : [-274, 10, 1693, 1777], D = devicePixelRatio, cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), O = 300, U = 1760;
      const word = small ? [44, 60, 98, 118, 165] : [44, 60, 114, 136, 172]; // points of the widget between which the haze fades: out below the upper words, in above the lower ones, and to a trace below
      for (const [p, n, fog, up, low] of [['dawn', 'frog-dawn-tall', '255,240,236', .3, .6], ['day', 'frog-tall', '236,243,247', .5, .64], ['night', 'frog-night-tall', '14,20,42', 0, 0]]) {
        const im = new Image(); im.src = 'bg/' + n + '.webp'; await im.decode();
        const W = im.naturalWidth, H = im.naturalHeight, c = cv(U, H), g = c.getContext('2d');
        const lay = (draw, ...fade) => {
          const t = cv(U, H), q = t.getContext('2d'); q.translate(O, 0); draw(q); q.resetTransform();
          if (fade.length) { const l = q.createLinearGradient(...fade); l.addColorStop(0, '#000'); l.addColorStop(1, '#0000'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = l; q.fillRect(0, 0, U, H); }
          g.drawImage(t, 0, 0);
        };
        const turned = (q, x) => { q.translate(x, 0); q.scale(-1, 1); }; // seen in a mirror that stands at x / 2
        const photo = q => { q.save(); turned(q, 0); q.drawImage(im, 0, 0, 110, H, 0, 0, 290, H); q.restore(); q.drawImage(im, 0, 0); }; // to the left the clouds and the wood go on
        const wide = q => { photo(q); q.save(); turned(q, 2 * W); q.drawImage(im, 0, 0); q.restore(); };
        lay(q => { turned(q, 1144); photo(q); }); // the frog's right cheek is its left one
        lay(photo, W - 70 + O, 0, W + O, 0);
        lay(wide, 0, 200, 0, 275); // above it the blue sky goes on
        const wood = cv(358, H), f = wood.getContext('2d'), l = f.createLinearGradient(0, 0, 70, 0); l.addColorStop(0, '#0000'); l.addColorStop(1, '#000'); f.drawImage(im, -(W - 358), 0); f.globalCompositeOperation = 'destination-in'; f.fillStyle = l; f.fillRect(0, 0, 358, H);
        lay(q => { photo(q); for (const [x, y] of [[W - 60, 40], [W + 228, -30]]) q.drawImage(wood, x, y); }, 0, 780, 0, 690); // below it the wood does
        if (p === 'night') { // a little more moonlight on the frog, which is far smaller here than in the app
          const t = cv(U, H), q = t.getContext('2d'); q.filter = 'brightness(1.45)'; q.drawImage(c, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'destination-in';
          q.translate(572 + O, 455); q.scale(1, .45); const r = q.createRadialGradient(0, 0, 250, 0, 0, 500); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.fillRect(-U, -2 * H, 2 * U, 5 * H); g.drawImage(t, 0, 0);
        }
        const o = cv(innerWidth * D, innerHeight * D), q = o.getContext('2d'), k = o.width / Z[2]; q.imageSmoothingQuality = 'high'; q.setTransform(k, 0, 0, k, -Z[0] * k, -Z[1] * k);
        q.drawImage(c, 0, 0, U, 900, -O, 0, U, 901); q.drawImage(c, 0, 900, U, 570, -O, 900, U, 900);
        const m = o.width / (small ? 170 : 364), haze = (y, a0, a1, from, to) => { const l = q.createLinearGradient(0, y[0] * m, 0, y[1] * m); l.addColorStop(0, `rgba(${fog},${a0})`); l.addColorStop(.3, `rgba(${fog},${a0 * .8 + a1 * .2})`); l.addColorStop(.7, `rgba(${fog},${a0 * .2 + a1 * .8})`); l.addColorStop(1, `rgba(${fog},${a1})`); q.fillStyle = l; q.fillRect(0, from * m, o.width, (to - from) * m); };
        q.resetTransform(); if (up) { haze(word, up, 0, 0, word[1]); haze(word.slice(2), 0, low, word[2], word[4]); haze([word[4], word[4] + 40], low, .12, word[4], 400); }
        o.className = 'wf ' + p; o.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1'; document.body.append(o);
      }
      return;
    }
    while (!document.querySelector('#frv svg')) await new Promise(r => setTimeout(r, 50));
    window.frogFit = () => {};
    const v = document.querySelector('#frv svg');
    v.setAttribute('viewBox', small ? '70 -18 985 985' : '-220 19 1590 1669');
    // the big cloud on the left moves aside, so that the frog stands out against the sky
    for (const c of v.querySelectorAll('.cl circle,.cs circle')) if (+c.getAttribute('cx') < 560) c.setAttribute('cx', c.getAttribute('cx') - (small ? 150 : 200));
    // the land, a little wider and deeper than in the app so that it reaches every edge
    const [mid, h0, h1, wood, wood2] = [...v.querySelectorAll('.fr ~ *')], land = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    v.append(land); land.append(...v.querySelectorAll('.fr ~ :not(g)')); land.setAttribute('transform', 'translate(570 640) scale(1.16) translate(-570 -640)');
    // the pale hills of the right stand on the left and in the gap between too, where the app has dark wood, which starts lower here: words read well on those without a veil
    mid.setAttribute('class', 'h1'); mid.setAttribute('transform', 'translate(0 -80)');
    wood.setAttribute('transform', `translate(0 ${small ? 280 : 220})`); wood2.setAttribute('transform', 'translate(0 150)');
    for (const [h, y, next] of [[h0, 16, h1], [h1, 30, wood]]) { const c = h.cloneNode(true); c.setAttribute('transform', `translate(1160 ${y}) scale(-1 1)`); next.before(c); }
  },
};
