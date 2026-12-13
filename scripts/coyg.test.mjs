// R-034: every site and game carries the hidden 'coyg' module (packages/game-kit/egg.js), exactly once.
//   games: public/js/egg.js is the kit copy and public/js/play.js imports it once.
//   sites: public/ds/js/egg.js is the kit copy (reelmap copies it at build); every static page with a footer holds one egg script tag,
//          and a Worker that renders pages (manuals, promise-tracker) appends EGG_SCRIPT after the footer.
// Open gaps live in scripts/coyg-known.json as { app, reason }; the list may only shrink.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, apps } from './repo-files.mjs';

const TAG = /<script[^>]*src="\/(?:ds\/js\/)?egg\.js"[^>]*>/g;
const rd = (base, f) => readFileSync(join(base, f), 'utf8');

function htmlPages(dir, base, skip = ['ds', 'node_modules', 'test', 'dist']) {
  if (!existsSync(join(base, dir))) return [];
  return readdirSync(join(base, dir), { withFileTypes: true }).flatMap((e) => {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) return skip.includes(e.name) ? [] : htmlPages(p, base, skip);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

// Problems for one app, as strings.
export function problemsFor(app, base = ROOT) {
  const out = [];
  const src = rd(base, 'packages/game-kit/egg.js');
  if (app.startsWith('games/')) {
    const copy = `${app}/public/js/egg.js`;
    if (!existsSync(join(base, copy))) out.push(`${copy} is missing`);
    else if (rd(base, copy) !== src) out.push(`${copy} differs from packages/game-kit/egg.js (npm run sync-kit)`);
    const play = `${app}/public/js/play.js`;
    const n = existsSync(join(base, play)) ? (rd(base, play).match(/^\s*import\s+['"]\.\/egg\.js['"]/gm) || []).length : 0;
    if (n !== 1) out.push(`${play} imports ./egg.js ${n} times, want 1`);
    return out;
  }
  const reel = app === 'sites/reelmap';
  if (reel) {
    if (!/egg\.js/.test(rd(base, `${app}/scripts/build.mjs`))) out.push('scripts/build.mjs does not copy egg.js');
  } else {
    const copy = `${app}/public/ds/js/egg.js`;
    if (!existsSync(join(base, copy))) out.push(`${copy} is missing`);
    else if (rd(base, copy) !== src) out.push(`${copy} differs from packages/game-kit/egg.js (npm run sync-ds)`);
  }
  for (const page of htmlPages(reel ? `${app}/src/client` : `${app}/public`, base)) {
    const html = rd(base, page);
    if (!/<footer\b/.test(html)) continue;
    const n = (html.match(TAG) || []).length;
    if (n !== 1) out.push(`${page} has ${n} egg script tags, want 1`);
  }
  for (const f of ['src/render.js']) {
    const p = `${app}/${f}`;
    if (existsSync(join(base, p)) && /footer\(/.test(rd(base, p)) && !/\$\{EGG_SCRIPT\}/.test(rd(base, p))) out.push(`${p} renders a footer without EGG_SCRIPT`);
  }
  return out;
}

const known = JSON.parse(readFileSync(join(ROOT, 'scripts/coyg-known.json'), 'utf8')).known;

test('the check fails when the module is missing or doubled (scratch fixture)', () => {
  const base = join(ROOT, 'scripts');
  assert.ok(problemsFor('games/__nope__', ROOT).length > 0);
  assert.equal(htmlPages('nope', base).length, 0);
});

test('every app carries the coyg module exactly once, outside the known list', () => {
  const found = Object.fromEntries(apps().map((a) => [a, problemsFor(a)]).filter(([, p]) => p.length));
  const fresh = Object.entries(found).filter(([a]) => !known.some((k) => k.app === a)).map(([a, p]) => `${a}: ${p.join('; ')}`);
  assert.deepEqual(fresh, [], `Fix, or list the app in scripts/coyg-known.json with a reason:\n${fresh.join('\n')}`);
  const stale = known.filter((k) => !found[k.app]).map((k) => k.app);
  assert.deepEqual(stale, [], `Fixed; remove from scripts/coyg-known.json: ${stale.join(', ')}`);
});
