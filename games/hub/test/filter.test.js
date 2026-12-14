// Filter logic, the live count sentence and the pick: pure functions in public/shelf.js, tested with node --test (no DOM).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { loadGames, loadPage, visibleGames } from './lib.mjs';

const { gnShelf: S } = loadPage();
const all = loadGames();
const byId = (id) => all.find((g) => g.id === id);
const st = (o = {}) => ({ ...S.ANY, ...o });
const ids = (list) => list.map((g) => g.id).sort();

test('a game fits a group when the group size is inside its range; max null means no upper limit', () => {
  const mafia = byId('mafia'), odd = byId('odd');
  assert.equal(S.fitsPlayers(mafia, 4), false, 'Mafia needs 5');
  assert.equal(S.fitsPlayers(mafia, 5), true);
  assert.equal(S.fitsPlayers(mafia, 99), true, 'max null: no upper limit');
  assert.equal(S.fitsPlayers(odd, 12), true, 'Odd Card goes up to 12');
  assert.equal(S.fitsPlayers(byId('quest'), 12), false, 'Quest Night stops at 10');
  assert.equal(S.fitsPlayers(byId('brass'), null), true, 'Any');
});
test('Road trip with 4 people: the road-trip games that take 4: two talking games and the two 4-player card games', () => {
  assert.deepEqual(ids(all.filter((g) => S.matches(g, st({ sit: 'road-trip', n: 4 })))), ['bluff', 'hearts', 'lastletter', 'spades']);
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ sit: 'road-trip', n: 4 })))), ['bluff', 'hearts', 'lastletter', 'spades']);
});
test('situation x player count x style combinations narrow the shelf together', () => {
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ n: 4 })))), ['bluff', 'clue', 'eightswild', 'hearts', 'imposter', 'lastletter', 'odd', 'propertydeal', 'rare', 'spades', 'table', 'truths'], 'Brass Wallet is a helper tool, not a game: it never shows in the filters');
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ sit: 'big-group', n: 5 })))), ['clue', 'gilded', 'imposter', 'mafia', 'odd', 'quest', 'rare', 'table', 'truths']);
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ sit: 'dinner', style: 'own-phones' })))), ['bluff', 'odd', 'rare', 'table', 'truths'], 'Two Truths, Table Questions and Rare Answer have rooms on everyone\u2019s own phone');
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ style: 'secret-roles', n: 6 })))), ['gilded', 'imposter', 'mafia', 'quest']);
  assert.deepEqual(ids(all.filter((g) => S.matches(g, st({ style: 'no-setup', n: 12 })))), ['table'], 'No setup for 12: Table Questions (2-12), Two Truths stops at 10');
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ n: 12 })))), ['mafia', 'odd', 'rare', 'table'], '12 or more: Mafia has no upper limit, The Odd Card, Rare Answer and Table Questions go up to 12');
});
test('the search matches the name and the alternate names, case-insensitively, and combines with the filters', () => {
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ q: 'AVALON' })))), ['quest']);
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ q: 'werewolf' })))), ['mafia']);
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ q: 'night', n: 4 })))), ['imposter'], 'Mafia and Quest are Night games but do not fit 4; Imposter Night does (4 to 10)');
  assert.deepEqual(ids(visibleGames().filter((g) => S.matches(g, st({ q: '   ' })))).length, visibleGames().filter((g) => g.kind === 'game').length, 'a blank search is no search');
});
test('the live count reads as a sentence: plural, singular, the group size, the situation, the style and the search', () => {
  assert.equal(S.describe(6, st({ n: 5 })), '6 games fit 5 people');
  assert.equal(S.describe(1, st({ n: 5 })), '1 game fits 5 people');
  assert.equal(S.describe(0, st({ n: 4, sit: 'road-trip' })), 'No games fit 4 people for road trip');
  assert.equal(S.describe(2, st({ sit: 'dinner', style: 'one-phone' })), '2 games for dinner with one phone');
  assert.equal(S.describe(5, st()), '5 games');
  assert.equal(S.describe(0, st()), 'No games');
  assert.equal(S.describe(1, st({ n: 12 })), '1 game fits 12 or more people');
  assert.equal(S.describe(2, st({ q: 'night' })), '2 games matching "night"');
});
test('pick one for us chooses a visible game at random and returns nothing from an empty list', () => {
  const list = visibleGames();
  assert.equal(S.pick(list, () => 0), list[0]);
  assert.equal(S.pick(list, () => 0.999), list[list.length - 1]);
  assert.equal(S.pick([], () => 0.5), null);
});
test('the picker only sees the games the filters show: pick over the filtered list stays inside it', () => {
  const shown = visibleGames().filter((g) => S.matches(g, st({ n: 4 })));
  for (const r of [0, 0.3, 0.7, 0.99]) assert.ok(shown.includes(S.pick(shown, () => r)));
});
test('the box markup escapes game text and links the game href', () => {
  const html = S.box({ ...byId('odd'), name: 'A & <B>' });
  assert.match(html, /A &amp; &lt;B>/);
  assert.match(html, /href="https:\/\/oddcard\.hatethespurs\.com"/);
});
test('every entry has a kind: games are kind game, helper tools are kind helper, nothing else', () => {
  for (const g of all) assert.ok(g.kind === 'game' || g.kind === 'helper', `${g.id}: ${g.kind}`);
  assert.equal(byId('brass').kind, 'helper');
});
test('filters only ever match games: a helper tool is never shown by a filter or a search', () => {
  const brass = byId('brass');
  assert.equal(S.matches(brass, st()), false, 'no filter at all');
  assert.equal(S.matches(brass, st({ q: 'brass' })), false, 'search for its own name');
  assert.equal(S.matches(brass, st({ n: 2 })), false, 'a player count it fits');
  assert.ok(S.filterGames(all, st()).every((g) => g.kind === 'game'), 'the filtered list is games only');
});
test('pick one for us only picks games: it never returns a helper tool, even from a list that holds one', () => {
  const list = visibleGames();
  for (const r of [0, 0.25, 0.5, 0.75, 0.999]) assert.equal(S.pick(list, () => r).kind, 'game', `pick at ${r}`);
  assert.equal(S.pick([byId('brass')], () => 0), null, 'a list of only a helper picks nothing');
});
test('Pick a game works on the shelf’s DOM boxes (what app.js passes), and only ever picks a game box', () => {
  const games = visibleGames();
  const box = (id) => ({ dataset: { id } });
  const els = [box('brass'), ...games.map((g) => box(g.id))];
  for (const r of [0, 0.5, 0.999]) {
    const chosen = S.pickBox(els, games, () => r);
    assert.ok(chosen, `a box is picked at ${r}`);
    assert.notEqual(chosen.dataset.id, 'brass');
  }
  assert.equal(S.pickBox([], games, () => 0), null);
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /S\.pickBox\(vis, games\)/);
});
test('every game with rooms (a public/rooms folder) is under the Everyone’s own phone filter', () => {
  const root = new URL('../../', import.meta.url);
  for (const dir of readdirSync(root)) {
    let wr; try { wr = readFileSync(new URL(`${dir}/wrangler.jsonc`, root), 'utf8'); } catch { continue; }
    if (!existsSync(new URL(`${dir}/public/rooms`, root))) continue;
    const g = all.find((x) => x.kind === 'game' && wr.includes(`"${new URL(x.href).host}"`));
    if (g) assert.ok(g.styles.includes('own-phones'), `${g.id} has rooms`);
  }
});
