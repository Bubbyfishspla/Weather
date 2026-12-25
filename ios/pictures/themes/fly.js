// Flyway: the app's geese cross the sky between the words and the sun's path, over its snowy mountains, its hill and its meadow.
// Nothing here is a scene from scenes/. The app draws this look with flyBuild() in art.js and colours it in app.css, so init waits for that drawing and sets its parts out again for a widget: the same birds, paths and colours, all numbers in points of the widget.
module.exports = {
  look: 'fly', scene: false, layout: 'arc',
  sets: { fly: { v: 'auto', by: 'p' } },
  frame: { small: { view: [170, 170], at: [0, 0, 170] }, wide: { view: [364, 382], at: [0, 0, 364] } },
  css: `
    #fly .fair{position:absolute;inset:0 0 auto}
    html[data-look=fly] #fly .orb{left:var(--ox);top:var(--oy);width:var(--ow)}
    html[data-look=fly] #fly .st{inset:0 0 auto;height:120px;-webkit-mask-size:230px 230px;mask-size:230px 230px}
    #fly svg.all{position:absolute;inset:0;width:100%;height:100%}
    #fly .cl{transform:translateX(var(--x))}`,
  init: async () => {
    const box = document.getElementById('fly'), small = innerWidth < 200, root = document.documentElement;
    while (!box.querySelector('svg.ld') || !box.querySelector('.fk')) await new Promise(r => setTimeout(r, 50));
    const land = box.querySelector('svg.ld'), d = c => land.querySelector('.' + c).getAttribute('d');
    const goose = [...box.querySelector('.fk g').children].map(e => e.outerHTML).join('');
    // a piece of the land: [class, scale, left, down, its own shade: so much of the pines' colour in a nearer band of the meadow]. The pines keep clear of the words.
    const clear = (path, s, x) => path.replace(/M(-?[\d.]+)[^M]*?Z/g, (a, u) => u * s + x < P.pines ? '' : a);
    const lay = ([c, s, x, y, n]) => {
      const fill = n ? `color-mix(in srgb,var(--g2),var(--tr) ${n}%)` : `var(--${c})`, path = q => c === 'tr' ? clear(d(q), s, x) : d(q);
      return `<g transform="translate(${x} ${y}) scale(${s})" style="fill:${fill}"><path d="${path(c)}"/>${c[0] === 'g' ? '<path d="M0 496H2400V2400H0Z"/>' : ''}${c === 'g2' ? `<path d="${d('fl')}" style="fill:var(--fl)"/>` : ''}</g>`;
    };
    // a goose: [x, y, size, tilt, wing from 1 (up) to -.6 (down) as in the app's own beat, strength]
    const bird = ([x, y, s, a, w, o = .9]) => `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${goose.replace('class="b w"', `class="b w" style="transform:scaleY(${w})"`)}</g>`;
    const P = small ? {
      sun: { dawn: [143, 108, 130], day: [140, 36, 120], night: [158, 90, 75] }, pines: 118, base: 158,
      cloud: [[40, 6, 110], [70, 60, 110]],
      land: [['m1', .26, -168, 80], ['sn', .26, -168, 80], ['m2', .26, -168, 92], ['h1', .26, -140, 60], ['tr', .26, -140, 60], ['g1', .26, -168, 56], ['g2', .26, -168, 49]],
      geese: [[143, 26, .62, -6, 1], [122, 15, .48, -6, .3], [124, 40, .48, -6, -.5], [150, 91, .42, -6, .8]],
    } : {
      sun: { dawn: [253, 118, 200], day: [218, 40, 170], night: [218, 38, 150] }, pines: 190, base: 160,
      cloud: [[150, 14, 150], [250, 66, 130], [20, 60, 130]],
      land: [['m1', .28, -50, 78], ['sn', .28, -50, 78], ['m2', .28, -50, 87], ['h1', .28, -50, 54], ['tr', .28, -50, 54], ['g1', .28, -50, 48], ['g2', .28, -50, 40], ['g1', .42, -90, 48, 16], ['g1', .62, -640, 18, 30], ['g1', .9, -300, -30, 44]],
      geese: [[240, 33, .75, -5, 1], [212, 22, .62, -5, .4], [212, 48, .62, -5, -.5], [187, 14, .55, -5, -.3], [186, 63, .55, -5, .8], [326, 68, .42, -5, .9, .75], [308, 61, .36, -5, -.4, .7], [307, 77, .36, -5, .4, .7]],
    };
    const sky = box.querySelector('.orb'), st = box.querySelector('.st');
    box.innerHTML = '<div class="fair"></div>';
    box.append(sky, st);
    box.insertAdjacentHTML('beforeend', P.cloud.map(([x, y, w]) => `<div class="cl" style="top:${y}px;--x:${x}px;--cw:${w}px"></div>`).join('')
      + `<svg class="all">${P.land.map(lay).join('')}${P.geese.map(bird).join('')}</svg>`);
    // the page's own sky, squeezed in above the mountains, without the glow the page has where its sun or moon stands
    const fair = box.firstElementChild; fair.style.height = P.base + 'px';
    const phase = () => {
      const p = root.dataset.sky, o = P.sun[p]; if (!o) return;
      fair.style.background = getComputedStyle(root).getPropertyValue('--page').match(/linear-gradient\(.*\)/)[0];
      ['--ox', '--oy', '--ow'].forEach((n, i) => box.style.setProperty(n, o[i] + 'px'));
    };
    new MutationObserver(phase).observe(root, { attributes: true, attributeFilter: ['data-sky'] }); phase();
  },
};
