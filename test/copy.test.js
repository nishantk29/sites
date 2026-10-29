// Hub card copy (Nishant 2026-10-28: "Make sure the text is checked to avoid AI wording"). Shared lint vendored in test/kit/copy-lint.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintCopy } from './kit/copy-lint.mjs';
import { rd } from './lib.mjs';
const src = rd('public/games.js');
const field = (id, key) => { const block = src.slice(src.indexOf(`id: "${id}"`)); return block.match(new RegExp(`${key}: "([^"]*)"`))[1]; };

test('copy lint: every hub card name, tag and about line has no AI wording', () => {
  const strings = [...src.matchAll(/(?:name|tag|about|players): "([^"]*)"/g)].map((m) => m[1]);
  assert.ok(strings.length >= 8);
  assert.deepEqual(strings.flatMap((s) => lintCopy(s).map((i) => `${i} in "${s.slice(0, 50)}"`)), []);
});
test('Quest card describes the real game: traitors (plural) sabotage quests, three successes, then the Assassin may name Merlin', () => {
  const about = field('quest', 'about'), tag = field('quest', 'tag');
  assert.doesNotMatch(about + tag, /\bthe saboteur\b/i, 'there is no single saboteur: any traitor on the party can sabotage');
  assert.match(about, /leader picks a party/); assert.match(about, /votes/); assert.match(about, /sabotage/);
  assert.match(about, /Three clean quests/); assert.match(about, /Assassin/); assert.match(about, /Merlin/);
});
test('copy lint catches a planted phrase (the gate is live)', () => { assert.ok(lintCopy('Embark on a seamless night').length >= 2); });
