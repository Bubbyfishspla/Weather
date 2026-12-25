// Night vision: the app's own stars (stars.svg), in the one colour of each version, on true black so that eyes used to the dark stay so.
// The stars are fewer here and none stands behind the words, the buttons or the sun's path, where it would read as a full stop. The larger ones are a little brighter than in the app, or nobody would see them at arm's length.
const stars = [...require('node:fs').readFileSync(require('node:path').join(__dirname, '../../../stars.svg'), 'utf8').matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
// The app's faintest stars (radius .6) are left out: a dot that small loses its colour in the saved picture and turns grey.
// size of the picture in points, how close the stars stand (1 is the app), where in the 420 point sheet of stars it starts, and the boxes that stay black: [left, top, right, bottom]
const sheet = ([w, h], close, [ox, oy], black) => {
  const out = [];
  for (const [x, y, r] of stars) for (const a of [0, 420, 840]) for (const b of [0, 420, 840]) {
    const X = (x - ox + a) * close, Y = (y - oy + b) * close, R = Math.max(r * .8, .8);
    if (r < .7 || X < 3 || Y < 3 || X > w - 3 || Y > h - 3 || black.some(q => X > q[0] - R - 2 && X < q[2] + R + 2 && Y > q[1] - R - 2 && Y < q[3] + R + 2)) continue;
    out.push(`<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${R.toFixed(2)}" fill-opacity="${r > 1.5 ? .5 : r > 1.2 ? .42 : r > .9 ? .34 : .26}"/>`);
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${out.join('')}</svg>`)}") 0 0/${w}px ${h}px no-repeat`;
};
const wide = sheet([364, 382], .62, [110, 65], [[16, 16, 154, 186], [268, 16, 348, 54], [205, 60, 301, 112], [160, 112, 348, 156]]);
const small = sheet([170, 170], .5, [295, 90], [[14, 16, 130, 96], [130, 16, 156, 40], [14, 104, 156, 154]]);
module.exports = {
  look: 'night', scene: false, layout: 'arc',
  sets: Object.fromEntries(['red', 'amber', 'green', 'dim'].map(v => ['night-' + v, { v, by: '' }])),
  frame: { small: { view: [170, 170], at: [0, 0, 170] }, wide: { view: [364, 382], at: [0, 0, 364] } },
  css: `.skip{visibility:hidden!important} html[data-look=night]{--mask:${wide}} @media(max-width:200px){html[data-look=night]{--mask:${small}}} html[data-look=night]::after{background:var(--tx)!important}`,
};
