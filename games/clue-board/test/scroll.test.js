// A new screen starts at the top; a redraw of the same one keeps its place. app.js scrolls up when this key changes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { screenKey } from '../public/js/dom.js';

const g = (phase, col, row, round = 0) => ({ phase, round, cur: col === undefined ? null : { col, row } });

test('every step of a game is a new screen', () => {
  const steps = [screenKey('lobby'), screenKey('play', g('board')), screenKey('play', g('clue', 0, 0)), screenKey('play', g('choice', 0, 0)),
    screenKey('play', g('clue', 0, 1)), screenKey('play', g('reveal', 0, 1)), screenKey('play', g('board', undefined, undefined, 1))];
  steps.forEach((k, i) => i && assert.notEqual(k, steps[i - 1]));
});

test('a redraw of the same step keeps the scroll', () => {
  assert.equal(screenKey('lobby'), screenKey('lobby'));
  assert.equal(screenKey('play', g('steal', 2, 1)), screenKey('play', { ...g('steal', 2, 1), buzzed: 'u2' }));
});
