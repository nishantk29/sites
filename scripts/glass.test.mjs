// The glass header and footer (docs/design-standard.md, "Glass"): every page of a glass site loads the shared part and the site's own,
// the site's name ends the page, and the plain version and the reduced-motion paths are still there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const sites = fs.readdirSync(path.join(ROOT, 'sites')).filter((s) => fs.existsSync(path.join(ROOT, 'sites', s, 'public/ds/css/glass.css')));

test('NYC Trains, Battles, Power and Over the Line have the glass header and footer', () => { for (const s of ['nyc-trains', 'battles', 'power', 'over-the-line']) assert.ok(sites.includes(s), s); });

for (const site of sites) {
  const pub = path.join(ROOT, 'sites', site, 'public');
  for (const file of walk(pub).filter((f) => f.endsWith('.html') && fs.readFileSync(f, 'utf8').includes('class="nk-top"'))) {
    test(`${site}: ${path.relative(pub, file)} loads its glass`, () => {
      const html = fs.readFileSync(file, 'utf8'), at = (s) => html.indexOf(s);
      const own = html.match(/<link rel="stylesheet" href="(?!\/ds\/)([^"]*glass\.css)">/)?.[1], script = html.match(/<script type="module" src="([^"]*glass\.js)">/)?.[1];
      assert.ok(at('/ds/css/glass.css') > at('/ds/css/chrome.css'), 'the shared glass comes after the shared chrome');
      assert.ok(own && at(own) > at('/ds/css/glass.css'), 'the site\'s own glass comes after the shared part');
      for (const f of [own, script]) assert.ok(f && fs.existsSync(path.join(pub, f)), `${f} is served`);
      assert.match(html, /<p class="nk-foot__name">[^<]+<\/p>/, 'the site\'s name ends the page');
    });
  }
}

test('Reelmap, which is built, loads its glass too', () => {
  const src = path.join(ROOT, 'sites/reelmap/src/client'), html = fs.readFileSync(path.join(src, 'index.html'), 'utf8'), main = fs.readFileSync(path.join(src, 'main.ts'), 'utf8');
  assert.ok(html.indexOf('/ds/css/glass.css') > html.indexOf('/ds/css/chrome.css'));
  assert.match(html, /<p class="nk-foot__name">Reelmap<\/p>/);
  assert.match(main, /import '\.\/glass\.css'/); assert.match(main, /import\('\.\/glass'\)/);
});

test('Manuals, whose Worker writes its pages, loads its glass too', async () => {
  const { page } = await import('../sites/manuals/src/render.js'), html = page({ title: 'T', description: 'D', body: '<p>x</p>', hero: '<div class="hero"></div>' }), at = (x) => html.indexOf(x);
  assert.ok(at('/ds/css/glass.css') > at('/ds/css/chrome.css') && at('"/glass.css"') > at('/ds/css/glass.css'));
  assert.match(html, /<body data-glass="over">/); assert.match(html, /<p class="nk-foot__name">Manuals<\/p>/); assert.match(html, /src="\/ink\/glass\.js"/);
  for (const f of ['glass.css', 'ink/glass.js']) assert.ok(fs.existsSync(path.join(ROOT, 'sites/manuals/public', f)), f);
});

test('City Hall Explained, whose Worker writes its pages, loads its glass on the guide and not on the pages kept from before', async () => {
  const { layout } = await import('../sites/promise-tracker/src/render.js'), { GUIDE_SITE } = await import('../sites/promise-tracker/src/guide/render.js');
  const html = layout({ ...GUIDE_SITE, title: 'T', body: '<p>x</p>' }), at = (x) => html.indexOf(x);
  assert.ok(at('/ds/css/glass.css') > at('/ds/css/chrome.css') && at('"/glass.css"') > at('/ds/css/glass.css'));
  assert.match(html, /<p class="nk-foot__name">City Hall Explained<\/p>/); assert.match(html, /<script type="module" src="\/glass\.js">/);
  assert.doesNotMatch(layout({ title: 'T', body: '<p>x</p>' }), /glass/);
  const js = fs.readFileSync(path.join(ROOT, 'sites/promise-tracker/public/glass.js'), 'utf8');
  for (const q of ['prefers-reduced-transparency: reduce', 'prefers-contrast: more', 'prefers-reduced-motion: reduce', 'solidChoice(']) assert.ok(js.includes(q), q);
});

test('Health Care draws its shelf from the list its tool prints, and never in red, which is money there', () => {
  const at = (p) => fs.readFileSync(path.join(ROOT, 'sites/health-care', p), 'utf8'), js = at('public/glass.js'), py = at('tools/glassware.py');
  const [, shelf] = js.match(/const SHELF = (\[\[[\s\S]*?\]\]);/), jars = JSON.parse(shelf.replaceAll("'", '"'));
  const tool = [...py.matchAll(/^ .*$/gm)].flatMap(([l]) => [...l.matchAll(/\((-?[\d.]+), (?:straight|ball|dish|cone|tube)\([^)]*\), ([\d.]+), '(\w+)'\)/g)]).map((m) => [+m[1], +m[2], m[3]]);
  assert.equal(tool.length, 14); assert.deepEqual(jars.map((j) => [j[0], j[2], j[5]]), tool);
  const stains = [...js.match(/const STAIN = (.*);/)[1].matchAll(/\[([\d.]+), ([\d.]+), ([\d.]+)\]/g)];
  assert.equal(stains.length, 4); for (const [, r, g, b] of stains) assert.ok(+r < 0.9 || +g > 0.6, `${r} ${g} ${b}`);
  for (const q of ['prefers-reduced-transparency: reduce', 'prefers-contrast: more', 'prefers-reduced-motion: reduce', 'solidChoice(']) assert.ok(js.includes(q), q);
});

test('the shared glass keeps its plain version and holds still for reduced motion', () => {
  const js = fs.readFileSync(path.join(ROOT, 'packages/nk-design-system/js/glass.js'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'packages/nk-design-system/css/glass.css'), 'utf8');
  for (const q of ['prefers-reduced-transparency: reduce', 'prefers-contrast: more', 'prefers-reduced-motion: reduce', "'Solid header'"]) assert.ok(js.includes(q), q);
  assert.ok(css.includes('forced-colors: active'));
  assert.ok(!/backdrop-filter/.test(css), 'no browser blur: it is slow on phones and words never pass behind the glass');
});
