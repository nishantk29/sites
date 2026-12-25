// A long score or setup screen must not push the button that carries the game on below the phone (owner ask 2026-12-24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

test('the shared sheet pins it to the foot of the screen', () => {
  assert.match(read('packages/card-table/felt.css'), /\.ft-pin\{position:sticky;bottom:0/);
});

test('every long screen with a next button uses it', () => {
  for (const [game, marks] of [['gin-rummy', ['gr-actions ft-pin', "{ class: 'ft-pin' }, over ?"]], ['cribbage', ['cb-actions ft-pin']], ['eights-wild', ["{ class: 'ft-pin' }, btn('Deal the cards'"]]]) {
    const app = read(`games/${game}/public/js/app.js`);
    for (const m of marks) assert.ok(app.includes(m), `${game}: ${m}`);
  }
});

test('a room lobby keeps Start on screen once it can be pressed', () => {
  assert.match(read('packages/rooms/public/rooms/rooms.css'), /\.rm-start:has\(\.f-btn:not\(:disabled\)\)\{position:sticky;bottom:0/);
  for (const f of ['views.js', 'seats-ui.js']) assert.ok(read(`packages/rooms/public/rooms/${f}`).includes('rm-actions rm-start'), f);
});
