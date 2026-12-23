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
