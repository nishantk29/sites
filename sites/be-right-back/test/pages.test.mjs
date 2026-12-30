import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { headersFor } from '../../../scripts/static-rules.mjs';

const read = (file) => readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
const csp = headersFor(fileURLToPath(new URL('../public/', import.meta.url)))['content-security-policy'];
const PAGES = ['index.html', 'help/index.html', '404.html'];
const scripts = readdirSync(new URL('../public/', import.meta.url)).filter((f) => f.endsWith('.js'));

test('the only inline script is the one the security policy allows, with no inline styles', () => {
  for (const file of PAGES) {
    const html = read(file);
    for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(csp.includes(createHash('sha256').update(body).digest('base64')), file);
    assert.doesNotMatch(html, /\sstyle="|\son[a-z]+="/, file);
  }
});

test('every file a page asks for is there', () => {
  for (const file of PAGES) for (const [, path] of read(file).matchAll(/(?:src|href)="\/?([\w./-]+\.(?:js|css|svg|png))"/g)) assert.ok(existsSync(new URL(`../public/${path}`, import.meta.url)), `${file}: ${path}`);
});

test('nothing asks for a password and nothing is sent anywhere', () => {
  for (const file of scripts) assert.doesNotMatch(read(file), /type:\s*['"]password|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/, file);
});

test('each of the eight computers has its own log-on tune', () => {
  const tunes = [...read('desk.js').matchAll(/^  '(\d{4}-(?:win|mac))': (\[.*\]),$/gm)];
  assert.equal(tunes.length, 8);
  assert.equal(new Set(tunes.map((t) => t[2])).size, 8);
});

// The computers paint some pictures on a canvas and use them as backgrounds; the policy has to let them show.
test('pictures painted in the page are allowed by the security policy', () => {
  const dir = new URL('../public/', import.meta.url);
  const paints = readdirSync(dir).filter((f) => f.endsWith('.js')).some((f) => readFileSync(new URL(f, dir), 'utf8').includes('toDataURL'));
  const imgSrc = /img-src ([^;]*)/.exec(readFileSync(new URL('_headers', dir), 'utf8'))[1];
  if (paints) assert.ok(imgSrc.split(' ').includes('data:'), `img-src ${imgSrc}`);
});

// The owner asked for questions, not a picker: no answer may name the year it stands for.
test('the questions never name a year', () => {
  const words = [...read('opening.js').matchAll(/\['([^'\n]+)', (?:20\d\d|'(?:win|mac)')\]/g)].map((m) => m[1]);
  assert.equal(words.length, 14);
  for (const label of words) assert.doesNotMatch(label, /20\d\d|Windows|\bMac\b/, label);
  assert.doesNotMatch(read('index.html'), /id="years"|id="systems"/);
});

test('every hidden sticker can be earned, and only listed ones', () => {
  const finds = readFileSync(new URL('../public/finds.js', import.meta.url), 'utf8');
  const listed = [...finds.matchAll(/^ {2}\['(\w+)', 20\d\d,/gm)].map((m) => m[1]);
  assert.equal(listed.length, 13);
  const code = ['finds.js', 'desk.js', 'apps.js', 'y2009.js'].map((f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8')).join('\n');
  const earned = new Set([...code.matchAll(/\bfound\('(\w+)'\)/g)].map((m) => m[1]));
  assert.deepEqual([...earned].sort(), [...listed].sort());
});

test('every computer has a browser whose tabs all hold a page', () => {
  const web = readFileSync(new URL('../public/web.js', import.meta.url), 'utf8');
  for (const year of [2004, 2009, 2014, 2019]) {
    const block = web.split(`\n  ${year}: [`)[1].split('\n  ],')[0];
    assert.ok((block.match(/^ {4}\['/gm) || []).length >= 4, `${year} has pages`);
  }
  const uses = { 2004: 'desk.js', 2009: 'y2009.js', 2014: 'y2014.js', 2019: 'y2019.js' };
  for (const [year, file] of Object.entries(uses)) assert.match(readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8'), new RegExp(`brows(e|ing)\\(${year}`));
});
