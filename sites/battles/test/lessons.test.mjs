// Every battle teaches its strategy the same way: one short line a side for each chapter, the idea in one sentence, and where else it was used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAN, PLANS } from '../battles.mjs';

const slugs = Object.keys(PLAN);

for (const slug of slugs) {
  test(`${slug}: a lesson for every chapter, named as the home page names it`, async () => {
    const { CHAPTERS, LESSONS, STRATEGY } = await import(`../public/js/${slug}/battle.js`);
    assert.equal(LESSONS.length, CHAPTERS.length, 'one lesson a chapter');
    for (const line of LESSONS) {
      const keys = Object.keys(line);
      assert.equal(keys.length, 3, 'two sides and a reason');
      for (const key of keys) assert.ok(line[key] && line[key].length < 190, `${key}: a short line`);
    }
    assert.equal(STRATEGY, PLANS.find(([key]) => key === PLAN[slug][0])[1]);
  });

  test(`${slug}: full-screen page that ends on the idea and where else it was used`, async () => {
    const { IDEA } = await import(`../public/js/${slug}/battle.js`);
    const page = readFileSync(new URL(`../public/${slug}/index.html`, import.meta.url), 'utf8');
    assert.match(page, /href="\/css\/theatre\.css"/, 'the shared theatre, no paper look');
    assert.match(page, /The strategy: /);
    assert.match(page, /id="end"/);
    assert.match(page, /id="again"/);
    assert.match(page, /class="lesson__where"/, 'where else it was used');
    const idea = page.match(/<p>The idea: (.+?)<\/p>/)?.[1];
    assert.ok(idea, 'the idea is on the page');
    assert.equal(idea.split('. ').length, 1, 'one sentence');
    if (IDEA) assert.equal(idea, IDEA[0].toLowerCase() + IDEA.slice(1));
  });
}
