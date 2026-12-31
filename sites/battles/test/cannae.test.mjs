// What Cannae's own story must keep to. The shape every told battle shares is in story.test.mjs, the pictures in cannae-stages.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS } from '../public/js/cannae/battle.js';

const page = readFileSync(new URL('../public/cannae/index.html', import.meta.url), 'utf8');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const story = text(page.slice(page.indexOf('<section class="tell"'), page.indexOf('<details class="deeper"'))), deeper = text(page.slice(page.indexOf('<details class="deeper"'), page.indexOf('</details>')));

test('the joke is told as Plutarch has it, before the fighting starts', () => {
  assert.match(story, /something more amazing/); assert.match(story, /Not one of them is called Gisco/); assert.ok(story.indexOf('Gisco') < story.indexOf('by the river'));
});

test('the story says where and when it was, and only after the reader has seen it', () => {
  assert.match(story, /This was Cannae, in southern Italy, in 216 BC/); assert.ok(story.indexOf('This was Cannae') > story.indexOf('most of them were dead'));
});

test('what the research found is all there under Dig deeper', () => {
  for (const { title, text: words } of CHAPTERS) { assert.ok(deeper.includes(title), title); assert.ok(deeper.includes(words), title); }
  for (const fact of ['about 80,000', 'about 40,000', 'about 6,000', 'about 10,000', 'about 70,000', 'about 48,000', 'about 5,700', 'about 8,000', '29 military tribunes', 'Schlieffen', 'First Panipat', 'double envelopment', 'Volturnus', '2 August', 'Ofanto', 'Maharbal', 'Lentulus', 'Canusium', 'Zama', 'Alexander Mosaic', 'Pliny the Elder']) assert.ok(deeper.includes(fact), fact);
  assert.match(deeper, /Nobody wrote down where each man stood/, 'and what is ours is said to be ours');
});

test('no paper look: the page is told over the full screen', () => {
  assert.match(page, /href="\/css\/story\.css"/);
});
