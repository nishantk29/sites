import test from 'node:test';
import assert from 'node:assert/strict';
import { identify, inSquad } from '../scripts/names.mjs';

test('players without a profile link stay separate people, and are never taken for a namesake who has one', () => {
  const row = (player, url = '', nationality = 'England') => ({ player, url, nationality });
  const rows = [row('Andy Marshall'), row('Isaiah Osbourne'), row('Reece James', 'https://x/players/reece-james'), row('Reece James'), row('Reece James', '', 'Wales')];
  assert.equal(new Set(rows.map(identify)).size, rows.length);
  assert.equal(identify(rows[2]), 'reece-james');
  assert.equal(identify(rows[0]), identify(row('Andy Marshall')));
});

test('a full legal name finds the one player it fits, or nobody', () => {
  const squad = ['Anton Stach', 'Fábio Carvalho', 'Trey Nyoni', 'James Justin', 'Dan James', 'Ben White', 'Ben Whiteman'];
  assert.equal(inSquad('Anton Levi Stach', squad), 'Anton Stach');
  assert.equal(inSquad('Fabio Leandro Freitas Gouveia de Carvalho', squad), 'Fábio Carvalho');
  assert.equal(inSquad('Treymaurice Nyoni', squad), 'Trey Nyoni');
  assert.equal(inSquad('James Michael Justin', squad), 'James Justin');
  assert.equal(inSquad('Benjamin William White', squad), 'Ben White');
  assert.equal(inSquad('Someone Else', squad), undefined);
  assert.equal(inSquad('Benjamin White', ['Ben White', 'Benjamin White']), undefined);
});
