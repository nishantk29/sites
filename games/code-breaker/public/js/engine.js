// Running Order rules: a pure ES module with no DOM. A train of freight cars has to leave in one secret order.
// You line the cars up and send the train down; the signal box answers with three counts: how many cars are in their
// place, how many belong nearer the engine and how many belong nearer the tail. Every car is different.

export const CARS = [
  { id: 0, name: 'Coal', letter: 'C' },
  { id: 1, name: 'Milk', letter: 'M' },
  { id: 2, name: 'Post', letter: 'P' },
  { id: 3, name: 'Logs', letter: 'L' },
  { id: 4, name: 'Hay', letter: 'H' },
  { id: 5, name: 'Sheep', letter: 'S' },
  { id: 6, name: 'Ice', letter: 'I' },
];

export const LEVELS = {
  easy: { id: 'easy', name: 'Branch line', cars: 5, sends: 7 },
  medium: { id: 'medium', name: 'Main line', cars: 6, sends: 8 },
  hard: { id: 'hard', name: 'Goods yard', cars: 7, sends: 9 },
};
export const LEVEL_ORDER = ['easy', 'medium', 'hard'];
export const DEFAULT_LEVEL = 'medium';
export const MAX_HINTS = 2;

export const config = (level) => {
  const c = LEVELS[level];
  if (!c) throw new RangeError(`Unknown level: ${level}`);
  return c;
};

export function makeRng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function shuffle(n, rng = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Place 0 is just behind the engine, so "forward" means the car belongs at a lower place.
export function score(secret, order) {
  let home = 0, forward = 0, back = 0;
  order.forEach((car, i) => {
    const at = secret.indexOf(car);
    if (at === i) home++;
    else if (at < i) forward++;
    else back++;
  });
  return { home, forward, back };
}

export const isOrder = (order, n) => Array.isArray(order) && order.length === n && new Set(order).size === n && order.every((x) => Number.isInteger(x) && x >= 0 && x < n);

export function newGame({ level = DEFAULT_LEVEL, rng = Math.random, last = null } = {}) {
  const { cars } = config(level);
  let secret = shuffle(cars, rng);
  while (last && same(secret, last)) secret = shuffle(cars, rng);
  let order = shuffle(cars, rng);
  while (same(order, secret)) order = shuffle(cars, rng);
  return { level, secret, order, sends: [], pins: [], status: 'playing' };
}

export const sendsLeft = (game) => config(game.level).sends - game.sends.length;
export const hintsLeft = (game) => Math.max(0, MAX_HINTS - game.pins.length);
export const alreadySent = (game) => game.sends.some((s) => same(s.order, game.order));

// Swapping two cars is the only move. A car the signalman has pinned stays where it is.
export function swap(game, i, j) {
  if (game.status !== 'playing' || i === j || game.pins.includes(i) || game.pins.includes(j)) return game;
  const order = game.order.slice();
  [order[i], order[j]] = [order[j], order[i]];
  return { ...game, order };
}

export function send(game) {
  if (game.status !== 'playing') throw new Error('This train has gone.');
  if (alreadySent(game)) throw new RangeError('You have already sent the cars in that order.');
  const result = score(game.secret, game.order);
  const sends = [...game.sends, { order: game.order.slice(), ...result }];
  const c = config(game.level);
  const status = result.home === c.cars ? 'won' : sends.length >= c.sends ? 'lost' : 'playing';
  return { ...game, sends, status };
}

// The signalman's tip: couple one car you do not know yet into its right place and hold it there.
export function hint(game, rng = Math.random) {
  if (game.status !== 'playing' || hintsLeft(game) === 0) return game;
  const open = game.order.map((_, i) => i).filter((i) => !game.pins.includes(i));
  if (open.length < 2) return game;
  const wrong = open.filter((i) => game.order[i] !== game.secret[i]);
  const pool = wrong.length ? wrong : open;
  const i = pool[Math.floor(rng() * pool.length) % pool.length];
  const order = game.order.slice();
  const from = order.indexOf(game.secret[i]);
  [order[i], order[from]] = [order[from], order[i]];
  return { ...game, order, pins: [...game.pins, i] };
}

// ---- what the answers leave open ----
const made = {}; // by number of cars: the same list serves every train of that length
export function orders(n) {
  if (n === 1) return [[0]];
  return made[n] ??= orders(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]));
}
const fits = (order, sends) => sends.every((s) => { const r = score(order, s.order); return r.home === s.home && r.forward === s.forward && r.back === s.back; });

// For each send, how many orders could still be the answer once it (and every send before it) is counted. The screen asks
// after every tap and there are up to 5,040 orders, so what each send leaves is kept, and only a new send is worked out.
const kept = new WeakMap(); // send -> { after: the send before it, left: orders }
export function stillOpen(game) {
  let before = null;
  return game.sends.map((s) => {
    let k = kept.get(s);
    if (!k || k.after !== before) {
      const from = before ? kept.get(before).left : orders(config(game.level).cars);
      k = { after: before, left: from.filter((o) => fits(o, [s])) };
      kept.set(s, k);
    }
    before = s;
    return k.left.length;
  });
}

export const summary = (s) => `${s.home} in place, ${s.forward} to move forward, ${s.back} to move back`;
