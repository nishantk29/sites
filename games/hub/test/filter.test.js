// Hub logic in public/shelf.js (pure, no DOM): the players filter, the collections, Tonight's pick, the cover colours and the
// tile and sheet markup. The page (app.js) and the no-JavaScript prerender both call these.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { loadGames, loadPage, visibleGames } from './lib.mjs';

const { gnShelf: S } = loadPage();
const all = loadGames();
const byId = (id) => all.find((g) => g.id === id);
const plain = (x) => JSON.parse(JSON.stringify(x)); // vm-realm arrays fail strict deepEqual
const ids = (list) => list.map((g) => g.id).sort();
const fitting = (b) => ids(visibleGames().filter((g) => g.kind === 'game' && S.fits(g, b)));

test('players: a game fits a bucket when its player range overlaps it; max null means no upper limit', () => {
  assert.deepEqual(plain(S.PLAYERS.map((p) => p.label)), ['Any', '1', '2', '3-4', '5+']);
  assert.equal(S.fits(byId('mafia'), '3-4'), false, 'Mafia needs 5');
  assert.equal(S.fits(byId('mafia'), '5+'), true);
  assert.equal(S.fits(byId('hearts'), '3-4'), true, 'Hearts takes 1 to 4');
  assert.equal(S.fits(byId('hearts'), '5+'), false);
  assert.equal(S.fits(byId('brass'), 'any'), true, 'Any');
  assert.equal(S.fits(byId('brass'), 'nonsense'), true, 'an unknown bucket filters nothing');
});
test('players: the visible games each bucket shows', () => {
  assert.deepEqual(fitting('1'), ['beeswax', 'breaker', 'cribbage', 'earlyround', 'eightswild', 'fourgroups', 'gin-rummy', 'hearts', 'linesdown', 'numberpath', 'onthehour', 'propertydeal', 'rightofway', 'spades', 'wards', 'whodunit', 'wordladder']);
  assert.deepEqual(fitting('2'), ['beeswax', 'bluff', 'clue', 'cribbage', 'earlyround', 'eightswild', 'gin-rummy', 'hearts', 'lastletter', 'propertydeal', 'spades']);
  assert.deepEqual(fitting('3-4'), ['beeswax', 'bluff', 'clue', 'earlyround', 'eightswild', 'hearts', 'imposter', 'lastletter', 'odd', 'propertydeal', 'spades']);
  assert.deepEqual(fitting('5+'), ['bluff', 'clue', 'eightswild', 'imposter', 'lastletter', 'mafia', 'odd', 'propertydeal']);
});
test('collections (owner, 2026-12-21): Party games, Card table, Daily puzzles, Action games, then Helpers', () => {
  const shelves = S.shelves(visibleGames());
  assert.deepEqual(plain(shelves.map((s) => [s.title, s.games.map((g) => g.id)])), [
    ['Party games', ['mafia', 'imposter', 'odd', 'clue', 'bluff', 'lastletter']],
    ['Card table', ['gin-rummy', 'hearts', 'spades', 'cribbage', 'eightswild', 'propertydeal']],
    ['Daily puzzles', ['fourgroups', 'whodunit', 'numberpath', 'wordladder', 'breaker']],
    ['Action games', ['linesdown', 'onthehour', 'beeswax', 'wards', 'earlyround', 'rightofway']],
  ]);
  assert.deepEqual(plain(S.helpersOf(visibleGames()).map((g) => g.id)), ['brass']);
});
test('every visible entry sits on exactly one shelf; one no collection names lands on "More games"', () => {
  const placed = plain([...S.shelves(visibleGames()).flatMap((s) => s.games), ...S.helpersOf(visibleGames())].map((g) => g.id));
  assert.deepEqual([...placed].sort(), visibleGames().map((g) => g.id).sort());
  assert.equal(new Set(placed).size, placed.length, 'no entry on two shelves');
  const extra = { ...byId('odd'), id: 'newgame', name: 'New game' };
  assert.deepEqual(plain(S.shelves([...visibleGames(), extra]).at(-1)), { id: 'more', title: 'More games', blurb: '', games: [extra] });
});
test('the four hidden games (owner, 2026-12-21) stay off the hub: Quest Night, The Gilded Chamber, Two Truths, Table Questions', () => {
  for (const id of ['quest', 'gilded', 'truths', 'table']) assert.equal(byId(id).visible, false, id);
});
test("Tonight's pick: the same game all day, a different one the next, only games that fit, puzzles only when nothing else does", () => {
  const v = visibleGames();
  const a = S.tonight(v, 'any', 20000), b = S.tonight(v, 'any', 20001);
  assert.equal(S.tonight(v, 'any', 20000).id, a.id, 'stable within a day');
  assert.notEqual(a.id, b.id, 'moves on the next day');
  assert.equal(S.tonight(v, 'any', 20000, 1).id, b.id, 'Another pick steps to the next game');
  for (let d = 0; d < 40; d++) {
    const g = S.tonight(v, '5+', d);
    assert.ok(S.fits(g, '5+') && g.kind === 'game', g.id);
    assert.ok(!['fourgroups', 'whodunit', 'numberpath', 'wordladder', 'breaker'].includes(S.tonight(v, '2', d).id), 'no solo puzzle when party games fit');
    assert.ok(S.fits(S.tonight(v, '1', d), '1'));
  }
  assert.equal(S.tonight([byId('brass')], 'any', 0), null, 'a helper is never the pick');
});
test('labels: players read the same on every tile, from the numbers', () => {
  assert.deepEqual(['mafia', 'hearts', 'fourgroups', 'propertydeal'].map((id) => S.playersShort(byId(id))), ['5+ players', '1-4 players', '1 player', '1-5 players']);
  assert.equal(S.howPlayed(byId('imposter')), "One phone or everyone's own");
  assert.equal(S.howPlayed(byId('hearts')), "One phone or everyone's own");
  assert.equal(S.howPlayed(byId('spades')), 'One phone');
});
test('works offline: every visible game; only the room-only games need a connection, and they are hidden', () => {
  for (const g of visibleGames()) assert.equal(S.worksOffline(g), true, g.id);
  for (const id of S.ROOM_ONLY) assert.equal(byId(id).visible, false, `${id} is room-only and hidden`);
  for (const g of visibleGames()) assert.match(S.tile(g), /<span aria-hidden="true">Offline( after setup)?<\/span>/, g.id);
});
test('covers: one lightness band per theme (even brightness), the mark reads at 3:1 or better on every cover', () => {
  const L = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  for (const mode of ['light', 'dark']) {
    const lums = visibleGames().map((g) => L(S.tone(g.color, mode)));
    assert.ok(Math.max(...lums) / Math.min(...lums) < 2.2, `${mode}: covers within a narrow band (${Math.min(...lums).toFixed(2)} to ${Math.max(...lums).toFixed(2)})`);
    for (const g of visibleGames()) { const c = S.tone(g.color, mode); assert.ok(S.ratio(c, S.inkOn(c, mode)) >= 3, `${g.id} ${mode}`); }
  }
  // one ink per theme: dark ink on every light cover, cream on every dark one
  assert.equal(new Set(visibleGames().map((g) => S.inkOn(S.tone(g.color, 'light')))).size, 1);
  assert.equal(new Set(visibleGames().map((g) => S.inkOn(S.tone(g.color, 'dark'), 'dark'))).size, 1);
});
test('the tile and sheet markup escape game text and link the game and its How to play', () => {
  const g = { ...byId('odd'), name: 'A & <B>' };
  assert.match(S.tile(g), /A &amp; &lt;B>/);
  assert.match(S.tile(g), /<a class="box" href="https:\/\/oddcard\.hatethespurs\.com" data-id="odd"/);
  assert.match(S.details(g), /<a class="f-btn f-btn--primary" href="https:\/\/oddcard\.hatethespurs\.com" data-play="odd">Play<\/a>/);
  assert.match(S.details(g), /href="https:\/\/oddcard\.hatethespurs\.com\/help">How to play<\/a>/);
  assert.match(S.details(g), /<dt>Offline<\/dt><dd>Works offline on one shared phone<\/dd>/);
});
test('every entry has a kind: games are kind game, helper tools are kind helper, nothing else', () => {
  for (const g of all) assert.ok(g.kind === 'game' || g.kind === 'helper', `${g.id}: ${g.kind}`);
  assert.equal(byId('brass').kind, 'helper');
});
test('every game with rooms (a public/rooms folder) says Everyone\u2019s own phone', () => {
  const root = new URL('../../', import.meta.url);
  for (const dir of readdirSync(root)) {
    let wr; try { wr = readFileSync(new URL(`${dir}/wrangler.jsonc`, root), 'utf8'); } catch { continue; }
    if (!existsSync(new URL(`${dir}/public/rooms`, root))) continue;
    const g = all.find((x) => x.kind === 'game' && wr.includes(`"${new URL(x.href).host}"`));
    if (g) assert.ok(g.styles.includes('own-phones'), `${g.id} has rooms`);
  }
});
test('at a glance: every visible game says players, length, devices and offline, in words a screen reader gets', () => {
  for (const g of visibleGames()) {
    const icons = S.facts(g).map((f) => f.icon);
    for (const i of ['players', 'offline']) assert.ok(icons.includes(i), `${g.id}: ${i}`);
    assert.ok(icons.includes('phone') || icons.includes('phones'), `${g.id}: devices`);
    assert.equal(icons.includes('time'), g.kind === 'game', `${g.id}: add its length to MINUTES in shelf.js`);
    for (const f of S.facts(g)) assert.ok(S.glance(g).includes(`<span class="sr-only">${S.esc(f.says)}. </span>`), g.id);
  }
});
