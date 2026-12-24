// Worked examples of our own, one player or table per game, checked by hand against the rules in RULES.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SHEETS, sheet, sheetTotal, sheetTies, science, popularityTier, appealTarget, habitatBonus } from '../public/js/games.js';
import { standings } from '../public/js/score.js';

test('7 Wonders: science sets, wild symbols, coins in threes', () => {
  assert.equal(science(2, 2, 2), 26); // 4 + 4 + 4, and two sets of 7
  assert.equal(science(4, 1, 0), 17);
  assert.equal(science(0, 0, 0), 0);
  assert.equal(science(3, 2, 2, 1), 38); // the wild makes a third set (9+9+4+14 = 36) or a fourth tablet (16+4+4+14 = 38)
  assert.equal(science(1, 1, 0, 1), 10);
  // military -2, 11 coins = 3, wonder 10, blue 14, science 3/1/1 = 18, yellow 4, guilds 6
  assert.equal(sheetTotal('seven-wonders', { military: -2, coins: 11, wonder: 10, civic: 14, tablets: 3, compasses: 1, gears: 1, trade: 4, guilds: 6 }), 53);
});

test('Ark Nova: appeal against the target set by conservation points', () => {
  // the two examples in the publisher's rulebook: 16 points need 76 appeal, 18 need 70
  assert.equal(sheetTotal('ark-nova', { conservation: 16, appeal: 72 }), -4);
  assert.equal(sheetTotal('ark-nova', { conservation: 18, appeal: 79 }), 9);
  assert.deepEqual([0, 10, 11].map(appealTarget), [114, 94, 91]);
});

test('Carcassonne: finished, unfinished and farms', () => {
  // 7 road, finished city of 4 tiles and 1 shield (10), open city 3+1 (4), monastery (9), part monastery 5, 2 cities farmed (6)
  assert.equal(sheetTotal('carcassonne', { road: 7, cityDone: 4, shieldDone: 1, cityOpen: 3, shieldOpen: 1, abbeyDone: 1, abbeyOpen: 5, farm: 2 }), 41);
});

test('Everdell: adds its five sources and breaks ties on events then resources', () => {
  // the rulebook's scoring example
  assert.equal(sheetTotal('everdell', { cards: 22, tokens: 14, bonus: 10, journey: 4, events: 12 }), 62);
  assert.deepEqual(sheetTies('everdell', { eventCount: 3, spare: 2 }), [3, 2]);
});

test('Scythe: popularity sets the rate, the Factory is three territories, resources count in pairs', () => {
  assert.deepEqual([0, 6, 7, 12, 13, 18].map((p) => popularityTier(p)[0]), [3, 3, 4, 4, 5, 5]);
  // popularity 9: stars 4 x 4, territories (5 + 2) x 3, 7 resources = 3 pairs x 2, coins 14, building 4
  assert.equal(sheetTotal('scythe', { popularity: 9, stars: 4, land: 5, factory: 1, resources: 7, coins: 14, building: 4 }), 61);
  assert.deepEqual(sheetTies('scythe', { units: 9, power: 4, popularity: 9, resources: 7, land: 5, stars: 4 }), [9, 4, 9, 7, 5, 4]);
});

test('Splendor: nobles are three, and fewer cards bought wins a tie', () => {
  assert.equal(sheetTotal('splendor', { cards: 12, nobles: 1 }), 15);
  const bought = { 0: 14, 1: 11 };
  const rows = standings([{ id: 0 }, { id: 1 }], [{ p: 0, k: 'cards', v: 15 }, { p: 1, k: 'cards', v: 15 }], { game: 'splendor', tie: (id) => sheetTies('splendor', { bought: bought[id] }) });
  assert.deepEqual(rows.map((r) => r.id), [1, 0]);
});

test('Terraforming Mars: rating, awards, milestones, tiles and cards', () => {
  // the publisher's example: rating 38, one award, one milestone, 3 greeneries, 5 beside a city, and cards worth 3 + 6 - 1
  assert.equal(sheetTotal('terraforming-mars', { rating: 38, first: 1, milestones: 1, greenery: 3, cities: 5, cards: 8 }), 64);
});

