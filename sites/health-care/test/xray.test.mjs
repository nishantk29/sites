import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import * as hand from '../public/art/hand.js';
import { pose } from '../public/art/xray.js';

const pub = new URL('../public/', import.meta.url);
const home = readFileSync(new URL('index.html', pub), 'utf8');
const app = readFileSync(new URL('js/app.js', pub), 'utf8');

test('the X-ray has a still for every shape, small enough for a phone', () => {
  const plate = home.match(/data-xray[\s\S]*?<\/picture>/)[0];
  const stills = [...plate.matchAll(/(?:src|srcset)="(\/art\/[^"]+)"/g)].map((m) => m[1].slice(1));
  assert.equal(stills.length, 2);
  for (const file of stills) { assert.ok(existsSync(new URL(file, pub)), file); assert.ok(statSync(new URL(file, pub)).size < 60_000, file); }
});

test('every other picture exists, is light, keeps its shape while it loads, and waits until it is near', () => {
  for (const file of readdirSync(pub, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    for (const [tag, src] of readFileSync(new URL(file, pub), 'utf8').matchAll(/<img class="hc-art" src="\/([^"]+)"[^>]*>/g)) {
      assert.ok(statSync(new URL(src, pub)).size < 75_000, src);
      assert.match(tag, /width="\d+" height="\d+" alt=""/, `${file}: ${src}`);
      if (file === 'index.html') assert.match(tag, /loading="lazy"/, src);
    }
  }
});

test('the X-ray is a picture beside the words, and the broken wrist leads to the patient page', () => {
  assert.match(home, /data-xray aria-hidden="true"/);
  assert.match(home, /Maya's broken wrist[\s\S]*<a href="\/visit\/">/);
});

test('the moving X-ray is not loaded under reduced motion', () => {
  assert.match(app, /plate && !matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) import\('\/art\/play\.js'\)/);
});

test('the hand stands up in a tall space and lies along a phone', () => {
  assert.deepEqual(pose(384, 427).turn, [0, 1, 1, 0]);
  assert.deepEqual(pose(299, 304).turn, [0, 1, 1, 0]);
  assert.deepEqual(pose(375, 142).turn, [1, 0, 0, -1]);
});

test('the dye reaches every fingertip', () => {
  const runs = hand.arteries();
  assert.ok(runs.length > 10);
  assert.ok(Number.isFinite(hand.REACH) && hand.REACH > 15);
  for (const run of runs) assert.ok(run.from >= 0 && run.from + run.length <= hand.REACH);
});
