// Waystone rules engine. Pure: no DOM, no Math.random, no clock. Every shuffle is seeded from the game's seed, so the same
// seed and the same moves always give the same game. A state is plain JSON (saved after every move).
// RULES.md is the source of truth; test/engine.test.js follows it.
import { createRng } from './card-table/cards.js';

export const KINDS = ['slate', 'flint', 'chalk'];
export const WEIGHTS = [1, 2, 3];
export const STONE_COUNTS = { 1: 8, 2: 6, 3: 4 }; // of each kind: 18 per kind, 54 in all
export const STONES = KINDS.length * (STONE_COUNTS[1] + STONE_COUNTS[2] + STONE_COUNTS[3]);
// The waystones: how much weight raises one, and the points for the most and second most. One of each size per kind.
export const SIZES = [
  { size: 'low', height: 6, first: 3, second: 1 },
  { size: 'broad', height: 9, first: 5, second: 2 },
  { size: 'tall', height: 12, first: 8, second: 3 },
];
export const MATCH_BONUS = 1; // a stone laid on a waystone of its own kind weighs this much more
export const CAP_POINT = 1; // to whoever lays the stone that raises a waystone
export const ROAD = 3; // waystones standing at once
export const QUARRY = 3; // stones face up
export const RAISE_TO_END = 7;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

export class InvalidMove extends Error {}
const fail = (msg) => { throw new InvalidMove(msg); };

function shuffled(s, list) {
  s.shuffles += 1;
  const out = list.slice();
  const rng = createRng(`${s.seed}:${s.shuffles}`);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const weightOf = (stone, waystone) => stone.n + (stone.kind === waystone.kind ? MATCH_BONUS : 0);
export const totalWeight = (waystone) => waystone.stones.reduce((t, x) => t + x.w, 0);

// Who stands where on a waystone: most weight first; on a tie, whoever laid there last is ahead.
export function standing(waystone) {
  const by = new Map();
  waystone.stones.forEach((x, i) => {
    const row = by.get(x.seat) || { seat: x.seat, weight: 0, last: 0 };
    row.weight += x.w;
    row.last = i;
    by.set(x.seat, row);
  });
  return [...by.values()].sort((a, b) => b.weight - a.weight || b.last - a.last);
}

// One waystone of each size and kind. The first three on the road are one of each size, so the choice is there from turn one.
function deal(s) {
  const all = [];
  for (const kind of KINDS) for (const z of SIZES) all.push({ ...z, kind, stones: [] });
  const mixed = shuffled(s, all);
  const open = [];
  for (const z of SIZES) open.push(mixed.splice(mixed.findIndex((w) => w.size === z.size), 1)[0]);
  s.road = shuffled(s, open);
  s.waiting = mixed;
}

export function newGame({ names, seed = 'waystone' }) {
  const n = names.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) fail(`Waystone needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  const s = {
    seed: String(seed), shuffles: 0, names: names.slice(), turn: 0, turns: 0, phase: 'play',
    pile: [], spent: [], quarry: [], pocket: names.map(() => null), road: [], waiting: [],
    scores: names.map(() => 0), raised: [], winners: [], last: null,
  };
  const stones = [];
  for (const kind of KINDS) for (const w of WEIGHTS) for (let i = 0; i < STONE_COUNTS[w]; i += 1) stones.push({ kind, n: w });
  s.pile = shuffled(s, stones);
  s.quarry = s.pile.splice(0, QUARRY);
  deal(s);
  return s;
}

export const currentSeat = (s) => s.turn;

// A copy deep enough to change: stones themselves are never edited, so they are shared.
function clone(s) {
  return {
    ...s, pile: s.pile.slice(), spent: s.spent.slice(), quarry: s.quarry.slice(), pocket: s.pocket.slice(),
    road: s.road.map((w) => (w ? { ...w, stones: w.stones.slice() } : null)), waiting: s.waiting.slice(),
    scores: s.scores.slice(), raised: s.raised.slice(),
  };
}

export function legalMoves(s) {
  if (s.phase !== 'play') return [];
  const out = [];
  const places = s.road.map((w, at) => (w ? at : -1)).filter((at) => at >= 0);
  s.quarry.forEach((_, i) => { for (const at of places) out.push({ type: 'lay', from: 'quarry', i, at }); });
  if (s.pocket[s.turn]) for (const at of places) out.push({ type: 'lay', from: 'pocket', at });
  else s.quarry.forEach((_, i) => out.push({ type: 'keep', i }));
  return out;
}

function refill(s, i) {
  if (!s.pile.length) { s.pile = shuffled(s, s.spent); s.spent = []; }
  if (s.pile.length) s.quarry[i] = s.pile.pop();
  else s.quarry.splice(i, 1);
}

function raise(s, at, capper) {
  const w = s.road[at];
  const [first, second] = standing(w);
  const gains = s.names.map(() => 0);
  gains[first.seat] += w.first;
  if (second) gains[second.seat] += w.second;
  gains[capper] += CAP_POINT;
  gains.forEach((g, seat) => { s.scores[seat] += g; });
  const record = { kind: w.kind, size: w.size, first: first.seat, second: second ? second.seat : null, capper, gains };
  s.raised.push(record);
  s.spent.push(...w.stones.map((x) => ({ kind: x.kind, n: x.n })));
  s.road[at] = s.waiting.length ? s.waiting.shift() : null;
  return record;
}

function finish(s) {
  s.phase = 'over';
  const taken = s.names.map((_, i) => s.raised.filter((r) => r.first === i).length);
  const best = Math.max(...s.scores);
  const tied = s.names.map((_, i) => i).filter((i) => s.scores[i] === best);
  const most = Math.max(...tied.map((i) => taken[i]));
  s.winners = tied.filter((i) => taken[i] === most);
}

export function apply(state, move) {
  if (state.phase !== 'play') fail('The game is over');
  if (!move || (move.type !== 'lay' && move.type !== 'keep')) fail('Unknown move');
  const s = clone(state);
  const seat = s.turn;
  if (move.type === 'keep') {
    if (s.pocket[seat]) fail('Your pocket already holds a stone');
    if (!s.quarry[move.i]) fail('Pick a stone from the quarry');
    s.pocket[seat] = s.quarry[move.i];
    s.last = { type: 'keep', seat, stone: s.quarry[move.i] };
    refill(s, move.i);
  } else {
    const w = s.road[move.at];
    if (!w) fail('Pick a waystone');
    let stone;
    if (move.from === 'pocket') {
      stone = s.pocket[seat];
      if (!stone) fail('Your pocket is empty');
      s.pocket[seat] = null;
    } else if (move.from === 'quarry') {
      stone = s.quarry[move.i];
      if (!stone) fail('Pick a stone from the quarry');
    } else fail('Pick a stone');
    const weight = weightOf(stone, w);
    w.stones.push({ seat, kind: stone.kind, n: stone.n, w: weight });
    s.last = { type: 'lay', seat, stone, at: move.at, weight, raised: null };
    if (move.from === 'quarry') refill(s, move.i);
    if (totalWeight(w) >= w.height) s.last.raised = raise(s, move.at, seat);
  }
  s.turns += 1;
  if (s.raised.length >= RAISE_TO_END) finish(s);
  else s.turn = (seat + 1) % s.names.length;
  return s;
}

// Every stone is somewhere: the pile, the spent heap, the quarry, a pocket or a standing waystone. Tests use this.
export function allStones(s) {
  return [...s.pile, ...s.spent, ...s.quarry, ...s.pocket.filter(Boolean), ...s.road.flatMap((w) => (w ? w.stones : []))];
}
