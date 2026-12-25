// Checks on the files themselves. They need no browser and take about a second.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const shell = s => { const { V, SHELL } = new Function('self', 'caches', 'location', s + '\nreturn {V, SHELL}')({ addEventListener() {} }, {}, {}); return { V, SHELL }; };

test('every script is valid JavaScript', () => {
  for (const f of [...fs.readdirSync(ROOT).filter(f => f.endsWith('.js')), 'api/tfr.js', ...fs.readdirSync(path.join(ROOT, 'scenes')).filter(f => f.endsWith('.js')).map(f => 'scenes/' + f)]) execFileSync(process.execPath, ['--check', path.join(ROOT, f)]);
});

test('every file the offline copy lists exists, and it lists every script and style the page loads', () => {
  const { SHELL } = shell(read('sw.js')), listed = new Set(SHELL);
  for (const f of SHELL) assert.ok(fs.existsSync(path.join(ROOT, f.split('?')[0])), f + ' is listed in sw.js but is not in the repository');
  const page = read('index.html'), used = [...page.matchAll(/<script[^>]* src="([^"]+)"|<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1] || m[2]);
  assert.ok(used.length > 5);
  for (const f of used) assert.ok(listed.has(f), f + ' is loaded by index.html but is not listed in sw.js, so the app would not open without a signal');
});

test('every scene is saved for offline use, and every picture it names exists', () => {
  const { SHELL } = shell(read('sw.js')), all = fs.readdirSync(path.join(ROOT, 'scenes'));
  for (const f of all.filter(f => f.endsWith('.js'))) {
    assert.ok(SHELL.includes('scenes/' + f), f + ' is not listed in sw.js');
    // a name that ends in - is finished by the code (above-far, above-near)
    for (const [, n] of read('scenes/' + f).matchAll(/tint\('([^']+)'/g)) assert.ok(all.some(x => n.endsWith('-') ? x.startsWith(n) : x === n + '.webp'), f + ' draws with ' + n + ', which is not in scenes/');
  }
});

test('every loop on Radar has its picture, saved for offline use and made only of its own shapes', () => {
  const { SHELL } = shell(read('sw.js')), js = read('radar.js'), loops = [...js.slice(js.indexOf('const LOOPS={'), js.indexOf('const LK=')).matchAll(/^ (\w+):\{name:/gm)].map(m => m[1]);
  assert.equal(loops.length, 7);
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'loops')).sort(), loops.map(k => k + '.svg').sort());
  for (const k of loops) {
    const f = 'loops/' + k + '.svg', s = read(f);
    assert.ok(SHELL.includes(f), f + ' is not listed in sw.js');
    assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 320 80" width="320" height="80">/, f + ': the size and the middle square that the bar on the map shows depend on this');
    assert.doesNotMatch(s, /<(script|style|image|text|foreignObject|filter|animate)|href="[^#]|url\([^#]/, f);
  }
});

test('every look and version of the widget has its pictures and colours', () => {
  const swift = read('ios/WeatherDXWidget/Looks.swift'), dir = path.join(ROOT, 'ios/WeatherDXWidget/Pictures'), { sets, looks } = JSON.parse(fs.readFileSync(path.join(dir, 'looks.json'), 'utf8'));
  const list = s => [...s.matchAll(/"([^"]+)"/g)].map(m => m[1]), names = list(swift.match(/let NAMES = \[([^\]]*)\]/)[1]), keys = list(swift.match(/let KEYS = \[([^\]]*)\]/)[1]);
  const versions = Object.fromEntries([...swift.match(/let VERSIONS[^=]*= \[([\s\S]*?)\]\]/)[0].matchAll(/"(\w+)": \[([^\]]*)\]?/g)].map(m => [m[1], list(m[2])]));
  assert.equal(names.length, keys.length);
  const by = { p: ['dawn', 'day', 'night'], w: ['clear', 'partly', 'cloudy', 'fog', 'rain', 'snow', 'storm'], d: ['light', 'dark'] }, files = new Set(fs.readdirSync(dir)), want = new Set(['looks.json']);
  for (const k of keys) for (const v of versions[k] || ['']) {
    const set = v ? k + '-' + v : k;
    assert.ok(sets[set], set + ' has no pictures: see ios/pictures/make.js');
    for (const n of [...sets[set].by].reduce((l, c) => l.flatMap(x => by[c].map(y => x + '-' + y)), [set])) {
      assert.ok(looks[n], n + ' has no colours');
      for (const f of [n + '-small.avif', n + '-wide.avif']) { assert.ok(files.has(f), f + ' is missing'); want.add(f); }
    }
  }
  assert.deepEqual([...files].filter(f => !want.has(f)), [], 'pictures that no look uses');
});

test('the page runs only its own code', () => {
  const csp = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self' wxapp:;/);
  assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe|https?:|\*/);
});

test('the version in sw.js is new when a file of the app changed', t => {
  let base, files;
  try {
    base = git('rev-parse', 'origin/main');
    if (base === git('rev-parse', 'HEAD')) base = git('rev-parse', 'HEAD^1');
    files = git('diff', '--name-only', git('merge-base', base, 'HEAD')).split('\n');
  } catch { return t.skip('needs the history of origin/main'); }
  const { V, SHELL } = shell(read('sw.js')), app = new Set(SHELL.map(f => f.split('?')[0])), changed = files.filter(f => app.has(f));
  if (!changed.length) return;
  assert.notEqual(V, shell(git('show', base + ':sw.js')).V, `${changed.join(', ')} changed, but V in sw.js is still ${V}. Installed apps keep the old files until V changes.`);
});
