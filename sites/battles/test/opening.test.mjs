// Every battle page opens the same way: when and where, who is fighting (a colour chip for each side), why it matters and what
// to watch for, in a few plain lines. The ten pages are done one at a time; PENDING lists the ones still to do and may only shrink.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { TOLD } from '../battles.mjs';

const pages = join(dirname(fileURLToPath(import.meta.url)), '..', 'pages');
const PENDING = [];
const slugs = readdirSync(pages).filter((f) => f.endsWith('.mjs') && f !== 'site.mjs').map((f) => f.replace('.mjs', ''));
const words = (html) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

function opening(slug) {
  const src = readFileSync(join(pages, `${slug}.mjs`), 'utf8');
  const block = src.match(/<div class="opening" data-opening>([\s\S]*?)\n  <\/div>/);
  const watch = src.match(/<p class="opening__watch" data-opening>([\s\S]*?)<\/p>/);
  return block && watch ? { block: block[1], watch: watch[1] } : null;
}

test('the ten battle pages are all accounted for', () => {
  assert.equal(slugs.length, 10);
  for (const slug of PENDING) assert.ok(slugs.includes(slug), slug);
});

for (const slug of slugs.filter((s) => !TOLD.includes(s))) { // a battle told as a story opens inside the moment: story.test.mjs
  if (PENDING.includes(slug)) {
    test(`${slug}: still to open (remove it from PENDING when it does)`, () => {
      assert.equal(opening(slug), null, `${slug} has an opening now: take it out of PENDING`);
    });
    continue;
  }
  test(`${slug}: opens with when, who, why it matters and what to watch for`, () => {
    const o = opening(slug);
    assert.ok(o, 'the opening block is missing');
    const when = o.block.match(/<p class="opening__when">([\s\S]*?)<\/p>/);
    assert.ok(when && /\b\d{1,4}\b/.test(when[1]), 'a date in the first line');
    const sides = [...o.block.matchAll(/<li><i class="k k--[\w-]+"><\/i><span>([\s\S]*?)<\/span><\/li>/g)];
    assert.ok(sides.length >= 2, 'a colour chip and a line for each side');
    assert.ok(/<p class="opening__why">[\s\S]+?<\/p>/.test(o.block), 'why it matters');
    assert.match(o.watch, /<strong>Watch for<\/strong>/);
    const all = words(o.block) + words(o.watch);
    assert.ok(all <= 100, `the opening is ${all} words: keep it to 100`);
    assert.ok(!/\u2014|\u2013/.test(o.block + o.watch), 'no dashes');
  });
}
