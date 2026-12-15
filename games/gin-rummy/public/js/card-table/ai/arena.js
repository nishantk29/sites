// Test helpers for measuring strength. A strategy is (state, seat, rng) -> move. The extra adapter member
// initial(seed, seats) -> state starts a seeded game.
import { createRng } from '../cards.js';
import { search } from './ismcts.js';
import { levelConfig } from './levels.js';

export const randomStrategy = (adapter) => (state, seat, rng) => {
  const moves = adapter.legalMoves(state, seat);
  return moves[Math.floor(rng() * moves.length)];
};

// A strategy for a level. `heuristic` is the game's own simple computer, used by Easy (default: random).
export function levelStrategy(adapter, level, heuristic) {
  const cfg = levelConfig(level);
  const random = randomStrategy(adapter);
  return (state, seat, rng) => {
    if (cfg.noise && rng() < cfg.noise) return random(state, seat, rng);
    if (!cfg.useSearch) return (heuristic || random)(state, seat, rng);
    return search(adapter, state, { iterations: cfg.iterations, maxMillis: cfg.maxMillis, seed: Math.floor(rng() * 2 ** 31) }).move;
  };
}

// Plays seeded games. strategies[k] sits in seat (k + shift) % seats. By default one game per seed, and with rotate
// (default) the shift changes every game so a first-move edge doesn't favour anyone. With duplicate, every seed is
// played once per shift (the same deal from every seat) and the rewards are summed, so the luck of the deal cancels
// out and a skill gap shows with far fewer seeds. A "game" is then one seed (all its shifts).
// Returns per-strategy wins, draws, winRate (a draw counts half; meant for two strategies) and meanReward.
export function playSeeded(adapter, strategies, seeds, { rotate = true, duplicate = false } = {}) {
  const n = strategies.length;
  const wins = new Array(n).fill(0), total = new Array(n).fill(0);
  let draws = 0, games = 0;
  const play = (seed, shift) => {
    const rng = createRng(`arena-${seed}-${shift}`);
    let state = adapter.initial(seed, n);
    while (!adapter.isTerminal(state)) {
      const seat = adapter.currentSeat(state);
      state = adapter.apply(state, strategies[(seat - shift + n) % n](state, seat, rng));
    }
    return strategies.map((_, k) => adapter.reward(state, (k + shift) % n));
  };
  for (const seed of seeds) {
    const shifts = duplicate ? [...Array(n).keys()] : [rotate ? games % n : 0];
    const r = new Array(n).fill(0);
    for (const shift of shifts) play(seed, shift).forEach((v, k) => { r[k] += v; });
    const top = Math.max(...r), leaders = r.reduce((a, v, k) => (v === top ? [...a, k] : a), []);
    if (leaders.length === 1) wins[leaders[0]] += 1; else draws += 1;
    r.forEach((v, k) => { total[k] += v / shifts.length; });
    games += 1;
  }
  return { games, wins, draws, winRate: wins.map((w) => (w + draws / 2) / games), meanReward: total.map((t) => t / games) };
}
