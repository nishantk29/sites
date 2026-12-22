// Smoke checks for the built directory page (run after `node scripts/build.mjs`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const html = fs.readFileSync('public/index.html', 'utf8');

test('every site has a host, a name and a description, with no duplicate hosts', () => {
  for (const s of sites) for (const k of ['host', 'name', 'desc']) assert.ok(String(s[k] ?? '').trim(), `${s.host}: ${k}`);
  assert.equal(new Set(sites.map((s) => s.host)).size, sites.length);
});

test('the built page links every site over https on the main domain', () => {
  for (const s of sites) assert.ok(html.includes(`href="https://${s.host}.hatethespurs.com/"`), s.host);
  // The shared footer also links the credits page, at its anchor for this site.
  for (const [, href] of html.matchAll(/href="(https?:[^"]+)"/g)) assert.match(href, /^https:\/\/[a-z0-9-]+\.hatethespurs\.com\/(credits\/#[a-z-]+)?$/);
});

test('the page lists every site once, in file order, with only the shared scripts plus pick.js', () => {
  const links = [...html.matchAll(/class="card nk-tap" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, sites.map((s) => `https://${s.host}.hatethespurs.com/`));
  // The shared light/dark script and the hidden 'coyg' egg module (the one footer script every site carries) are the only scripts.
  assert.doesNotMatch(html.replace(/<!-- nk-theme[\s\S]*?<!-- \/nk-theme -->|<script>\(function\(\)\{var d=document[\s\S]*?<\/script>|<script type="module" src="\/ds\/js\/egg\.js"><\/script>|<script src="\/pick\.js" defer><\/script>/g, ''), /<script/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
});

test('every card leads with a banner redrawn from its site, built from that site\'s data, small and with no inline style', () => {
  const banners = [...html.matchAll(/<span class="card__banner">(<svg class="banner__svg" viewBox="0 0 400 250" aria-hidden="true" focusable="false">[\s\S]*?<\/svg>)<\/span>/g)].map((m) => m[1]);
  assert.equal(banners.length, sites.length, 'one banner per site');
  for (const b of banners) {
    assert.ok(b.length > 400, 'banner is drawn, not an empty frame');
    assert.ok(b.length < 4000, `banner is small (${b.length} bytes)`);
    assert.doesNotMatch(b, /style=|<script|<image|NaN|undefined/);
  }
  assert.doesNotMatch(html, /\/previews\//, 'no screenshot previews left');
  const all = banners.join('');
  assert.match(all, /Where the \d+ promises stand/, 'Policy Receipts scorecard');
  assert.match(all, /Times Sq-42 St/, 'NYC Trains station card');
  assert.match(all, /Step by step/, 'Reelmap steps');
  assert.match(all, / - User manual \(EN\)\.pdf/, 'Manuals file name');
  assert.match(all, /\d+ plant types/, 'Power intro');
  assert.match(all, />Mafia<\/text>/, 'Game Night covers (names wrap onto two lines)');
});

test('every card carries one fact line, read from the site data where it can be, never NaN or undefined', () => {
  const facts = [...html.matchAll(/<span class="card__fact">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.equal(facts.length, sites.filter((s) => s.fact).length, 'one fact line per site that has a fallback fact');
  for (const f of facts) assert.doesNotMatch(f, /NaN|undefined|Invalid/);
  assert.ok(facts.some((f) => /^\d[\d,]* stations/.test(f)), 'NYC Trains station count');
  assert.ok(facts.some((f) => /^\d+ games/.test(f)), 'Game Night game count');
});

// The six banners are inline SVG (about 10 KB raw), which replaced about 60 KB of preview images, so the page has no
// images at all; the budget counts them with the HTML and holds the whole first view to under 10 KB on the wire.
test('the page weighs little: HTML (banners included), site CSS and pick.js under 32 KB raw and 10 KB gzipped', async () => {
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

test('one hero card holds the brand, and each site name is a heading', () => {
  assert.equal((html.match(/class="hero"/g) || []).length, 1);
  assert.match(html, /<h1 class="hero__title">Hate the Spurs<\/h1>/);
  assert.equal((html.match(/<h3 class="card__name">/g) || []).length, sites.length);
});

test('the not-found page is the shared one: a button home and every site, so a lost visitor is one tap from any of them', () => {
  const missing = fs.readFileSync('public/404.html', 'utf8');
  assert.match(missing, /<h1>Page not found<\/h1>/);
  assert.match(missing, /class="nk-btn nk-btn--primary" href="\/">Back to Hate the Spurs</);
  for (const s of sites) assert.ok(missing.includes(`href="https://${s.host}.hatethespurs.com/"`), s.host);
});

test('the copy follows the writing rules: no em dashes, no all-caps words, no exclamation marks', () => {
  const text = (html + fs.readFileSync('public/404.html', 'utf8')).replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(text, /\u2014/);
  assert.doesNotMatch(text, /!/);
  assert.doesNotMatch(text.replace(/\b(NYC|LIRR|PATH|VPN)\b/g, ''), /\b[A-Z]{3,}\b/);
});

test('the credits page has one section per site in docs/credits.json, and each site footer anchor exists', () => {
  const credits = fs.readFileSync('public/credits/index.html', 'utf8');
  const apps = JSON.parse(fs.readFileSync('../../docs/credits.json', 'utf8')).apps.filter((a) => a.app.startsWith('sites/'));
  for (const a of apps) assert.ok(credits.includes(`id="${a.app.slice(6)}"`), a.app);
  assert.match(html, /href="https:\/\/sites\.hatethespurs\.com\/credits\/#sites-hub"/);
});

test('each card has an index number and the family tap states, and the page has a pick button', () => {
  sites.forEach((s, i) => assert.ok(html.includes(`<span class="card__no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`), `${s.host}: number`));
  assert.equal((html.match(/class="card nk-tap"/g) || []).length, sites.length);
  assert.equal((html.match(/class="card__desc"/g) || []).length, sites.length);
  assert.match(html, /<button class="nk-btn nk-btn--secondary pick__go" id="pick" type="button" hidden>/);
  assert.ok(fs.statSync('public/pick.js').size < 2000);
});

test('the hub serves its own typefaces: both files exist with their licences, every page preloads them, and nothing loads from another host', () => {
  const css = fs.readFileSync('public/site.css', 'utf8');
  const faces = [...css.matchAll(/@font-face\{[^}]*url\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(faces, ['/fonts/young-serif-400.woff2', '/fonts/familjen-grotesk-var.woff2']);
  for (const f of [...faces, '/fonts/young-serif-OFL.txt', '/fonts/familjen-grotesk-OFL.txt']) assert.ok(fs.statSync(`public${f}`).size > 1000, f);
  assert.match(css, /--font:"Familjen Grotesk"/);
  assert.match(css, /--font-display:"Young Serif"/);
  for (const p of ['index.html', '404.html', 'help/index.html', 'credits/index.html']) {
    const page = fs.readFileSync(`public/${p}`, 'utf8');
    const preloads = [...page.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((m) => m[1]).sort();
    assert.deepEqual(preloads, [...faces].sort(), p);
    assert.doesNotMatch(page, /fonts\.(googleapis|gstatic)\.com/, p);
  }
  const credited = JSON.parse(fs.readFileSync('app.json', 'utf8')).credits.reusedCode.flatMap((c) => c.files);
  for (const f of faces) assert.ok(credited.includes(`public${f}`), `${f} is credited in app.json`);
});
