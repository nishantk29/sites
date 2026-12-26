// Smoke checks for the built directory page (run after `node scripts/build.mjs`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSites } from '../scripts/cards.mjs';

const sites = loadSites();
const html = fs.readFileSync('public/index.html', 'utf8');

test('every site has a host, a name and a description, with no duplicate hosts', () => {
  for (const s of sites) for (const k of ['host', 'name', 'desc']) assert.ok(String(s[k] ?? '').trim(), `${s.host}: ${k}`);
  assert.equal(new Set(sites.map((s) => s.host)).size, sites.length);
});

test('the built page links every site over https on the main domain', () => {
  for (const s of sites) assert.ok(html.includes(`href="https://${s.address ?? s.host}.hatethespurs.com/"`), s.host);
  // The shared footer also links the credits page, at its anchor for this site.
  for (const [, href] of html.matchAll(/href="(https?:[^"]+)"/g)) assert.match(href, /^https:\/\/[a-z0-9-]+\.hatethespurs\.com\/(credits\/#[a-z-]+)?$/);
});

const sections = () => [...html.matchAll(/<section class="site site--([a-z]+)"[\s\S]*?<\/section>/g)];

test('the page lists every site once, in file order, with only the shared scripts plus pick.js, the stage and the glass', () => {
  const links = [...html.matchAll(/<a class="go" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, sites.map((s) => `https://${s.address ?? s.host}.hatethespurs.com/`));
  assert.deepEqual(sections().map((m) => m[1]), sites.map((s) => s.host));
  // Besides the light/dark script and the footer egg: pick.js, the small loader that fetches the 3D scene, and the leaded glass.
  assert.doesNotMatch(html.replace(/<!-- nk-theme[\s\S]*?<!-- \/nk-theme -->|<script>\(function\(\)\{var d=document[\s\S]*?<\/script>|<script type="module" src="\/ds\/js\/egg\.js"><\/script>|<script src="\/pick\.js" defer><\/script>|<script type="module" src="\/(?:stage|glass)\.js"><\/script>/g, ''), /<script/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
});

test('every site has its own picture with words for it, so the page works without the 3D scene', () => {
  for (const [body, host] of sections()) {
    const img = body.match(/<img class="site__art" src="\/(art\/[a-z]+\.webp|art\/cards\/[a-z]+\.(?:svg|webp))" width="(?:1200" height="900|720" height="480)" alt="([^"]{20,})"/);
    assert.ok(img, host);
    assert.ok(fs.statSync(`public/${img[1]}`).size < 200_000, `${img[1]} is small enough to load on a phone`);
  }
  assert.doesNotMatch(html, /style=/, 'no inline styles under the content security policy');
});

test('the 3D scene is fetched only where it can be shown and motion is welcome, and its licences ship with it', () => {
  const loader = fs.readFileSync('public/stage.js', 'utf8');
  assert.match(loader, /prefers-reduced-motion: reduce/);
  assert.match(loader, /webgl2/);
  assert.match(loader, /import\('\.\/stage-3d\.js'\)/);
  assert.doesNotMatch(html, /stage-3d/, 'no page asks for the scene up front');
  assert.match(fs.readFileSync('public/stage-LICENSES.txt', 'utf8'), /three[\s\S]*MIT/i);
});

test('every site carries one fact line, read from the site data where it can be, never NaN or undefined', () => {
  const facts = [...html.matchAll(/<p class="site__fact">([^<]+)<\/p>/g)].map((m) => m[1]);
  assert.equal(facts.length, sites.filter((s) => s.fact).length, 'one fact line per site that has a fallback fact');
  for (const f of facts) assert.doesNotMatch(f, /NaN|undefined|Invalid/);
  assert.ok(facts.some((f) => /^\d[\d,]* stations/.test(f)), 'NYC Trains station count');
  assert.ok(facts.some((f) => /^\d+ games/.test(f)), 'Game Night game count');
});

// The budget is for the words and layout. The pictures load lazily after the first, and the 3D scene is a separate
// download that only capable screens ask for.
test('the page weighs little: HTML, site CSS and pick.js under 32 KB raw and 10 KB gzipped', async () => {
  const { gzipSync } = await import('node:zlib');
  const all = html + fs.readFileSync('public/site.css', 'utf8') + fs.readFileSync('public/pick.js', 'utf8');
  const kb = Buffer.byteLength(all) / 1024;
  const gz = gzipSync(all).length / 1024;
  assert.ok(kb < 32, `${kb.toFixed(1)} KB raw`);
  assert.ok(gz < 10, `${gz.toFixed(1)} KB gzipped`);
});

test('the page is up to date with data/sites.json and credits the alias', () => {
  for (const s of sites) assert.ok(html.includes(s.name.replace(/&/g, '&amp;')), s.name);
  assert.match(html, /Hate the Spurs/);
});

test('the masthead holds the brand, and each site name is a heading', () => {
  assert.match(html, /<h1 class="mast"><a class="nk-top__brand" href="\/"><span class="nk-top__name">Hate the Spurs<\/span><\/a><\/h1>/);
  assert.equal((html.match(/<h2 class="site__name"/g) || []).length, sites.length);
});

test('the not-found page is the shared one: a button home and every site, so a lost visitor is one tap from any of them', () => {
  const missing = fs.readFileSync('public/404.html', 'utf8');
  assert.match(missing, /<h1>Page not found<\/h1>/);
  assert.match(missing, /class="nk-btn nk-btn--primary" href="\/">Back to Hate the Spurs</);
  for (const s of sites) assert.ok(missing.includes(`href="https://${s.address ?? s.host}.hatethespurs.com/"`), s.host);
});

test('the copy follows the writing rules: no em dashes, no all-caps words, no exclamation marks', () => {
  const text = (html + fs.readFileSync('public/404.html', 'utf8')).replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(text, /\u2014/);
  assert.doesNotMatch(text, /!/);
  assert.doesNotMatch(text.replace(/\b(NYC|LIRR|PATH|VPN|PDF)\b/g, ''), /\b[A-Z]{3,}\b/);
});

test('the credits page has one section per site in docs/credits.json, and each site footer anchor exists', () => {
  const credits = fs.readFileSync('public/credits/index.html', 'utf8');
  const apps = JSON.parse(fs.readFileSync('../../docs/credits.json', 'utf8')).apps.filter((a) => a.app.startsWith('sites/'));
  for (const a of apps) assert.ok(credits.includes(`id="${a.app.slice(6)}"`), a.app);
  assert.match(html, /href="https:\/\/sites\.hatethespurs\.com\/credits\/#sites-hub"/);
});

test('the page has a pick button that stays hidden without JavaScript', () => {
  assert.match(html, /<button class="nk-btn nk-btn--primary pick__go" id="pick" type="button" hidden>/);
  assert.ok(fs.statSync('public/pick.js').size < 2000);
});

test('the hub serves its own typefaces: both files exist with their licences, every page preloads them, and nothing loads from another host', () => {
  const css = fs.readFileSync('public/site.css', 'utf8');
  const faces = [...css.matchAll(/@font-face\{[^}]*url\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(faces, ['/fonts/shrikhand-400.woff2', '/fonts/gabarito-var.woff2']);
  for (const f of [...faces, '/fonts/shrikhand-OFL.txt', '/fonts/gabarito-OFL.txt']) assert.ok(fs.statSync(`public${f}`).size > 1000, f);
  assert.match(css, /--font:"Gabarito"/);
  assert.match(css, /--font-display:"Shrikhand"/);
  for (const p of ['index.html', '404.html', 'help/index.html', 'credits/index.html']) {
    const page = fs.readFileSync(`public/${p}`, 'utf8');
    const preloads = [...page.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((m) => m[1]).sort();
    assert.deepEqual(preloads, [...faces].sort(), p);
    assert.doesNotMatch(page, /fonts\.(googleapis|gstatic)\.com/, p);
  }
  const credited = JSON.parse(fs.readFileSync('app.json', 'utf8')).credits.reusedCode.flatMap((c) => c.files);
  for (const f of faces) assert.ok(credited.includes(`public${f}`), `${f} is credited in app.json`);
});

test('the 3D keeps scrolling light: it starts after the page, and shadows are redrawn only when they would change', () => {
  const loader = fs.readFileSync('public/stage.js', 'utf8'), scene = fs.readFileSync('tools/stage/src/stage.js', 'utf8');
  assert.match(loader, /addEventListener\('load'/);
  assert.match(loader, /setTimeout\(later, 4000\)/, 'starts even if the page never finishes loading');
  assert.match(scene, /shadowMap\.autoUpdate = false/);
  assert.match(scene, /compileAsync/);
});

test('the homepage foot says COYG, drawn as letters with a name a screen reader can say', () => {
  assert.match(html, /<p class="why"><svg [^>]*role="img" aria-label="COYG">/);
});

test('City Hall Explained says how many plans and parts of government its guide holds, and shows no promise scorecard', () => {
  const home = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const count = (dir) => fs.readdirSync(new URL(`../../promise-tracker/data/guide/${dir}/`, import.meta.url)).filter((f) => f.endsWith('.json')).length;
  assert.ok(home.includes(`New York City only: ${count('policies')} plans and ${count('parts')} parts of government`));
  assert.doesNotMatch(home, /Policy Receipts|promises tracked|class="key"|data-print/);
});

test('the Manuals line carries no typed number: the library size comes from Manuals when the page is open', () => {
  assert.match(html, /<p class="site__fact">Official manuals, sorted by brand<\/p>/);
  assert.match(fs.readFileSync('public/pick.js', 'utf8'), /manuals\.hatethespurs\.com\/count\.json/);
});

test('data/sites.json holds no words or colours: those come from each site, so they cannot go stale here', () => {
  for (const s of JSON.parse(fs.readFileSync('data/sites.json', 'utf8'))) for (const k of ['name', 'desc', 'tint', 'art']) assert.equal(s[k], undefined, `${s.host}: ${k} belongs in its card.json`);
  assert.doesNotMatch(fs.readFileSync('public/site.css', 'utf8'), /--t-|\.site--/, 'no site is styled by hand in site.css');
});

test('every site wears its own ground, ink and lettering, in light and in dark', () => {
  const css = fs.readFileSync('public/cards.css', 'utf8');
  for (const s of sites) {
    for (const mode of ['light', 'dark']) assert.ok(css.includes(`--t-${s.host}:${s[mode].tint};--i-${s.host}:${s[mode].ink};`), `${s.host}, ${mode}`);
    if (s.font) assert.ok(css.includes(`.site--${s.host} .site__name{font-family:`), `${s.host}: run node tools/names.mjs`);
    if (s.font?.file) assert.ok(fs.statSync(`public/fonts/names/${s.host}.woff2`).size < 6000, `${s.host}: only the letters of its name`);
  }
  assert.match(html, /<link rel="stylesheet" href="\/cards\.css">/);
});

test('the stage floor is as long as the row of sites, so the last ones keep their shadows', () => {
  const scene = fs.readFileSync('tools/stage/src/stage.js', 'utf8');
  assert.match(scene, /PlaneGeometry\(GAP \* \(sections\.length \+ 4\), 30\)/);
  assert.match(scene, /floor\.position\.x = GAP \* \(sections\.length - 1\) \/ 2/);
});

test('the leaded glass has a pane for every site, on every page, and the page is whole without it', () => {
  const panes = fs.readFileSync('public/cards.css', 'utf8').match(/--panes:([^;]+);/)[1].split(' ');
  assert.equal(panes.length, sites.length);
  for (const c of panes) assert.match(c, /^#[0-9a-f]{6}$/i, 'glass.js reads six-digit colours');
  for (const p of ['index.html', '404.html', 'help/index.html', 'credits/index.html']) {
    const page = fs.readFileSync(`public/${p}`, 'utf8');
    assert.ok(page.indexOf('href="/glass.css"') > page.indexOf('href="/site.css"'), p);
    assert.match(page, /<script type="module" src="\/glass\.js">/, p);
  }
  const js = fs.readFileSync('public/glass.js', 'utf8'), css = fs.readFileSync('public/glass.css', 'utf8');
  assert.ok(sites.length <= 10, 'the shader holds ten panes; give it more room for an eleventh site');
  assert.match(js, /prefers-reduced-motion/);
  assert.match(css, /prefers-reduced-transparency:reduce\),\(prefers-contrast:more\),\(forced-colors:active\)/);
  assert.match(fs.readFileSync('public/site.css', 'utf8'), /\.nk-foot\{--band:#2b0a16/, 'plain dark red under the glass');
});
