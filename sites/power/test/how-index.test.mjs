// The How it works landing page links every technology to its own folder, grouped the agreed way, and every page of the
// site carries the same section links. The technology pages land in their own changes, so this test does not need them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { redirectFor } from '../../../scripts/static-rules.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, '../public');
// the words as they read: the spaces that tie a date or a number together are still spaces
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8').replaceAll('&nbsp;', ' ').replaceAll('&#8288;', '');
const html = read('how/index.html');
const css = read('site.css');
const GROUPS = {
  Gas: ['gas-simple-cycle', 'gas-combined-cycle'],
  Renewables: ['solar', 'wind'],
  'Storage and firm power': ['battery', 'nuclear', 'hydro'],
};

test('the landing page links exactly the seven technologies, each to /how/<slug>/', () => {
  const slugs = [...html.matchAll(/<a class="card card--how" href="([^"]+)" data-slug="([^"]+)"/g)];
  assert.deepEqual(slugs.map((m) => m[2]), Object.values(GROUPS).flat());
  for (const [, href, slug] of slugs) assert.equal(href, `/how/${slug}/`);
});

test('each technology sits under its group heading', () => {
  const sections = html.split('<section class="block"').slice(1);
  for (const [name, slugs] of Object.entries(GROUPS)) {
    const s = sections.find((x) => new RegExp(`<h2 class="unseen" id="[^"]+">${name}</h2>`).test(x));
    assert.ok(s, `group ${name}`);
    assert.deepEqual([...s.matchAll(/data-slug="([^"]+)"/g)].map((m) => m[1]), slugs, name);
  }
});

test('every card has a title, a summary and a picture of the plant in light and dark', () => {
  const cards = html.match(/<a class="card card--how"[\s\S]*?<\/a>/g);
  assert.equal(cards.length, 7);
  for (const c of cards) {
    const slug = c.match(/data-slug="([^"]+)"/)[1];
    assert.ok(c.includes(`<source media="(prefers-color-scheme: dark)" srcset="/plates/${slug}-dark.webp">`), `${slug} dark`);
    assert.match(c, new RegExp(`<img class="card__pic" src="/plates/${slug}-light\\.webp" alt="" width="\\d+" height="\\d+"`), 'decorative, the name says what it is');
    for (const scheme of ['light', 'dark']) assert.ok(fs.existsSync(path.join(PUBLIC, `plates/${slug}-${scheme}.webp`)), `${slug}-${scheme}.webp`);
    assert.match(c, /<h3 class="card__name">(?:<span class="whole">)?[^<]+(?:<\/span>[^<]+)?<\/h3>/);
    assert.match(c, /<span class="card__desc">[^<]{20,}<\/span>/);
  }
});

