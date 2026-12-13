// R-030: every app has its own logo. Fails when two apps' favicon.svg are byte-identical, or share the same glyph: the same shapes
// once the tile background (the first shape), the colours, the classes and the <style> block are taken away, so a recolour of
// another app's mark does not count as a new logo. scripts/logo-tiles.test.mjs checks each tile's own rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, apps } from './repo-files.mjs';

export function glyph(svg) {
  let s = svg.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<rect\b[^>]*\/>/, ''); // the full-bleed tile
  s = s.replace(/\s(?:fill|stroke|class|opacity|fill-opacity|stroke-opacity)="[^"]*"/g, '').replace(/\s+/g, ' ').replace(/> </g, '><');
  return s.replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '').trim();
}

export function favicons(base = ROOT) {
  const out = {};
  for (const app of apps(base)) {
    for (const p of ['public/icons/favicon.svg', 'public/favicon.svg']) if (existsSync(join(base, app, p))) { out[app] = readFileSync(join(base, app, p), 'utf8'); break; }
  }
  return out;
}

export function duplicates(icons) {
  const problems = [];
  const names = Object.keys(icons);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const [a, b] = [names[i], names[j]];
    if (icons[a] === icons[b]) problems.push(`${a} and ${b}: favicon.svg files are byte-identical`);
    else if (glyph(icons[a]) && glyph(icons[a]) === glyph(icons[b])) problems.push(`${a} and ${b}: same glyph, only recoloured`);
  }
  return problems;
}

test('the duplicate finder catches identical and recoloured logos', () => {
  const a = '<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="#111"/><circle cx="16" cy="16" r="5" fill="#fff"/></svg>';
  const b = '<svg viewBox="0 0 32 32"><style>.t{fill:red}</style><rect class="t" width="32" height="32"/><circle cx="16" cy="16" r="5" fill="#000"/></svg>';
  const c = '<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="#111"/><circle cx="16" cy="16" r="9" fill="#fff"/></svg>';
  assert.equal(duplicates({ x: a, y: a }).length, 1);
  assert.equal(duplicates({ x: a, y: b }).length, 1);
  assert.equal(duplicates({ x: a, y: c }).length, 0);
});

test('every game and site has a favicon.svg, and no two share a logo', () => {
  const icons = favicons();
  const missing = apps().filter((a) => !icons[a]);
  assert.deepEqual(missing, [], `no favicon.svg: ${missing.join(', ')}`);
  assert.deepEqual(duplicates(icons), []);
});
