// Every battle teaches its strategy the same way: one short line a side for each chapter, the idea in one sentence, and where else it was used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAN, PLANS, TOLD } from '../battles.mjs';

const slugs = Object.keys(PLAN).filter((slug) => !TOLD.includes(slug)); // a battle told as a story lets the reader see it instead: story.test.mjs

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
    const idea = page.match(/<p class="lesson__idea">(.+?)<\/p>/)?.[1];
    assert.ok(idea, 'the idea is on the page');
    assert.equal(idea.split('. ').length, 1, 'one sentence');
    if (IDEA) assert.equal(idea, IDEA);
  });
}

// The panel colours each side's name. A reader matches that to the soldiers, so it has to be the side's own colour in the key.
const KEY = {
  adwa: ['shamma', 'khaki'], agincourt: ['england', 'france'], ayacucho: ['blue', 'carmine'], gettysburg: ['union', 'confederate'],
  malta: ['red', 'blue'], midway: ['blue', 'red'], panipat: ['warm', 'cool'],
};
for (const [slug, sides] of Object.entries(KEY)) test(`${slug}: what each side wants is written in that side's own colour`, () => {
  const css = ['../public/css/' + slug + '.css', '../public/site.css'].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8')).join('\n');
  const warm = (rule) => { const hex = css.match(new RegExp(`${rule} \\{[^}]*?#([0-9a-f]{6})`))[1]; return parseInt(hex.slice(0, 2), 16) > parseInt(hex.slice(4), 16); };
  assert.equal(warm('\\.theatre \\.lesson div:first-child dt'), warm(`\\.k--${sides[0]}`), sides[0]);
  assert.equal(warm('\\.theatre \\.lesson dt'), warm(`\\.k--${sides[1]}`), sides[1]);
});
