// index.html head (modulepreload for the whole app.js import graph, share-preview tags), the footer's game links,
// the Tools pill and the credits links.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rd = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const html = rd('index.html');
const css = rd('redesign.css').replace(/\/\*[\s\S]*?\*\//g, '');

// Static imports reachable from app.js (`import ... from './x.js'`, `export ... from`, bare `import './x.js'`).
function graph(entry = 'js/app.js', seen = new Set()) {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  const src = rd(entry);
  const dir = entry.slice(0, entry.lastIndexOf('/'));
  const at = (rel) => new URL(rel, `http://x/${dir}/`).pathname.slice(1); // './x.js' and '../rooms/x.js', public-relative
  for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*['"](\.\.?\/[^'"]+)['"]/g)) graph(at(m[1]), seen);
  for (const m of src.matchAll(/(?:^|\n)\s*import\s*['"](\.\.?\/[^'"]+)['"]/g)) graph(at(m[1]), seen);
  return seen;
}

test('index.html modulepreloads exactly the modules app.js imports (no more, no fewer)', () => {
  const want = [...graph()].map((f) => '/' + f).sort();
  const have = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]);
  assert.ok(want.length > 20, 'the walk found the graph');
  assert.equal(new Set(have).size, have.length, 'no duplicates');
  assert.deepEqual([...have].sort(), want);
  for (const p of have) assert.ok(fs.existsSync(new URL(`../public${p}`, import.meta.url)), p);
  assert.ok(html.indexOf('rel="modulepreload"') < html.indexOf('</head>'), 'in the head');
});

test('share preview: og:title, og:description and og:image (the 512 icon, absolute https URL)', () => {
  const og = (p) => (new RegExp(`<meta property="og:${p}" content="([^"]+)">`).exec(html) || [])[1];
  assert.equal(og('title'), 'Quest Night');
  assert.equal(og('description'), /<meta name="description" content="([^"]+)">/.exec(html)[1]);
  assert.equal(og('image'), 'https://questnight.hatethespurs.com/icons/icon-512.png');
  assert.ok(fs.existsSync(new URL('../public/icons/icon-512.png', import.meta.url)));
});

test('footer shows only Credits: no list of games; the licences are on the kit credits page', () => {
  const footer = /<!-- gk-footer \{"sites":true\} -->([\s\S]*?)<!-- \/gk-footer -->/.exec(html)[1];
  assert.doesNotMatch(footer, /<nav/, 'no game list in the footer');
  for (const href of ['https://mafianight.hatethespurs.com', 'https://gildedchamber.hatethespurs.com', 'https://brasswallet.hatethespurs.com', 'https://oddcard.hatethespurs.com']) assert.ok(!footer.includes(href), href);
  assert.match(footer, /class="f-footer-credits" href="\/credits"/);
  assert.doesNotMatch(rd('js/app.js'), /<summary>Credits<\/summary>/, 'no second Credits block in the page content');
});

test('Tools pill: 48px tall, weight 700, press scale only without reduced motion', () => {
  const rule = /\.tabbar \.more-pill\{([^}]*)\}/.exec(css)[1];
  assert.match(rule, /min-height:48px/); assert.match(rule, /font-weight:700/);
  const presses = [...css.matchAll(/([^{}]*)\{\.tabbar \.more-pill:active\{[^}]*scale/g)];
  assert.equal(presses.length, 1); assert.match(presses[0][1], /@media \(prefers-reduced-motion:no-preference\)\s*$/);
  assert.doesNotMatch(css.replace(/@media \(prefers-reduced-motion:no-preference\)\{\.tabbar \.more-pill:active\{[^}]*\}\}/, ''), /\.more-pill:active/);
});

test('credit links are 44px tall tap targets', () => {
  assert.match(css, /\.credits-box a\{[^}]*display:inline-flex[^}]*align-items:center[^}]*min-height:44px/);
});
