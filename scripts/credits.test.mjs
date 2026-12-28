// Checks docs/credits.json against the folders in games/ and sites/. No network: URLs are only checked for shape.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderCredits } from './build-credits.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'credits.json'), 'utf8'));
const KINDS = new Set(['game', 'rules', 'library', 'font', 'data']);

function folders(section) {
  return fs.readdirSync(path.join(root, section), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `${section}/${d.name}`)
    .sort();
}

const expected = [...folders('games'), ...folders('sites')];
const apps = data.apps.map((a) => a.app);

test('every folder in games/ and sites/ has exactly one credits entry', () => {
  assert.deepEqual([...new Set(apps)].length, apps.length, 'no duplicate app entries');
  assert.deepEqual([...apps].sort(), expected, 'entries match the folders on disk');
});

test('every entry has a title, and needsReview names only known apps', () => {
  for (const a of data.apps) assert.ok(a.title && a.title.trim(), `${a.app} has a title`);
  for (const app of data.needsReview) assert.ok(apps.includes(app), `${app} is a known app`);
});

test('inspiredBy items have a name, a valid kind, and an https url when one is given', () => {
  for (const a of data.apps) {
    assert.ok(Array.isArray(a.inspiredBy), `${a.app} inspiredBy is a list`);
    for (const item of a.inspiredBy) {
      assert.ok(item.name && item.name.trim(), `${a.app} inspiredBy has a name`);
      assert.ok(KINDS.has(item.kind), `${a.app} kind "${item.kind}" is valid`);
      if (item.url) assert.match(item.url, /^https:\/\//, `${a.app} url is https`);
    }
  }
});

test('reusedCode items have a name, a non-empty licence, and an https url', () => {
  for (const a of data.apps) {
    assert.ok(Array.isArray(a.reusedCode), `${a.app} reusedCode is a list`);
    for (const item of a.reusedCode) {
      assert.ok(item.name && item.name.trim(), `${a.app} reusedCode has a name`);
      assert.ok(item.licence && item.licence.trim(), `${a.app} ${item.name} has a licence`);
      assert.match(item.url, /^https:\/\//, `${a.app} ${item.name} url is https`);
      assert.ok(Array.isArray(item.files), `${a.app} ${item.name} lists files`);
    }
  }
});

test('every app has a note', () => {
  for (const a of data.apps) assert.ok(a.note && a.note.trim(), `${a.app} has a note`);
});

test('docs/credits.md is generated from the current docs/credits.json', () => {
  const md = fs.readFileSync(path.join(root, 'docs', 'credits.md'), 'utf8');
  assert.equal(md, renderCredits(data), 'run node scripts/build-credits.mjs');
});

// Visitors read these on the homepage's credits page. Its browser test is not part of CI, so a file path got through; this one is.
const shown = data.apps.flatMap((a) => [a.attribution, ...[...a.inspiredBy, ...a.reusedCode].flatMap((c) => [c.name, c.by, c.licence])].filter(Boolean).map((text) => ({ app: a.app, text })));

test('credits a visitor reads are plain words: no repository paths, no file names', () => {
  for (const { app, text } of shown) assert.doesNotMatch(text, /public\/|\.(?:md|css|mjs|json|html)\b/, `${app}: "${text}"`);
});

test('the homepage’s credits page is built from the current credits', () => {
  const page = fs.readFileSync(path.join(root, 'sites/sites-hub/public/credits/index.html'), 'utf8').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  for (const { app, text } of shown) if (app.startsWith('sites/')) assert.ok(page.includes(text), `${app}: "${text}" is missing; run npm run build in sites/sites-hub`);
});
