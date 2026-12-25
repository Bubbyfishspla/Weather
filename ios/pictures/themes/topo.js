// Topo map: the app's own contour sheet on its own paper, at about the size it has on a phone. It doesn't change with the weather there, nor here.
// The sheet is contour-tall.svg, whose lines are the smooth ones, turned so that its steepest hill stands on the right and open land lies behind the words.
// q: the page's points for one unit of the sheet. x, y: where the hill's top (650, 150 on the sheet) stands. The hill is only 150 units from the sheet's edge, so x has to be at least the page's width - 150 q.
// from, to: the lines keep the app's own strength behind the words and get stronger towards the hill, so the map is seen at once.
const sheet = (q, x, y, turn, from, to) => Object.entries({ inset: 'auto', left: x - 650 * q + 'px', top: y - 150 * q + 'px', width: 1500 * q + 'px', height: 2400 * q + 'px', transform: `rotate(${turn}deg)`, 'transform-origin': `${650 * q}px ${150 * q}px`,
  '-webkit-mask': 'url(contour-tall.svg) 0 0/100% 100% no-repeat', mask: 'url(contour-tall.svg) 0 0/100% 100% no-repeat',
  background: `radial-gradient(circle at ${650 * q}px ${150 * q}px,rgb(from var(--pat) r g b/.85) ${from}px,var(--pat) ${to}px)` }).map(([k, v]) => `${k}:${v}!important`).join(';');
module.exports = {
  look: 'topo', scene: false, layout: 'arc',
  sets: { 'topo-quad': { v: 'quad', by: 'd' }, 'topo-desert': { v: 'desert' }, 'topo-alpine': { v: 'alpine' }, 'topo-forest': { v: 'forest' } },
  frame: { small: { view: [340, 340], at: [0, 0, 340] }, wide: { view: [364, 382], at: [0, 0, 364] } }, // the page can't be drawn as narrow as 170 points, so small is drawn twice as large
  css: `html::after{${sheet(.4, 305, 102, 90, 60, 165)}}@media(aspect-ratio:1){html::after{${sheet(.72, 284, 162, 90, 70, 190)}}}`,
};
