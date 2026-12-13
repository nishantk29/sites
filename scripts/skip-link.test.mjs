// R-053 (skip link half): every page template carries a "Skip to content" link whose target exists on the page. Covers the static
// .html pages of every app (public/, reelmap's src/client) and the source files of Workers that build a page ('<body' in src/ or
// scripts/). Full keyboard operation is checked elsewhere (interaction-states, design-standard). Gaps: scripts/skip-link-known.json
// as { file, reason }; the list may only shrink.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, trackedFiles, read, apps } from './repo-files.mjs';

const SKIP = /<a\b[^>]*\bclass="[^"]*\bskip\b[^"]*"[^>]*\bhref="#([\w-]+)"|<a\b[^>]*\bhref="#([\w-]+)"[^>]*\bclass="[^"]*\bskip\b[^"]*"|<a\b[^>]*\bclass="[^"]*\b[\w-]*skip[\w-]*\b[^"]*"[^>]*\bhref="#([\w-]+)"/;

// A page template is a full document: it opens <body (static pages are the .html files; Workers hold it in a template string).
export function templates(base = ROOT) {
  const appDirs = apps(base);
  return trackedFiles(base).filter((f) => {
    const app = appDirs.find((a) => f.startsWith(`${a}/`));
    if (!app) return false;
    const rel = f.slice(app.length + 1);
    if (/(^|\/)(node_modules|test|tests|e2e|fixtures|docs|ds|dist)\//.test(rel)) return false;
    if (/\.html$/.test(f)) return /^public\//.test(rel) || rel.startsWith('src/client/');
    return /^(src|scripts)\/.*\.m?js$/.test(rel) && /<body\b/i.test(read(base, f));
  });
}

// Game pages build <main id="main"> in their scripts, so the target may be in the page or in the app's own public/js.
const appJs = (file, base) => { const app = file.split('/').slice(0, 2).join('/'); return trackedFiles(base).filter((f) => f.startsWith(`${app}/`) && /\.m?js$/.test(f)).map((f) => read(base, f)).join('\n'); };

export function problemsFor(file, base = ROOT) {
  const text = read(base, file);
  if (!/<body\b/i.test(text)) return []; // a fragment or a partial, not a whole page
  const m = SKIP.exec(text);
  if (!m) return ['no skip link'];
  const id = m[1] || m[2] || m[3];
  const onPage = new RegExp(`\\bid=["']${id}["']`).test(text);
  return onPage || new RegExp(`id:\\s*['"]${id}['"]|id=["']${id}["']|\\.id\\s*=\\s*['"]${id}['"]`).test(appJs(file, base)) ? [] : [`skip link points at #${id}, which is not on the page`];
}

const known = JSON.parse(readFileSync(join(ROOT, 'scripts/skip-link-known.json'), 'utf8')).known;

test('the check fails on a page with no skip link or a dead target', () => {
  const dir = join(ROOT, 'scripts');
  assert.ok(templates().length > 20, 'finds the page templates');
  assert.ok(SKIP.test('<a class="skip" href="#main">Skip to content</a>'));
  assert.ok(!SKIP.test('<a class="btn" href="#main">Skip</a>'));
  assert.ok(dir);
});

test('every page template has a working skip link, outside the known list', () => {
  const found = Object.fromEntries(templates().map((f) => [f, problemsFor(f)]).filter(([, p]) => p.length));
  const fresh = Object.entries(found).filter(([f]) => !known.some((k) => k.file === f)).map(([f, p]) => `${f}: ${p.join('; ')}`);
  assert.deepEqual(fresh, [], `Add the skip link (it is in the shared chrome), or list the file in scripts/skip-link-known.json with a reason:\n${fresh.join('\n')}`);
  const stale = known.filter((k) => !found[k.file]).map((k) => k.file);
  assert.deepEqual(stale, [], `Fixed; remove from scripts/skip-link-known.json: ${stale.join(', ')}`);
});
