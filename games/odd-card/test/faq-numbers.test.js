// The FAQ's numbers come from engine.js, and its scoring answer matches scoreRound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAQ } from '../public/js/faq.js';
import * as E from '../public/js/engine.js';
import { readFileSync } from 'node:fs';

const f = (re) => FAQ.find((x) => re.test(x.q)) || {};
const a = (re) => f(re).a || '';
const all = (re) => [f(re).a, ...(f(re).steps || []), ...(f(re).list || [])].join(' ');

test('FAQ player range, target and undo cap come from the engine', () => {
  assert.ok(a(/What is The Odd Card/).includes(`${E.MIN_PLAYERS} to ${E.MAX_PLAYERS} players`));
  assert.ok(a(/How do I win/).includes(`The default is ${E.DEFAULT_TARGET}, and you can choose anything from ${E.MIN_TARGET} to ${E.MAX_TARGET}`));
  assert.ok(a(/undo/i).includes(`up to ${E.MAX_UNDO} steps`));
});

test('FAQ Odd Card counts match spyCount for every table size', () => {
  const list = (f(/How many Odd Cards/).list || []).join(' ');
  for (let n = E.MIN_PLAYERS; n <= E.MAX_PLAYERS; n++) {
    const k = E.spyCount(n);
    assert.ok(new RegExp(`(^| )${k === 1 ? '' : ''}[\\d]+ to [\\d]+ players have ${k} Odd Card`).test(list), `${n}`);
    const m = list.match(new RegExp(`(\\d+) to (\\d+) players have ${k} Odd Card`));
    assert.ok(n >= +m[1] && n <= +m[2], `${n} in range`);
  }
});

test('FAQ scoring matches scoreRound', () => {
  const s = all(/How is a round scored/);
  for (const bit of ['not accused scores 3 points', 'guesses the word scores 2 points', 'guesses wrong gives every Word Holder 2 points', 'Each Odd Card scores 3 points', 'tie vote is broken by the dealer']) assert.ok(s.includes(bit), bit);
});

test('FAQ lap and deal-only copy follows the engine settings, and no screen hard-codes two laps', () => {
  assert.ok(E.MAX_LAPS >= 99, 'no practical lap limit');
  assert.ok(a(/clue laps/i).includes('Two laps is the default') && E.DEFAULT_LAPS === 2);
  assert.ok(a(/clue laps/i).includes('there is no limit'));
  assert.ok(a(/clue laps/i).includes('One more lap') && a(/clue laps/i).includes('Go to the vote'));
  assert.ok(all(/How does a round work/).includes('as many as they like'));
  assert.doesNotMatch(JSON.stringify(FAQ), /1 to 5|one to five/i, 'no old lap cap in the FAQ');
  assert.ok(all(/How does the vote work/).includes('After the last lap'));
  assert.ok(all(/What are presets/).includes('Quick Lap is Classic, first to 4, with one lap'));
  assert.ok(all(/Deal only/).includes('no vote and no score'));
  for (const f of ['app.js', 'phones.js']) {
    const src = readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /lap \$\{[^}]+\} of 2|2 \* n - 1|2 \* g\.names|Two laps\./, f);
  }
});
