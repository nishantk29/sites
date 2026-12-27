import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES, verdict } from './ios-play.mjs';

const moved = { heard: ['click on Play'], reloaded: false, same: false, dialog: false, stuck: false, errors: [] };

test('a tap that moves on is fine; a stuck, reloading or erroring one is not', () => {
  assert.equal(verdict(moved), '');
  assert.equal(verdict({ ...moved, same: true, dialog: true }), '');
  for (const bad of [{ same: true }, { reloaded: true, same: false }, { stuck: true }, { errors: ['x'] }]) assert.notEqual(verdict({ ...moved, ...bad }), '', JSON.stringify(bad));
});

test('a tap the page never heard is not counted as the game sticking', () => {
  assert.match(verdict({ ...moved, heard: [], same: true }), /^not tested/);
});

test('nor is a run where the simulator clicks nothing at all', () => {
  assert.match(verdict({ ...moved, control: false, same: true }), /^not tested/);
});

test('every game pressed exists', () => {
  for (const g of GAMES) assert.ok(fs.existsSync(new URL(`../games/${g}/wrangler.jsonc`, import.meta.url)), g);
});
