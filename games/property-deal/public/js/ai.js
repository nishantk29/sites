// Property Deal computer opponent: Easy / Medium / Hard. Pure (no DOM, no Math.random); every choice is seeded from the game.
// Easy   = the engine's simple computer with about one move in three replaced by a random legal move.
// Medium = a short determinized search (information-set Monte Carlo tree search, Cowling, Powley and Whitehouse 2012).
// Hard   = a longer search. Both play the next few turns with the hand-written heuristic below, then stop and read a
//          position score (sets, progress, bank, hand) instead of playing to the end of the game, which would be too slow.
// Hidden information: the searching seat sees its own hand, the tables, banks and discard, and the other hands' sizes.
// Every iteration re-deals the other hands and the stock from the cards it cannot see.
import { search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { createRng } from './card-table/cards.js';
import { COLOURS, ALL_COLOURS, HAND_LIMIT, roofsToWin, PLAYS_PER_TURN } from './cards-data.js';
import { apply, legalMoves, botMove, actorOf, rentFor, fullColours, assetValue, roofsOf, surveyCount, loosePlots } from './engine.js';

export const EASY_NOISE = 0.35;
const HORIZON = 36; // moves a rollout plays before the position is scored

// Hard's 280 ms cap binds first on a phone; the iteration count is the ceiling on a fast machine.
export const budget = (level) => {
  const base = levelConfig(level);
  if (level === 'hard') return { ...base, iterations: 260, maxMillis: 280, noise: 0 };
  if (level === 'medium') return { ...base, iterations: 50, maxMillis: 90, noise: 0 };
  return { ...base, noise: EASY_NOISE };
};

// ---------- position knowledge ----------

const countPlots = (p) => {
  const cnt = {};
  for (const x of p.pieces) if (x.card.kind !== 'building') cnt[x.colour] = (cnt[x.colour] || 0) + 1;
  return cnt;
};
const wealth = (p) => p.bank.reduce((t, c) => t + c.value, 0); // only coins can be taken

// How good a position is for one player, in rough "card points".
function positionScore(s, p) {
  const cnt = countPlots(p);
  let v = 0;
  for (const c of Object.keys(cnt)) {
    const size = COLOURS[c].size;
    if (cnt[c] >= size) { v += 2; continue; }
    const prog = cnt[c] / size;
    v += prog * prog * 6 + (cnt[c] === size - 1 ? 2 : 0);
  }
  let hand = 0;
  for (const c of p.hand) hand += c.action === 'veto' ? 1.6 : 0.6;
  const roofs = roofsOf(p);
  return roofs * 5 + (roofs >= roofsToWin(s.players.length) - 3 ? 8 : 0) + v + p.bank.reduce((t, c) => t + c.value, 0) * 0.35 + hand;
}

// Reward in [0, 1] for `seat`: 1 / 0 when the game is over, otherwise a squashed lead over the other players.
function reward(s, seat) {
  if (s.over) return s.winner === seat ? 1 : 0;
  const mine = positionScore(s, s.players[seat]);
  let max = -Infinity, sum = 0, n = 0;
  for (let o = 0; o < s.players.length; o += 1) {
    if (o === seat) continue;
    const e = positionScore(s, s.players[o]);
    if (e > max) max = e;
    sum += e; n += 1;
  }
  const diff = mine - (0.6 * max + 0.4 * sum / n);
  return 1 / (1 + Math.exp(-diff / 12));
}

// ---------- card values (for payment and discards) ----------

function keepValue(card, p, cnt) {
  if (card.kind === 'money') return card.value * 0.5;
  if (card.kind === 'plot' || card.kind === 'wild') {
    let best = 2;
    for (const c of card.colours) {
      const size = COLOURS[c].size, n = cnt[c] || 0;
      best = Math.max(best, 3 + (n / size) * 8 + (n === size - 1 ? 3 : 0));
    }
    return best;
  }
  if (card.kind === 'toll') return 3 + Math.max(0, ...card.colours.map((c) => rentFor(p, c))) * 0.6;
  if (card.kind === 'building') return fullColours(p).length ? 6 : 3;
  switch (card.action) {
    case 'veto': return 10;
    case 'takeover': return 8;
    case 'pocket': return 6;
    case 'party': case 'gift': case 'pickpocket': return 4;
    default: return 2;
  }
}

function discardMove(s) {
  const p = s.players[s.turn];
  const cnt = countPlots(p);
  const excess = p.hand.length - HAND_LIMIT;
  const ids = p.hand.map((c) => [keepValue(c, p, cnt), c.id]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).slice(0, excess).map((x) => x[1]);
  return { type: 'discard', ids };
}

// The cheapest way to pay `amount` from the bank: smallest coins first, then drop any that turn out not to be needed.
function smartPay(p, amount) {
  const coins = p.bank.map((c) => ({ id: c.id, value: c.value })).sort((a, b) => a.value - b.value || (a.id < b.id ? -1 : 1));
  const total = coins.reduce((t, a) => t + a.value, 0);
  if (total < amount) {
    // short: every coin, and the plot that helps a quarter least
    const cnt = countPlots(p);
    const worst = loosePlots(p).map((x) => ({ id: x.card.id, keep: cnt[x.colour] / COLOURS[x.colour].size })).sort((a, b) => a.keep - b.keep || (a.id < b.id ? -1 : 1))[0];
    return [...coins.map((c) => c.id), ...(worst ? [worst.id] : [])];
  }
  const need = amount;
  const pick = [];
  let sum = 0;
  for (const a of coins) { if (sum >= need) break; pick.push(a); sum += a.value; }
  for (const a of [...pick].sort((x, y) => y.value - x.value)) {
    if (sum - a.value >= need) { pick.splice(pick.indexOf(a), 1); sum -= a.value; }
  }
  return pick.map((a) => a.id);
}

// ---------- moves ----------

// The legal moves the search and the heuristic use: the engine's, with a better payment, one discard, and fewer duplicates.
export function moves(s) {
  if (s.phase === 'discard') return [discardMove(s)];
  const base = legalMoves(s);
  if (s.phase === 'respond') {
    const pd = s.pending;
    const t = s.players[pd.targets[pd.idx]];
    const out = base.filter((m) => m.type === 'veto' || m.type === 'accept');
    if (base.some((m) => m.type === 'pay')) out.push({ type: 'pay', ids: smartPay(t, pd.amount) });
    return out;
  }
  const seen = new Set();
  const out = [];
  let swaps = 0;
  const p = s.players[s.turn];
  for (const m of base) {
    if (m.type === 'bank') {
      const v = p.hand.find((c) => c.id === m.id).value;
      if (seen.has(`b${v}`)) continue;
      seen.add(`b${v}`);
    }
    if (m.type === 'act' && m.arg && m.arg.mine) { if (swaps >= 2) continue; swaps += 1; }
    out.push(m);
  }
  return out;
}

const cardIn = (p, id) => p.hand.find((c) => c.id === id);

function scoreMove(s, p, m, ctx) {
  const { cnt, opps } = ctx;
  switch (m.type) {
    case 'end': return ctx.handLen > HAND_LIMIT - 1 ? -1 : 0.6;
    case 'bank': {
      const v = cardIn(p, m.id).value;
      return 1.2 + v * 0.15 + (ctx.handLen > 5 ? 2 : 0) + (p.bank.length < 2 ? 0.8 : 0);
    }
    case 'play': {
      const card = cardIn(p, m.id);
      if (card.kind === 'building') return 6;
      const c = cnt[m.colour] || 0, size = COLOURS[m.colour].size;
      if (c + 1 >= size) return card.kind === 'wild' ? 18.5 : 20;
      let v = 3 + (c > 0 ? 2 + 2 * c : size <= 2 ? 1.5 : 0) + (c + 1 === size - 1 ? 3 : 0);
      if (card.kind === 'wild') v -= c === 0 ? 2.2 : 1.2;
      if (c === 0 && ctx.started >= 3) v -= 2;
      return v;
    }
    case 'act': {
      const card = cardIn(p, m.id);
      if (card.kind === 'toll') {
        const amount = rentFor(p, m.arg.colour) * (s.double ? 2 : 1);
        const coins = s.players[m.arg.seat].bank.reduce((t, c) => t + c.value, 0);
        const collect = Math.min(amount, coins) + (coins < amount ? (loosePlots(s.players[m.arg.seat]).length ? 3 : 1) : 0);
        return amount >= 2 ? 4 + collect * 1.2 : 0.8 + collect * 0.4;
      }
      switch (card.action) {
        case 'pocket': return 6 + surveyCount(p) + (ctx.handLen < 5 ? 3 : 0);
        case 'twice': return ctx.tollAmount >= 3 && !s.double ? 7 : -3;
        case 'party': return 3 + opps.reduce((t, o) => t + Math.min(2, o.wealth), 0) * 1.4;
        case 'gift': return 3.5 + Math.min(3, s.players[m.arg.seat] ? wealth(s.players[m.arg.seat]) : 0) * 1.2;
        case 'takeover': {
          const victim = s.players[m.arg.seat];
          return 8 + COLOURS[m.arg.colour].size * 2 + (roofsOf(victim) >= roofsToWin(s.players.length) - 3 ? 8 : 0);
        }
        case 'pickpocket': {
          const c = cnt[m.arg.colour] || 0, size = COLOURS[m.arg.colour].size;
          const their = countPlots(s.players[m.arg.seat])[m.arg.colour] || 0;
          return 5 + (c + 1 >= size ? 16 : c > 0 ? 3 * c : 0) + (their >= COLOURS[m.arg.colour].size - 1 ? 3 : 0);
        }
        default: return 1;
      }
    }
    default: return 0;
  }
}

function respondChoice(s, list, rng) {
  const veto = list.find((m) => m.type === 'veto');
  const pd = s.pending;
  const t = s.players[pd.targets[pd.idx]];
  if (veto) {
    const owed = wealth(t) < pd.amount && loosePlots(t).length ? pd.amount : Math.min(pd.amount, wealth(t));
    const spare = t.hand.filter((c) => c.action === 'veto').length;
    let use = false;
    if (pd.kind === 'takeover') use = true;
    else if (pd.kind === 'pickpocket') use = true;
    else use = owed >= 2 || spare >= 2;
    if (use && !(rng && rng() < 0.04)) return veto;
  }
  return list.find((m) => m.type === 'pay' || m.type === 'accept');
}

// One move for whoever must act, from the hand-written rules. `rng` (optional) adds a little variety inside rollouts.
export function heuristicMove(s, list, rng) {
  if (s.phase === 'respond') return respondChoice(s, list, rng);
  if (s.phase === 'discard' || list.length === 1) return list[0];
  const p = s.players[s.turn];
  const cnt = countPlots(p);
  const opps = [];
  for (let o = 0; o < s.players.length; o += 1) if (o !== s.turn) opps.push({ wealth: wealth(s.players[o]) });
  let tollAmount = 0;
  for (const c of p.hand) if (c.kind === 'toll') for (const col of c.colours) tollAmount = Math.max(tollAmount, rentFor(p, col));
  const ctx = { cnt, opps, handLen: p.hand.length, started: Object.keys(cnt).filter((c) => cnt[c] < COLOURS[c].size).length, tollAmount };
  let best = list[0], bs = -Infinity;
  for (const m of list) {
    const sc = scoreMove(s, p, m, ctx) + (rng ? rng() * 1.5 : 0);
    if (sc > bs) { bs = sc; best = m; }
  }
  return best;
}

// ---------- search adapter ----------

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// Re-deals every card the searching seat cannot see (other hands and the stock), keeping hand sizes.
function determinize(s, seat, rng) {
  const pool = [];
  for (let o = 0; o < s.players.length; o += 1) if (o !== seat) pool.push(...s.players[o].hand);
  pool.push(...s.stock);
  pool.sort(byId); // the order of the real hidden cards must not leak
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let at = 0;
  const players = s.players.map((p, o) => {
    if (o === seat) return p;
    const hand = pool.slice(at, at + p.hand.length);
    at += p.hand.length;
    return { ...p, hand };
  });
  return { ...s, players, stock: pool.slice(at) };
}

export const propertyAdapter = {
  legalMoves: (s) => moves(s),
  apply: (s, m) => apply(s, m),
  isTerminal: (s) => s.over,
  currentSeat: (s) => actorOf(s),
  reward,
  determinize,
};

// ---------- choosing a move ----------

const randomOf = (list, rng) => list[Math.floor(rng() * list.length)];
const rngFor = (game, tag) => createRng(`${game.seed}:${game.turns}:${game.plays}:${game.phase}:${tag}`);
const rollout = (s, list, rng) => heuristicMove(s, list, rng);
const searchOpts = (cfg, maxMillis, seed) => ({ iterations: cfg.iterations, maxMillis, seed, rolloutPolicy: rollout, maxRolloutSteps: HORIZON });

// The engine move for whoever must act. Synchronous: Node, tests and short searches.
export function computerMove(game, level = 'hard', { maxMillis } = {}) {
  const cfg = budget(level);
  if (!cfg.useSearch) {
    const rng = rngFor(game, level);
    const all = legalMoves(game);
    return rng() < cfg.noise ? randomOf(all, rng) : botMove(game);
  }
  const list = moves(game);
  if (list.length <= 1) return list[0];
  const rng = rngFor(game, level);
  return search(propertyAdapter, game, searchOpts(cfg, maxMillis ?? cfg.maxMillis, Math.floor(rng() * 2 ** 31))).move;
}

// The same choice for the browser. The search runs in slices with a yield between them so taps stay responsive;
// separate slices are combined by summing their root visit counts.
export async function computerMoveAsync(game, level = 'hard', { yieldTo = (fn) => setTimeout(fn, 0), sliceMillis = 40 } = {}) {
  const cfg = budget(level);
  const list = cfg.useSearch ? moves(game) : [];
  if (!cfg.useSearch || list.length <= 1) return computerMove(game, level);
  const rng = rngFor(game, level);
  const t0 = performance.now();
  const totals = new Map();
  let done = 0, slice = Math.min(12, cfg.iterations);
  while (done < cfg.iterations && performance.now() - t0 < cfg.maxMillis) {
    const left = cfg.maxMillis - (performance.now() - t0);
    const r = search(propertyAdapter, game, { ...searchOpts(cfg, Math.min(sliceMillis, left), Math.floor(rng() * 2 ** 31)), iterations: slice });
    for (const c of r.children) {
      const key = JSON.stringify(c.move);
      const t = totals.get(key) || { move: c.move, visits: 0, sum: 0 };
      t.visits += c.visits; t.sum += c.visits * c.value;
      totals.set(key, t);
    }
    done += r.iterations;
    if (!r.iterations) break;
    const perIt = Math.max(0.01, (performance.now() - t0) / done);
    slice = Math.max(6, Math.min(cfg.iterations - done, Math.floor(sliceMillis / perIt)));
    await new Promise((res) => yieldTo(res));
  }
  let best = null;
  for (const t of totals.values()) if (!best || t.visits > best.visits || (t.visits === best.visits && t.sum > best.sum)) best = t;
  return best ? best.move : list[0];
}

// ---------- measuring (tests and tools) ----------

// A whole-game adapter for card-table/ai/arena.js: the winner (three full sets, or the turn cap) scores 1.
export function gameArena(engine, { players = 2 } = {}) {
  return {
    initial: (seed, seats = players) => engine.newGame({ names: Array.from({ length: seats }, (_, i) => `p${i}`), seed: `arena${seed}` }),
    legalMoves: (g) => engine.legalMoves(g),
    apply: engine.apply,
    isTerminal: (g) => g.over,
    currentSeat: (g) => engine.actorOf(g),
    reward: (g, seat) => (g.winner === seat ? 1 : 0),
    determinize: (g) => g,
  };
}
export { ALL_COLOURS, PLAYS_PER_TURN };