test('the landing page has a key sources note with https links', () => {
  const src = html.match(/<section class="block how-sources"[\s\S]*?<\/section>/);
  assert.ok(src);
  assert.match(src[0], /<h2 id="how-src">Key sources<\/h2>/);
  const links = [...src[0].matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => h !== '/cost/');
  assert.ok(links.length >= 3);
  for (const h of links) assert.match(h, /^https:\/\//);
});

// [section the page is in, whether the page is that section's first page]
const PAGES = { 'index.html': ['/', true], 'how/index.html': ['/how/', true], 'tech/index.html': ['/how/', false], 'grid/index.html': ['/grid/', true], 'grid/wires/index.html': ['/grid/', false], 'grid/connect/index.html': ['/grid/', false], 'keep/index.html': ['/keep/', true], 'keep/dispatch/index.html': ['/keep/', false], 'cost/invest/index.html': ['/cost/compare/', false], 'run/index.html': ['/run/', true], 'run/together/index.html': ['/run/', false], 'cost/compare/index.html': ['/cost/compare/', true], 'cost/index.html': ['/cost/compare/', false], 'help/index.html': [null], 'settings/index.html': [null] };
test('every page carries the same section links, marking the part it is in', () => {
  for (const [file, [section, first]] of Object.entries(PAGES)) {
    const page = read(file);
    const nav = page.match(/<nav class="pw-sections" aria-label="Power sections">([\s\S]*?)<\/nav>/);
    assert.ok(nav, `${file} has the section links`);
    assert.deepEqual([...nav[1].matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/', '/how/', '/grid/', '/keep/', '/cost/compare/', '/run/'], file);
    const current = [...nav[1].matchAll(/href="([^"]+)" aria-current="(page|true)"/g)].map((m) => `${m[1]} ${m[2]}`);
    assert.deepEqual(current, section ? [`${section} ${first ? 'page' : 'true'}`] : [], `${file} current`);
  }
});

test('the next links walk every page in order and end back at the start', () => {
  const route = ['/how/', '/tech/', '/grid/', '/grid/wires/', '/grid/connect/', '/keep/', '/keep/dispatch/', '/cost/compare/', '/cost/', '/cost/invest/', '/run/', '/run/together/', '/'];
  for (let i = 0; i < route.length - 1; i++) {
    const next = read(`${route[i].slice(1)}index.html`).match(/<a class="next"[^>]*>/g);
    assert.equal(next?.length, 1, route[i]);
    assert.ok(next[0].includes(`href="${route[i + 1]}"`), `${route[i]} leads to ${route[i + 1]}`);
  }
  assert.ok(read('how/hydro/index.html').includes('href="/grid/"><picture>'), 'the last plant leads on to moving power');
});

const walk = (dir) => fs.readdirSync(path.join(PUBLIC, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
test('the empty prices page is gone and nothing links to it', () => {
  assert.ok(!fs.existsSync(path.join(PUBLIC, 'prices')), 'public/prices/ is removed');
  for (const f of walk('.').filter((x) => /\.(html|js|txt|json)$/.test(x) && !x.startsWith('ds'))) assert.ok(!/(href="|Disallow: |['"`])\/prices\//.test(read(f)), `${f} links /prices/`);
});

test('the dead atb.nrel.gov address and the hand-copied Lazard figures are gone', () => {
  for (const f of walk('.').filter((x) => /\.(html|js|json)$/.test(x) && !x.startsWith('ds'))) {
    assert.ok(!read(f).includes('atb.nrel.gov'), `${f} links the address that no longer resolves`);
    assert.ok(!/lazard/i.test(read(f)), `${f} still cites Lazard`);
  }
});

test('the home page shows the five parts in order, each with a way in, and has one primary button', () => {
  const home = read('index.html');
  assert.deepEqual([...home.matchAll(/<section class="band" id="([a-z]+)"/g)].map((m) => m[1]), ['make', 'move', 'keep', 'pay', 'run']);
  for (const h of ['/how/', '/grid/', '/keep/', '/cost/compare/', '/cost/', '/cost/invest/', '/run/']) assert.ok(home.includes(`href="${h}"`), h);
  assert.equal([...home.matchAll(/nk-btn--primary/g)].length, 1);
});

// One statement of what the site covers, used word for word wherever the site describes itself.
test('the scope statement is the same on the home page, in its description, on the help page and in the package files', () => {
  const scope = read('scope.txt').trim();
  const home = read('index.html');
  assert.ok(home.includes(`<meta name="description" content="${scope}">`), 'home description');
  // the heading over the picture already says this, so the line under it says what to do instead
  assert.ok(!home.includes(`<p class="dash__lede">${scope}</p>`), 'home standfirst repeats the heading');
  assert.ok(read('help/index.html').includes(`<p>${scope}</p>`), 'help page');
  for (const f of ['../package.json', '../app.json']) assert.ok(JSON.parse(read(f)).description === scope, f);
  assert.ok(read('../README.md').includes(scope), 'README');
  assert.ok(!/sells? for\.|source for every number/.test(home + read('../README.md')), 'no promise of price data the site does not have');
});

test('the manual light or dark choice is on the settings page, and no page has a header theme button', () => {
  const st = read('settings/index.html');
  assert.deepEqual([...st.matchAll(/<input type="radio" name="theme" value="([a-z]+)"/g)].map((m) => m[1]), ['auto', 'light', 'dark']);
  assert.match(st, /<script type="module" src="\/js\/settings\.js"><\/script>/);
  for (const f of walk('.').filter((x) => x.endsWith('.html'))) {
    assert.ok(!/<button[^>]*data-theme-toggle/.test(read(f)), `${f} has a theme button`);
    if (f !== '404.html') assert.match(read(f), /href="\/settings\/"/, `${f} links to Settings`);
  }
});

test('no em dashes in the new or changed pages', () => {
  for (const file of Object.keys(PAGES)) assert.ok(!read(file).includes('—'), file);
  assert.ok(!css.includes('—'));
});

test('no page carries an inline style attribute, which the content policy would refuse', () => {
  const pages = ['index.html', 'cost/index.html', 'help/index.html', 'settings/index.html', 'how/index.html', '404.html',
    ...fs.readdirSync(path.join(PUBLIC, 'how'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `how/${d.name}/index.html`)];
  for (const p of pages) assert.equal((read(p).match(/\sstyle="/g) || []).length, 0, `${p} has an inline style attribute`);
});

test('the current step keeps the page ink on its quiet background, so it can be read', () => {
  const shared = fs.readFileSync(path.join(PUBLIC, 'how/explainer.css'), 'utf8');
  const rule = shared.match(/\.sol-steps button\[aria-current\][^{]*\{([^}]*)\}/);
  assert.ok(rule, 'the shared rule for the current step is there');
  assert.match(rule[0], /\.wnd-steps button\[aria-current\]/);
  assert.match(rule[1], /background:var\(--bg-alt\)/);
  assert.match(rule[1], /color:var\(--ink\)/, 'solar and wind set a light-on-accent colour of their own, which this must undo');
});


// Full areas of colour, one per kind of plant, in place of white cards and ruled lines (owner direction).
test('every plant picture sits on a colour of its own, in light and dark', () => {
  const tintOf = { 'gas-simple-cycle': 'ct', 'gas-combined-cycle': 'ccgt', solar: 'solar', wind: 'wind', battery: 'bess', nuclear: 'nuclear', hydro: 'hydro' };
  for (const [slug, tint] of Object.entries(tintOf)) {
    assert.match(html, new RegExp(`data-slug="${slug}" data-tint="${tint}"`), `${slug} card`);
    assert.ok(read(`how/${slug}/index.html`).includes(`<main id="main" class="gtp" data-tint="${tint}">`), `${slug} page`);
    assert.equal([...css.matchAll(new RegExp(`\\[data-tint="${tint}"\\]\\{--tint:`, 'g'))].length, 3, `${tint}: light, device dark, chosen dark`);
  }
  assert.equal([...read('cost/compare/index.html').matchAll(/<li class="plant"[^>]*data-tint="/g)].length, 7, 'prices');
});

test('the old Prices address goes to the home page, where the prices are now', () => {
  const pub = fileURLToPath(new URL('../public/', import.meta.url));
  for (const p of ['/prices', '/prices/', '/prices/index.html']) assert.deepEqual(redirectFor(pub, p), { status: 302, to: '/' }, p);
  assert.equal(redirectFor(pub, '/pricesx'), null);
});

// The sign-off is set in Power's heading face here, not the serif the other footers use (owner's choice).
test('the footer signature uses the heading font', () => {
  assert.match(css, /\.nk-foot \.nk-foot__made\{[^}]*font-family:var\(--font-display\)/);
});

test('the footer is one quiet row: no picture strip, no large sign-off, no extra link row', () => {
  assert.ok(!/shelf-/.test(css), 'site.css still draws the plant strip');
  assert.ok(!/nk-foot__made\{[^}]*fs-display/.test(css), 'the sign-off is large again');
  for (const f of walk('.').filter((x) => x.endsWith('.html'))) assert.ok(!/class="pw-end"/.test(read(f)), `${f} has an extra footer row`);
});

test('a machine page takes its colour again once the stylesheets are in, so Safari never leaves a grey box behind the picture', () => {
  assert.match(fs.readFileSync(new URL('../tools/web/src/stage.js', import.meta.url), 'utf8'), /readyState !== 'complete'\) addEventListener\('load', \(\) => \{ theme\(\); resize\(\); \}/);
  // and the built copy the pages load has it too
  const dir = new URL('../public/3d/', import.meta.url);
  assert.ok(fs.readdirSync(dir).some((f) => /readyState!=="complete"&&addEventListener\("load"/.test(fs.readFileSync(new URL(f, dir), 'utf8'))), 'run node tools/web/build.mjs');
});
