// Seeded playthroughs: play many full games of a game's engine with bots and check that nothing breaks.
//
// A game supplies an adapter (see README.md). For every seed the harness plays one game to the end, checks the generic
// invariants after every move (no exception, the state stays plain JSON, the game's own checks hold), stops at a step cap
// so a loop can't hang the suite, and then proves a save taken mid-game resumes to the very same finish. Seeds are fixed
// strings (`<game>-1` .. `<game>-N`), so a deep run of 500 covers the 50 a normal `npm test` plays, and any failure
// names the seed and the command that replays it exactly.

// mulberry32 over a string hash: small, fast and the same on every machine.
export function rngFor(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const ch of String(seed)) {
    h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pickOne = (list, rng) => list[Math.floor(rng() * list.length)];

export class PlaythroughError extends Error {
  constructor(game, seed, step, message, cause) {
    super(`[${game}] seed ${seed}, step ${step}: ${message}\n  replay: PLAYTHROUGH_SEED=${seed} npm test --prefix games/${game}` +
      `   (or: npm run playthrough -- --game=${game} --seed=${seed})`);
    this.name = 'PlaythroughError';
    this.game = game;
    this.seed = seed;
    this.step = step;
    if (cause) this.cause = cause;
  }
}

// Key-sorted JSON, so two states compare equal whatever order their keys were written in. undefined keys drop out,
// exactly as they would in a real save.
export function canonical(value) {
  return JSON.stringify(value, (key, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]))
    : v));
}

// Finds anything a JSON save would silently lose or change: NaN and Infinity, functions, Maps, Sets, Dates, class
// instances, bigints and holes. Returns the first path that breaks, or null.
export function unserialisable(value, path = 'state', seen = new Set()) {
  if (value === null || value === undefined) return null;
  const type = typeof value;
  if (type === 'number') return Number.isFinite(value) ? null : `${path} is ${value}`;
  if (type === 'string' || type === 'boolean') return null;
  if (type === 'function' || type === 'symbol' || type === 'bigint') return `${path} is a ${type}`;
  if (seen.has(value)) return `${path} is a repeated reference (a cycle or a shared object)`;
  seen.add(value);
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) return `${path}[${i}] is a hole`;
      const bad = unserialisable(value[i], `${path}[${i}]`, seen);
      if (bad) return bad;
    }
  } else {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return `${path} is a ${value.constructor?.name || 'class instance'}, not a plain object`;
    for (const key of Object.keys(value)) {
      const bad = unserialisable(value[key], `${path}.${key}`, seen);
      if (bad) return bad;
    }
  }
  seen.delete(value);
  return null;
}

const describe = (error) => (error && error.stack ? error.stack.split('\n').slice(0, 4).join('\n    ') : String(error));

