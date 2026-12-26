// The Host and Join card is as wide as the buttons under it. It kept 5px of room for a shadow it no longer has, so its
// name box and button stopped short of Back (found 2026-12-26).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('the room card takes the full width', () => {
  const css = readFileSync(new URL('../public/rooms/rooms.css', import.meta.url), 'utf8');
  const card = css.match(/\.rm-card\{[^}]*\}/)[0];
  assert.match(card, /;margin:0\}$/);
  assert.doesNotMatch(card, /box-shadow/);
});
