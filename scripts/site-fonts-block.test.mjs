// Owner ask 2026-12-26: "The fonts should load" "before being shown". font-display: block keeps text back while its font
// loads; the browser gives up after about three seconds and shows a fallback, so a slow connection still gets words.
// No font preload links instead: they stalled page loads in WebKit (PR 412 and 438).
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const cssFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []).flatMap((e) => {
  if (['node_modules', 'dist', '.wrangler'].includes(e.name)) return [];
  const p = path.join(dir, e.name);
  return e.isDirectory() ? cssFiles(p) : p.endsWith('.css') ? [p] : [];
});

test('a site font never shows a stand-in first', () => {
  const files = fs.readdirSync('sites').flatMap((s) => [...cssFiles(`sites/${s}/public`), ...cssFiles(`sites/${s}/src`)]).concat(cssFiles('scripts/i18n/client'));
  assert.ok(files.length > 10);
  for (const f of files) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /font-display:\s*(swap|fallback|auto)/, f);
});