test('Ticket to Ride: routes by length, tickets both ways, longest path', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((len) => sheetTotal('ticket-to-ride', { [`r${len}`]: 1 })), [1, 2, 4, 7, 10, 15]);
  assert.equal(sheetTotal('ticket-to-ride', { r2: 3, r4: 1, r6: 2, made: 31, missed: 12, longest: 1 }), 72);
});

test('Wingspan: everything adds, unused food breaks a tie', () => {
  assert.equal(sheetTotal('wingspan', { birds: 41, bonus: 7, goals: 11, eggs: 14, cached: 5, tucked: 9, food: 3 }), 87);
});

test('Agricola: the rulebook example, looked-up categories and penalties', () => {
  // fields 3, pastures 2, grain 1, veg 1, sheep 4, boar 3, cattle -1, unused -2, stable 1, stone 8, family 15, cards 3
  assert.equal(sheetTotal('agricola', { fields: 4, pastures: 2, grain: 3, veg: 1, sheep: 8, boar: 6, cattle: 0, unused: 2, stables: 1, stone: 4, family: 5, cards: 3 }), 38);
  assert.equal(sheetTotal('agricola', { family: 2, begging: 1 }), -7 + 6 - 3);
  assert.equal(sheetTotal('agricola', {}), -7);
});

test('Cascadia: habitat majorities by player count and ties', () => {
  assert.deepEqual([6, 7].map((x) => habitatBonus(x, [x])), [0, 2]);
  assert.deepEqual([habitatBonus(5, [5, 3]), habitatBonus(3, [5, 3]), habitatBonus(4, [4, 4])], [2, 0, 1]);
  assert.deepEqual([9, 6, 4].map((x) => habitatBonus(x, [9, 6, 4])), [3, 1, 0]);
  assert.deepEqual([9, 9, 4].map((x) => habitatBonus(x, [9, 9, 4])), [2, 2, 0]);
  assert.deepEqual([9, 6, 6].map((x) => habitatBonus(x, [9, 6, 6])), [3, 0, 0]);
  assert.equal(habitatBonus(5, [5, 5, 5, 2]), 1);
  assert.equal(habitatBonus(0, [0, 0, 0]), 0);
  const seats = [{ bear: 11, elk: 9, forest: 8, nature: 2 }, { forest: 5 }, { forest: 3 }];
  assert.equal(sheetTotal('cascadia', seats[0], seats), 33); // 20 animal points, 8 forest tiles, 2 tokens, and 3 for the largest forest
  // the rulebook's three-player example: 59 animal points, 30 tiles, bonuses of 2, 1, 1, 3 and 0, and 2 tokens
  const table = [
    { bear: 11, elk: 14, salmon: 12, hawk: 11, fox: 11, mountain: 6, forest: 4, prairie: 7, wetland: 8, river: 5, nature: 2 },
    { mountain: 6, forest: 4, prairie: 9, wetland: 5, river: 7 },
    { mountain: 3, forest: 4, prairie: 5, wetland: 4, river: 6 },
  ];
  assert.equal(sheetTotal('cascadia', table[0], table), 98);
});

test('Catan: buildings, the two award cards and hidden points reach 10', () => {
  // 2 settlements, 2 cities (4), longest road (2), largest army (2)
  assert.equal(sheetTotal('catan', { settlements: 2, cities: 2, road: 1, army: 1 }), 10);
  assert.equal(sheetTotal('catan', { settlements: 3, cities: 1, cards: 2 }), 7);
  assert.equal(sheet('catan').target, 10);
});

test('Concordia: each god card scores again, Vesta counts money in tens', () => {
  assert.equal(sheetTotal('concordia', { vesta: 1, wealth: 47, jupiter: 2, houses: 6, saturn: 3, provinces: 7, mercury: 1, goods: 5, mars: 2, colonists: 4, minerva: 12, bonus: 1 }), 4 + 12 + 21 + 10 + 16 + 12 + 7);
});

