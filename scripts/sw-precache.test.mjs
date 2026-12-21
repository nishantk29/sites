// Offline guard: a game whose service worker misses a file its pages load renders blank offline (waystone shipped that way).
// For every app with a service worker this parses the PRECACHE list and checks, with no browser and no network:
//   1. every local file the app's HTML, CSS and JS pull in (script src, link href, CSS url() and @import, ES import and
//      export-from, import(), new URL(..., import.meta.url), fetch of a local file) is in the list;
//   2. every path in the list is a file that exists in public/ (so installing never 404s);
//   3. sw.js matches what scripts/sync-sw.mjs writes (one policy, one precache source).
// The files are found by walking public/, not from the list, so a hand-written list cannot hide its own gap.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { appsWithSw, expected, publicFiles, APP_EXCLUDE } from './sync-sw.mjs';

const ROOT = join(import.meta.dirname, '..');

export function parsePrecache(sw) {
  const body = sw.split('const PRECACHE = [')[1]?.split('];')[0];
  assert.ok(body !== undefined, 'sw.js has no const PRECACHE = [ ... ];');
  return [...body.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

const isFile = (pub, rel) => { const f = join(pub, rel); return existsSync(f) && statSync(f).isFile(); };
// '/help' is help.html; '/' is index.html.
function resolveWeb(pub, p) {
  if (p === '/') return isFile(pub, 'index.html') ? '/index.html' : null;
  if (isFile(pub, p.slice(1))) return p;
  if (isFile(pub, p.slice(1) + '.html')) return p + '.html';
  return null;
}

// Local references in one file: absolute ('/js/a.js') or relative to the file, query and hash dropped.
export function refsOf(rel, text) {
  const found = [];
  const add = (u) => {
    if (!u || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(u)) return;
    const clean = u.split(/[?#]/)[0];
    if (!clean) return;
    found.push(clean.startsWith('/') ? clean : posix.normalize(posix.join(posix.dirname(rel), clean)).replace(/^(?!\/)/, '/'));
  };
  const ext = rel.split('.').pop();
  if (ext === 'html') {
    for (const m of text.matchAll(/<(?:script|img|source|audio|video)\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) add(m[1]);
    for (const m of text.matchAll(/<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi)) add(m[1]);
    for (const m of text.matchAll(/<script\b[^>]*type\s*=\s*["']module["'][^>]*>([\s\S]*?)<\/script>/gi)) found.push(...refsOf(rel + '.js', m[1]));
    for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) found.push(...refsOf(rel + '.css', m[1]));
  } else if (ext === 'css') {
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) add(m[1]);
    for (const m of text.matchAll(/@import\s+["']([^"']+)["']/g)) add(m[1]);
  } else if (ext === 'js' || ext === 'mjs') {
    for (const m of text.matchAll(/\b(?:import|export)\s+(?:[^'"();]*?\sfrom\s+)?["']([^"']+)["']/g)) add(m[1]);
    for (const m of text.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) add(m[1]);
    for (const m of text.matchAll(/new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url/g)) add(m[1]);
    for (const m of text.matchAll(/\bfetch\(\s*["'](\/[^"'?#]+\.(?:json|svg|txt|woff2?|png|jpe?g|webp|mp3|ogg|wav))["']/g)) add(m[1]);
  }
  return found;
}

// Every file reachable from the app's HTML pages, as paths relative to public/ ("/js/a.js").
export function reachable(pub, folder = '') {
  const all = publicFiles(pub, folder);
  const seen = new Set();
  const queue = all.filter((r) => r.endsWith('.html'));
  while (queue.length) {
    const rel = queue.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    if (!/\.(html|css|m?js)$/.test(rel)) continue;
    for (const ref of refsOf(rel, readFileSync(join(pub, rel.slice(1)), 'utf8'))) {
      const hit = resolveWeb(pub, ref);
      if (hit && !seen.has(hit)) queue.push(hit);
    }
  }
  return [...seen];
}

for (const app of appsWithSw()) {
  const sw = readFileSync(join(app.pub, 'sw.js'), 'utf8');
  const list = parsePrecache(sw);
  test(`${app.folder}: precache lists every file its pages load`, () => {
    const covered = new Set(list.map((p) => resolveWeb(app.pub, p)).filter(Boolean));
    const missing = reachable(app.pub, app.folder).filter((r) => r !== '/404.html' && !/^\/print\//.test(r) && !covered.has(r) && !(APP_EXCLUDE[app.folder] && APP_EXCLUDE[app.folder](r)));
    assert.deepEqual(missing, [], `${app.folder}/public/sw.js PRECACHE is missing files the pages load (blank offline). Run npm run sync-sw, or add them to the list`);
  });
  test(`${app.folder}: every precached path exists`, () => {
    const gone = list.filter((p) => !resolveWeb(app.pub, p));
    assert.deepEqual(gone, [], 'these precached paths 404 (installing would fail to cache them)');
    assert.equal(new Set(list).size, list.length, 'duplicate precache entries');
  });
  test(`${app.folder}: sw.js is what scripts/sync-sw.mjs writes`, () => {
    assert.equal(sw, expected(app), 'run npm run sync-sw and commit the result');
  });
}

test('the completeness check really sees a missing file (self-test)', () => {
  const refs = refsOf('/js/a.js', `import { x } from './b.js'; export * from "/js/c.js"; const m = await import('./d.js'); fetch('/data/e.json'); new URL('./f.svg', import.meta.url)`);
  assert.deepEqual(refs.sort(), ['/data/e.json', '/js/b.js', '/js/c.js', '/js/d.js', '/js/f.svg']);
  assert.deepEqual(refsOf('/index.html', '<link rel="stylesheet" href="/s.css"><script type="module" src="js/app.js"></script><a href="/help">h</a>').sort(), ['/js/app.js', '/s.css']);
  assert.deepEqual(refsOf('/styles.css', '@import "/family.css"; a{background:url(fonts/x.woff2)} b{background:url(data:image/png;base64,AAA)}').sort(), ['/family.css', '/fonts/x.woff2']);
});
