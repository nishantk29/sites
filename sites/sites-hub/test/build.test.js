// Smoke checks for the built directory page (run after `node scripts/build.mjs`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const html = fs.readFileSync('public/index.html', 'utf8');

test('every site has a host, a name and a description, with no duplicate hosts', () => {
  for (const s of sites) for (const k of ['host', 'name', 'desc', 'tag', 'try', 'color', 'emblem']) assert.ok(String(s[k] ?? '').trim(), `${s.host}: ${k}`);
  assert.equal(new Set(sites.map((s) => s.host)).size, sites.length);
});

test('the built page links every site over https on the main domain', () => {
  for (const s of sites) assert.ok(html.includes(`href="https://${s.host}.hatethespurs.com/"`), s.host);
  // The shared footer also links the credits page, at its anchor for this site.
  for (const [, href] of html.matchAll(/href="(https?:[^"]+)"/g)) assert.match(href, /^https:\/\/[a-z0-9-]+\.hatethespurs\.com\/(credits\/#[a-z-]+)?$/);
});

test('the page lists every site once, in file order, with no screenshots and only the shared scripts plus pick.js', () => {
  const links = [...html.matchAll(/class="card card--[a-z]+" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, sites.map((s) => `https://${s.host}.hatethespurs.com/`));
  // The shared top bar carries the app icon as an <img>; the page itself has no screenshots.
  assert.doesNotMatch(html.replace(/<header class="nk-top">[\s\S]*?<\/header>/, ""), /<img /);
  // The shared light/dark script and the hidden 'coyg' egg module (the one footer script every site carries) are the only scripts.
  assert.doesNotMatch(html.replace(/<!-- nk-theme[\s\S]*?<!-- \/nk-theme -->|<script>\(function\(\)\{var d=document[\s\S]*?<\/script>|<script type="module" src="\/ds\/js\/egg\.js"><\/script>|<script src="\/pick\.js" defer><\/script>/g, ''), /<script/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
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

test('each card has its own colour class, an emblem, a tag and a try line from the data, and the page has a pick button', () => {
  assert.equal(new Set(sites.map((s) => s.color)).size, sites.length, 'colours are distinct');
  const css = fs.readFileSync('public/site.css', 'utf8');
  for (const s of sites) {
    assert.ok(css.includes(`.card--${s.color}{`), `${s.color} has a class in site.css`);
    assert.ok(html.includes(`card--${s.color}"`), s.host);
    assert.ok(html.includes(`>${s.tag.replace(/&/g, '&amp;')}<`), `${s.host}: tag`);
    assert.ok(html.includes(`<b>Try</b> ${s.try}`), `${s.host}: try`);
  }
  assert.equal((html.match(/class="card__emblem"/g) || []).length, sites.length);
  assert.equal((html.match(/class="card__desc"/g) || []).length, sites.length);
  assert.match(html, /<button class="nk-btn nk-btn--secondary pick__go" id="pick" type="button" hidden>/);
  assert.ok(fs.statSync('public/pick.js').size < 2000);
});
