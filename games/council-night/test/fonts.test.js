// Type rules: one display and UI face on screen (Rubik), and the art deco face stays out of the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cmapCodepoints } from './woff2-lib.mjs';

const pub = path.resolve('public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const text = walk(pub).filter((f) => /\.(css|html|js|mjs)$/.test(f));

test('no art deco face (Limelight, Poiret One) anywhere in the site; it belongs to Mafia Night only', () => {
  const hits = text.filter((f) => /limelight|poiret/i.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(pub, f));
  assert.deepEqual(hits, []);
  assert.deepEqual(fs.readdirSync(path.join(pub, 'fonts')).filter((f) => /limelight|poiret/i.test(f)), []);
});

test('the UI face is Rubik and titles are Uncial Antiqua, self-hosted with text held back until they load, and it is the one face preloaded', () => {
  // the kit declares Rubik (family.css); the game declares no face of its own (design standard, 2026-12-10)
  assert.match(fs.readFileSync(path.join(pub, 'family.css'), 'utf8'), /@font-face\{font-family:"Rubik";src:url\("\/fonts\/rubik-var\.woff2"\) format\("woff2"\);font-weight:300 900;font-style:normal;font-display:block\}/);
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  for (const f of ['transit.css', 'redesign.css', 'fx.css', 'motion.css', 'setup.css', 'print.css']) assert.doesNotMatch(fs.readFileSync(path.join(pub, f), 'utf8'), /@font-face/, f);
  assert.deepEqual([...css.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Uncial Antiqua', 'Title stand-in']);
  assert.match(css, /--f-display-font:"Uncial Antiqua","Title stand-in","Rubik",system-ui,sans-serif;/);
  const html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
  assert.match(html, /<link rel="preload" href="\/fonts\/rubik-var\.woff2" as="font" type="font\/woff2" crossorigin>/);
  assert.equal((html.match(/rel="preload"[^>]+as="font"/g) || []).length, 1);
});

test('no page loads Geist or Big Shoulders Display any more, the print page included (design standard, 2026-12-10)', () => {
  const web = ['styles.css', 'transit.css', 'redesign.css', 'fx.css', 'motion.css', 'setup.css', 'print.css', 'index.html', '404.html', 'help.html', 'print.html'];
  for (const f of web) assert.doesNotMatch(fs.readFileSync(path.join(pub, f), 'utf8'), /Geist|Big Shoulders/, f);
  assert.equal(fs.existsSync(path.join(pub, 'fonts/geist-var.woff2')), false);
});

test('the Rubik file has a glyph for every printable ASCII character and the punctuation the screens use', () => {
  const cps = new Set(cmapCodepoints(path.join(pub, 'fonts/rubik-var.woff2')));
  const need = [...Array(95)].map((_, i) => String.fromCharCode(32 + i)).join('') + '’‘“”–—…·';
  assert.deepEqual([...need].filter((c) => !cps.has(c.codePointAt(0))), []);
});
