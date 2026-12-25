// "How it works": the still matches the pen, the movement ends where it began, and every model of the kind links to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { howStills } from '../tools/ink/how.mjs';
import { espresso, MARKS, SECONDS } from '../public/ink/how-espresso.js';
import { howBySlug } from '../src/how.js';
import catalog from '../src/generated/catalog.js';
import worker from '../src/worker.js';

const get = (path) => worker.fetch(new Request(`https://manuals.hatethespurs.com${path}`), {});

test('the still in public/art is what the pen draws now (npm run build-ink)', async () => {
  for (const [name, svg] of Object.entries(howStills())) assert.ok(await readFile(new URL(`../public/art/${name}.svg`, import.meta.url), 'utf8') === svg, `${name}.svg is stale`);
});

test('the movement starts and ends on the still and is over within six seconds', () => {
  assert.equal(espresso(0, 0).path, espresso(1, 0).path);
  for (let i = 1; i < 10; i++) assert.match(espresso(i / 10, i).path, /^M[\d\s.qzM-]+$/);
  assert.ok(SECONDS <= 6);
});

test('the page has one step for each number on the drawing', async () => {
  const res = await get('/how/espresso-machine');
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(howBySlug('espresso-machine').steps.length, MARKS.length);
  assert.match(html, /<script type="module" src="\/ink\/how-play\.js"><\/script>/);
  assert.doesNotMatch(html, /\u2014|NaN|undefined/);
});

test('every catalog model of the kind links to its explainer, and no other model does', async () => {
  const yes = catalog.filter((e) => e.category === 'Espresso Machine'), no = catalog.find((e) => e.category !== 'Espresso Machine');
  assert.ok(yes.length);
  for (const e of yes) assert.match(await (await get(`/m/${e.brandSlug}/${e.modelSlug}`)).text(), /href="\/how\/espresso-machine"/);
  assert.doesNotMatch(await (await get(`/m/${no.brandSlug}/${no.modelSlug}`)).text(), /href="\/how\//);
});

test('an unknown kind is not found', async () => {
  assert.equal((await get('/how/toaster')).status, 404);
});