// Plays one game. Returns { steps, result, moves, final }. Throws a PlaythroughError on any broken rule.
export function playOne(adapter, seed, { resume = true } = {}) {
  const name = adapter.name;
  const cap = adapter.stepCap ?? 5000;
  const fail = (step, message, cause) => { throw new PlaythroughError(name, seed, step, message, cause); };
  const rng = rngFor(`${seed}:bots`);
  let state;
  try { state = adapter.create(seed, rngFor(`${seed}:setup`)); } catch (e) { fail(0, `create threw: ${describe(e)}`, e); }
  const start = canonical(state);
  const moves = [];
  const check = (s, step, prev, move) => {
    const bad = unserialisable(s);
    if (bad) fail(step, `state is not plain JSON: ${bad}`);
    let problem;
    try { problem = adapter.check?.(s, { prev, move, seed, step }); } catch (e) { fail(step, `check threw: ${describe(e)}`, e); }
    if (problem) fail(step, `${problem}${move ? `  (after move ${JSON.stringify(move)})` : ''}`);
  };
  check(state, 0, null, null);
  let step = 0;
  while (!adapter.isOver(state)) {
    if (step >= cap) fail(step, `no finish after ${cap} moves (step cap): a loop, or the bots can never end it`);
    let move;
    try { move = adapter.pick(state, rng); } catch (e) { fail(step, `the bot threw: ${describe(e)}`, e); }
    if (move === undefined || move === null) fail(step, 'the bot found no move, but the game is not over');
    if (adapter.legal) {
      let listed;
      try { listed = adapter.legal(state); } catch (e) { fail(step, `legalMoves threw: ${describe(e)}`, e); }
      if (listed && listed.length && !listed.some((m) => canonical(m) === canonical(move))) {
        fail(step, `the bot chose ${JSON.stringify(move)}, which is not in the engine's legal moves`);
      }
    }
    let next;
    try { next = adapter.apply(state, move); } catch (e) { fail(step, `apply threw on the bot's move ${JSON.stringify(move)}: ${describe(e)}`, e); }
    step += 1;
    moves.push(move);
    check(next, step, state, move);
    state = next;
  }
  let result;
  try { result = adapter.result(state); } catch (e) { fail(step, `result threw: ${describe(e)}`, e); }
  if (result === undefined || result === null) fail(step, 'the game ended with no winner or score');
  if (typeof result === 'string') fail(step, `bad result: ${result}`);
  const final = canonical(state);

  if (resume && moves.length > 1) {
    // Replay from the start to a seeded cut, save (JSON round trip), load, and play the rest of the same moves.
    const cut = 1 + Math.floor(rngFor(`${seed}:cut`)() * (moves.length - 1));
    let again;
    try {
      again = adapter.create(seed, rngFor(`${seed}:setup`));
      if (canonical(again) !== start) fail(0, 'the same seed set up a different game (the engine is not deterministic)');
      for (let i = 0; i < cut; i += 1) again = adapter.apply(again, moves[i]);
      again = (adapter.load ?? ((s) => s))(JSON.parse(JSON.stringify(again)));
      for (let i = cut; i < moves.length; i += 1) again = adapter.apply(again, moves[i]);
    } catch (e) {
      if (e instanceof PlaythroughError) throw e;
      fail(cut, `replaying the recorded moves after a save at move ${cut} threw: ${describe(e)}`, e);
    }
    if (canonical(again) !== final) fail(cut, `a game saved at move ${cut} and resumed did not finish the same way`);
  }
  return { steps: step, result, moves, final: state };
}

// Plays `games` seeds (or one, from PLAYTHROUGH_SEED). Returns a summary; throws the first failure.
export function runPlaythroughs(adapter, { games, seed } = {}) {
  const only = seed ?? process.env.PLAYTHROUGH_SEED;
  const count = Number(games ?? process.env.PLAYTHROUGH_GAMES ?? adapter.games ?? 50);
  const seeds = only ? [only] : Array.from({ length: count }, (_, i) => `${adapter.name}-${i + 1}`);
  const started = Date.now();
  let steps = 0;
  const results = [];
  for (const s of seeds) {
    const out = playOne(adapter, s);
    steps += out.steps;
    results.push(out.result);
  }
  return { games: seeds.length, steps, ms: Date.now() - started, results };
}

// Card games: every card exactly once across the zones. `cards` is a flat list of cards or ids.
export function deckProblem(cards, expected) {
  const ids = cards.map((c) => (c && typeof c === 'object' ? c.id : c));
  if (ids.length !== expected) return `${ids.length} cards in play, expected ${expected}`;
  const seen = new Set();
  for (const id of ids) {
    if (id === undefined || id === null) return 'a card with no id';
    if (seen.has(id)) return `card ${id} is in two places at once`;
    seen.add(id);
  }
  return null;
}

// Expects apply to refuse a move. Returns a problem string if it is accepted (or throws something other than the
// engine's refusal).
export function refuses(apply, state, move, InvalidMove) {
  try {
    apply(state, move);
  } catch (e) {
    if (!InvalidMove || e instanceof InvalidMove) return null;
    return `an illegal move ${JSON.stringify(move)} threw ${e.name} instead of a refusal: ${e.message}`;
  }
  return `the engine accepted an illegal move ${JSON.stringify(move)}`;
}

// How often a seed's bots play a random legal move instead of the engine's computer: every third seed plays fully at
// random, the rest one move in four. Seeds are `<game>-<n>`.
export function wildness(seed) {
  const n = Number(String(seed).split('-').pop());
  return Number.isFinite(n) && n % 3 === 0 ? 1 : 0.25;
}

// Hidden information: returns the first of `ids` (card ids in hands, say) that shows up in a view meant for others.
export function leaks(view, ids) {
  const text = JSON.stringify(view);
  return ids.find((id) => text.includes(JSON.stringify(id))) ?? null;
}
