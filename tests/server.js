// Serves the app's folder on this computer and opens it in Chrome, with made-up answers in place of every weather service.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core'), { answer } = require('./answers');
const ROOT = path.join(__dirname, '..');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', avif: 'image/avif', webmanifest: 'application/manifest+json' };

function serve() {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split(/[?#]/)[0]), f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
    r.setHeader('Content-Type', TYPES[path.extname(f).slice(1)] || 'application/octet-stream');
    r.end(fs.readFileSync(f));
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok({ url: 'http://localhost:' + s.address().port + '/', close: () => s.close() })));
}

// CHROME can name another Chrome or Chromium; without it the installed Chrome is used
const launch = () => chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox', '--headless=new'] } : { channel: 'chrome' });

// Opens one tab of the app on a phone-sized screen. `weather` changes the made-up answers, `store` is what the phone has saved, `scale` how many of the screen's pixels make one point, `init` code that runs before the page's own, `allow` what the browser may do without asking.
// Returns the page and the list of errors it has shown so far.
async function open(browser, url, { tab = 'today', weather = {}, store = {}, width = 390, height = 844, offlineCopy = false, iphone = false, scale = 1, init = null, allow = [] } = {}) {
  const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'America/Chicago', bypassCSP: false, serviceWorkers: offlineCopy ? 'allow' : 'block' });
  await c.route(/^https?:\/\/(?!localhost)/, r => answer(r, weather));
  await c.addInitScript(s => { if (!localStorage.getItem('loc')) for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, { loc: { lat: 40, lon: -98, name: 'Testville, Texas' }, ...store });
  if (iphone) await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true })); // as in the installed iPhone app
  if (init) await c.addInitScript(init);
  if (allow.length) await c.grantPermissions(allow);
  c.setDefaultTimeout(10000);
  const page = await c.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /Content Security Policy|self-check/.test(m.text()) || m.type() === 'assert') errors.push(m.text()); });
  await page.goto(url + '#' + tab);
  return { page, errors, context: c, close: () => c.close() };
}
module.exports = { ROOT, serve, launch, open };
