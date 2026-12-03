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
  for (const [, href] of html.matchAll(/href="(https?:[^"]+)"/g)) assert.match(href, /^https:\/\/[a-z0-9-]+\.hatethespurs\.com\/$/);
});

test('every screenshot the page uses is in public/shots', () => {
  for (const [, src] of html.matchAll(/src="\/shots\/([^"]+)"/g)) assert.ok(fs.existsSync(`public/shots/${src}`), src);
});

test('the page is up to date with data/sites.json and credits the alias', () => {
  assert.ok(html.indexOf(sites[0].name) < html.indexOf('Everything else'), 'first site is featured');
  assert.match(html, /Hate the Spurs/);
});
