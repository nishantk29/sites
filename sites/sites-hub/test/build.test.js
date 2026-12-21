// Smoke checks for the built directory page (run after `node scripts/build.mjs`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const html = fs.readFileSync('public/index.html', 'utf8');

test('every site has a host, a name and a description, with no duplicate hosts', () => {
  for (const s of sites) for (const k of ['host', 'name', 'desc', 'color', 'fact']) assert.ok(String(s[k] ?? '').trim(), `${s.host}: ${k}`);
  assert.equal(new Set(sites.map((s) => s.host)).size, sites.length);
});

test('the built page links every site over https on the main domain', () => {
  for (const s of sites) assert.ok(html.includes(`href="https://${s.host}.hatethespurs.com/"`), s.host);
  // The shared footer also links the credits page, at its anchor for this site.
  for (const [, href] of html.matchAll(/href="(https?:[^"]+)"/g)) assert.match(href, /^https:\/\/[a-z0-9-]+\.hatethespurs\.com\/(credits\/#[a-z-]+)?$/);
});

test('the page lists every site once, in file order, with only the shared scripts plus pick.js', () => {
  const links = [...html.matchAll(/class="card card--[a-z]+" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, sites.map((s) => `https://${s.host}.hatethespurs.com/`));
  // The shared light/dark script and the hidden 'coyg' egg module (the one footer script every site carries) are the only scripts.
  assert.doesNotMatch(html.replace(/<!-- nk-theme[\s\S]*?<!-- \/nk-theme -->|<script>\(function\(\)\{var d=document[\s\S]*?<\/script>|<script type="module" src="\/ds\/js\/egg\.js"><\/script>|<script src="\/pick\.js" defer><\/script>/g, ''), /<script/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
});

test('every card leads with a preview in light and dark, AVIF with WebP fallback, sized, lazy below the first, and the first preloaded', () => {
  const imgs = [...html.matchAll(/<img src="\/previews\/([a-z0-9-]+)-light\.webp" width="(\d+)" height="(\d+)" alt="" decoding="async" ([^>]*)>/g)];
  assert.deepEqual(imgs.map((m) => m[1]), sites.map((s) => s.host));
  imgs.forEach((m, i) => assert.match(m[4], i === 0 ? /fetchpriority="high"/ : /loading="lazy"/, m[1]));
  for (const s of sites) for (const scheme of ['light', 'dark']) for (const ext of ['avif', 'webp']) {
    const f = `public/previews/${s.host}-${scheme}.${ext}`;
    assert.ok(fs.existsSync(f) && fs.statSync(f).size < 40_000, `${f} exists and is under 40 KB`);
    if (scheme === 'dark') assert.ok(html.includes(`<source type="image/${ext}" media="(prefers-color-scheme: dark)" data-scheme="dark" srcset="/${f.slice(7)}">`), f);
  }
  assert.match(html, new RegExp(`<link rel="preload" as="image" type="image/avif" href="/previews/${sites[0].host}-light\\.avif" media="\\(prefers-color-scheme: light\\)"`));
});

test('every card carries one fact line, read from the site data where it can be, never NaN or undefined', () => {
  const facts = [...html.matchAll(/<span class="card__fact">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.equal(facts.length, sites.length);
  for (const f of facts) assert.doesNotMatch(f, /NaN|undefined|Invalid/);
  assert.match(facts[sites.findIndex((s) => s.host === 'nyctrains')], /^\d[\d,]* stations/);
  assert.match(facts[sites.findIndex((s) => s.host === 'gamenight')], /^\d+ games/);
});

test('the page weighs little: HTML, site CSS and pick.js under 24 KB before compression', () => {
  const kb = (html.length + fs.statSync('public/site.css').size + fs.statSync('public/pick.js').size) / 1024;
  assert.ok(kb < 24, `${kb.toFixed(1)} KB`);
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
  assert.doesNotMatch(text.replace(/\b(NYC|LIRR|PATH)\b/g, ''), /\b[A-Z]{3,}\b/);
});

test('the credits page has one section per site in docs/credits.json, and each site footer anchor exists', () => {
  const credits = fs.readFileSync('public/credits/index.html', 'utf8');
  const apps = JSON.parse(fs.readFileSync('../../docs/credits.json', 'utf8')).apps.filter((a) => a.app.startsWith('sites/'));
  for (const a of apps) assert.ok(credits.includes(`id="${a.app.slice(6)}"`), a.app);
  assert.match(html, /href="https:\/\/sites\.hatethespurs\.com\/credits\/#sites-hub"/);
});

test('each card has its own colour class and an index number, and the page has a pick button', () => {
  assert.equal(new Set(sites.map((s) => s.color)).size, sites.length, 'colours are distinct');
  const css = fs.readFileSync('public/site.css', 'utf8');
  for (const s of sites) {
    assert.ok(css.includes(`.card--${s.color}{`), `${s.color} has a class in site.css`);
    assert.ok(html.includes(`card--${s.color}"`), s.host);
  }
  sites.forEach((s, i) => assert.ok(html.includes(`<span class="card__no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`), `${s.host}: number`));
  assert.equal((html.match(/class="card__desc"/g) || []).length, sites.length);
  assert.match(html, /<button class="nk-btn nk-btn--secondary pick__go" id="pick" type="button" hidden>/);
  assert.ok(fs.statSync('public/pick.js').size < 2000);
});
