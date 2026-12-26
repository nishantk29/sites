// Headers and footers are solid (Nishant, 2026-12-26: "No glass"): no site or game draws glass behind them or blurs what is under them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SKIP = new Set(['node_modules', 'dist', '.wrangler', 'data', 'art']);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (SKIP.has(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : /\.(css|html|js|mjs|ts)$/.test(e.name) ? [path.join(d, e.name)] : []));
const files = ['sites', 'games', 'packages'].flatMap((d) => walk(path.join(ROOT, d))).map((f) => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]);

test('no page loads a glass header or footer', () => {
  assert.ok(files.length > 100);
  for (const [name, text] of files) assert.doesNotMatch(text, /ds\/(css|js)\/glass\.|mountGlass|nk-glass|nk-foot__art|data-glass=/, name);
});

test('no header or footer blurs the page behind it', () => {
  for (const [name, text] of files.filter(([n]) => n.endsWith('.css'))) {
    for (const [, sel, rules] of text.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (/\.(nk-top|nk-foot|f-header|f-footer)\b/.test(sel)) assert.doesNotMatch(rules, /backdrop-filter:\s*(?!none)/, `${name}: ${sel.trim()}`);
    }
  }
});
