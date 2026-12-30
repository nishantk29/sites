// Type rules (design review, 2026-10-28: the art deco / decorative display stays in Mafia Night only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const pub = path.resolve('public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

test('no decorative or art deco display face (Cinzel Decorative, Limelight, Poiret One) in the site', () => {
  const hits = walk(pub).filter((f) => /\.(css|html|js)$/.test(f) && /cinzel.decorative|limelight|poiret/i.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(pub, f));
  assert.deepEqual(hits, []);
  assert.deepEqual(fs.readdirSync(path.join(pub, 'fonts')).filter((f) => /decorative|limelight|poiret/i.test(f)), []);
});

test('wordmark and headings use Medievalsharp (self-hosted, swap); only Rubik is preloaded', () => {
  const css = fs.readFileSync(path.join(pub, 'redesign.css'), 'utf8');
  assert.doesNotMatch(css, /font-family:"Cinzel"/, 'the Cinzel face is gone');
  // headings and the wordmark (an h1) take the game's title face
  assert.match(css, /h1,h2,\.phase-title,\.block-title\{font-family:var\(--f-display-font\);font-weight:800/);
  assert.match(fs.readFileSync(path.join(pub, 'styles.css'), 'utf8'), /--f-display-font:"Medievalsharp","Title stand-in","Rubik",system-ui,sans-serif/);
  assert.match(fs.readFileSync(path.join(pub, 'family.css'), 'utf8'), /--f-ui-font:"Rubik"/);
  assert.match(fs.readFileSync(path.join(pub, 'js/app.js'), 'utf8'), /<h1 class="f-h1 wordmark">Quest Night<\/h1>/);
  const html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
  const pre = [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((m) => m[1]);
  assert.deepEqual(pre, ['/fonts/rubik-var.woff2']);
});
