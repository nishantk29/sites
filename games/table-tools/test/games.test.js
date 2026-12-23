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
  assert.equal(sheetTotal('everdell', { cards: 32, tokens: 9, bonus: 6, journey: 5, events: 12 }), 64);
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
  assert.equal(sheetTotal('terraforming-mars', { rating: 34, first: 1, second: 1, milestones: 2, greenery: 6, cities: 5, cards: -1 }), 61);
});

test('Ticket to Ride: routes by length, tickets both ways, longest path', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((len) => sheetTotal('ticket-to-ride', { [`r${len}`]: 1 })), [1, 2, 4, 7, 10, 15]);
  assert.equal(sheetTotal('ticket-to-ride', { r2: 3, r4: 1, r6: 2, made: 31, missed: 12, longest: 1 }), 72);
});

test('Wingspan: everything adds, unused food breaks a tie', () => {
  assert.equal(sheetTotal('wingspan', { birds: 41, bonus: 7, goals: 11, eggs: 14, cached: 5, tucked: 9, food: 3 }), 87);
});

test('Agricola: looked-up farm categories, rooms, family and begging', () => {
  // 4 fields 3, 1 pasture 1, 4 grain 2, 0 veg -1, 8 sheep 4, 3 boar 2, 0 cattle -1, 2 unused -2,
  // 2 stables, 3 stone rooms 6, 4 family 12, 1 begging -3, cards 7
  assert.equal(sheetTotal('agricola', { fields: 4, pastures: 1, grain: 4, sheep: 8, boar: 3, unused: 2, stables: 2, stone: 3, family: 4, begging: 1, cards: 7 }), 32);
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
});

test('Concordia: each god card scores again, Vesta counts money in tens', () => {
  assert.equal(sheetTotal('concordia', { vesta: 1, wealth: 47, jupiter: 2, houses: 6, saturn: 3, provinces: 7, mercury: 1, goods: 5, mars: 2, colonists: 4, minerva: 12, bonus: 1 }), 4 + 12 + 21 + 10 + 16 + 12 + 7);
});

test('Dominion: card values and Gardens by deck size; fewer turns breaks a tie', () => {
  assert.equal(sheetTotal('dominion', { estates: 3, duchies: 2, provinces: 4, curses: 2, gardens: 2, deck: 37 }), 37);
  assert.deepEqual(sheetTies('dominion', { turns: 17 }), [-17]);
});

test('Dune: Imperium and Root: points on the track, with Dune ties in order', () => {
  assert.equal(sheetTotal('dune-imperium', { vp: 11, spice: 4 }), 11);
  assert.deepEqual(sheetTies('dune-imperium', { spice: 4, solari: 3, water: 1, troops: 5 }), [4, 3, 1, 5]);
  assert.equal(sheetTotal('root', { vp: 30 }), 30);
});

test('Gloomhaven: the number shown is health; experience and money ride along', () => {
  assert.equal(sheetTotal('gloomhaven', { health: 7, xp: 12, coins: 3 }), 7);
});

test('Great Western Trail: dollars in fives, late workers four more each', () => {
  assert.equal(sheetTotal('great-western-trail', { dollars: 23, buildings: 14, objectives: -3, workers: 5, lateWorkers: 1, space: 1, market: 1 }), 29);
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
