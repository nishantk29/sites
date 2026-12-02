// Player counts on the hub cards. In The Odd Card the host holds a card and plays, so the count includes the host.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT } from './lib.mjs';

const src = fs.readFileSync(ROOT + '/public/games.js', 'utf8');
const card = (id) => src.slice(src.indexOf(`id: "${id}"`), src.indexOf('art:', src.indexOf(`id: "${id}"`)));

test('The Odd Card says 4 to 12 players, host included', () => {
  const c = card('odd');
  assert.match(c, /players: "4 to 12 players",/);
  assert.doesNotMatch(c, /Host/);
  assert.match(c, /count: "4–12"/);
});
