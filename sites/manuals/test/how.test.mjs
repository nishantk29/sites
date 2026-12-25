// "How it works": the stills match the pen, every movement ends where it began, and every model of a kind links to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { drawings, howFiles } from '../tools/ink/how.mjs';
import { HOW, howBySlug, howFor } from '../src/how.js';
import { GROUPS } from '../src/groups.js';
import catalog from '../src/generated/catalog.js';
import worker from '../src/worker.js';

const get = (path) => worker.fetch(new Request(`https://manuals.hatethespurs.com${path}`), {});

test('the stills and their frames are what the pen draws now (npm run build-ink)', async () => {
  for (const [name, text] of Object.entries(howFiles())) assert.ok(await readFile(new URL(`../${name}`, import.meta.url), 'utf8') === text, `${name} is stale`);
});

test('every explainer has a drawing, and every drawing an explainer', () => {
  assert.deepEqual(HOW.map((h) => h.slug).sort(), drawings.map((d) => d.slug));
});

for (const { slug, draw, MARKS, SECONDS } of drawings) {
  test(`${slug}: the movement starts and ends on the still and is over within six seconds`, () => {
    assert.equal(draw(0, 0).path, draw(1, 0).path);
    for (let i = 1; i < 10; i++) assert.match(draw(i / 10, i).path, /^M[\d\s.qzM-]+$/);
    assert.ok(SECONDS <= 6);
  });

  test(`${slug}: the page has one step, one close look and one number for each part`, async () => {
    const h = howBySlug(slug), res = await get(`/how/${slug}`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.equal(h.steps.length, MARKS.length);
    for (const [, , step] of h.fixes) assert.ok(step >= 1 && step <= h.steps.length);
    assert.ok(GROUPS.some((g) => g.slug === h.group));
    for (const [, url] of h.sources) assert.match(url, /^https:\/\//);
    assert.match(html, /<script type="module" src="\/ink\/how-play\.js"><\/script>/);
    assert.doesNotMatch(html, /\u2014|NaN|undefined/);
  });
}

test('every catalog model of a kind links to its explainer, and no other model does', async () => {
  for (const e of catalog) {
    const how = howFor(e.category), html = how || e.brandSlug === 'sonos' ? await (await get(`/m/${e.brandSlug}/${e.modelSlug}`)).text() : null;
    if (how) assert.ok(html.includes(`href="/how/${how.slug}"`), e.model);
    else if (html) assert.doesNotMatch(html, /href="\/how\//);
  }
  assert.ok(howFor('Espresso Machine') && howFor('Dishwasher') && howFor('OLED TV') && howFor('French Door Refrigerator'));
});

test('one page lists every explainer, and the front page leads there', async () => {
  const html = await (await get('/how')).text();
  for (const h of HOW) assert.ok(html.includes(`href="/how/${h.slug}"`));
  assert.match(await (await get('/')).text(), /href="\/how"/);
});

test('an unknown kind is not found', async () => {
  assert.equal((await get('/how/toaster')).status, 404);
});