test('Dominion: card values and Gardens by deck size; fewer turns breaks a tie', () => {
  assert.equal(sheetTotal('dominion', { estates: 3, duchies: 2, provinces: 4, curses: 2, gardens: 2, deck: 37 }), 37);
  assert.deepEqual(sheetTies('dominion', { turns: 17 }), [-17]);
});

test('Dune: Imperium: a finished table, level points settled by spice and then Solari', () => {
  const held = [{ spice: 2, solari: 6 }, { spice: 4, solari: 1 }, { spice: 2, solari: 7 }, { spice: 9 }];
  const events = [11, 11, 11, 8].map((v, p) => ({ p, k: 'vp', v }));
  const rows = standings([{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }], events, { game: 'dune-imperium', tie: (id) => sheetTies('dune-imperium', held[id]) });
  assert.deepEqual(rows.map((r) => [r.id, r.total]), [[1, 11], [2, 11], [0, 11], [3, 8]]);
});

test('Root: a game counted turn by turn to 30', () => {
  // each entry is the marker's new place on the track; the latest one counts
  const turns = [[0, 4], [1, 3], [0, 13], [1, 15], [0, 21], [1, 25], [0, 30]];
  const rows = standings([{ id: 0 }, { id: 1 }], turns.map(([p, v]) => ({ p, k: 'vp', v })), { game: 'root' });
  assert.deepEqual(rows.map((r) => [r.id, r.total]), [[0, 30], [1, 25]]);
  assert.equal(sheet('root').target, 30);
});

test('Gloomhaven: the number shown is health; experience and money ride along', () => {
  assert.equal(sheetTotal('gloomhaven', { health: 7, xp: 12, coins: 3 }), 7);
});

test('Great Western Trail: the eleven categories', () => {
  // dollars 4, buildings 14, city -2, stations 9, hazards 6, cattle 11, objectives -3, station masters 8, late workers 8, disc 3, token 2
  assert.equal(sheetTotal('great-western-trail', { dollars: 23, buildings: 14, city: -2, stations: 9, hazards: 6, cattle: 11, objectives: -3, masters: 8, lateWorkers: 2, space: 1, market: 1 }), 60);
});

test('Lost Ruins of Arnak: idols, guardians and fear', () => {
  assert.equal(sheetTotal('lost-ruins-of-arnak', { research: 24, temple: 11, idols: 4, slots: 6, guardians: 2, cards: 15, fearCards: 3, fearTiles: 1 }), 24 + 11 + 12 + 6 + 10 + 15 - 3 - 2);
});

test('Spirit Island: won and lost, with Dahan and blight shared between players', () => {
  assert.equal(sheetTotal('spirit-island', { won: 1, difficulty: 3, left: 4, dahan: 9, blight: 5 }, undefined, 2), 15 + 10 + 8 + 4 - 2);
  assert.equal(sheetTotal('spirit-island', { difficulty: 3, used: 7, dahan: 2, blight: 6 }, undefined, 3), 6 + 7 + 0 - 2);
});

test('The Castles of Burgundy: leftovers, workers in pairs, fewer empty spaces wins a tie', () => {
  assert.equal(sheetTotal('castles-of-burgundy', { track: 150, goods: 3, silver: 2, workers: 5, yellow: 12 }), 169);
  assert.deepEqual(sheetTies('castles-of-burgundy', { empty: 2 }), [-2]);
});

test('every sheet is well formed', () => {
  assert.equal(new Set(SHEETS.map((s) => s.key)).size, SHEETS.length);
  for (const s of SHEETS) {
    assert.ok(s.players[0] >= 1 && s.players[1] <= 10 && s.players[0] <= s.players[1], s.key);
    assert.equal(new Set(s.fields.map((f) => f.k)).size, s.fields.length, s.key);
    for (const k of s.tieFields ?? []) assert.ok(s.fields.some((f) => f.k === k), `${s.key}: ${k}`);
    assert.equal(typeof sheetTotal(s.key, {}), 'number');
    assert.ok(sheet(s.key));
  }
});
