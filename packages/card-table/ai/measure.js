// Fair multi-seat strength measure for the arena. One strategy `a` takes each seat in turn (every seed, every seat) against
// the others playing `b`. A game's score comes from adapter.score(state, seat) (higher is better; default: the reward).
// Reports the win rate of `a` (ties split), wins/ties/losses, a 95% interval over seeds (a seed is the unit: its seats are
// averaged, since they share a deal), the chance baseline 1/seats, and mean score and mean finishing rank (1 = best).
import { createRng } from '../cards.js';

export function measure(adapter, a, b, seeds, { seats = 2, trace } = {}) {
  const perSeed = [];
  let W = 0, T = 0, L = 0, rankSum = 0, scoreSum = 0, games = 0;
  for (const seed of seeds) {
    let wr = 0;
    for (let shift = 0; shift < seats; shift += 1) {
      const rng = createRng(`measure-${seed}-${shift}`);
      let s = adapter.initial(seed, seats);
      while (!adapter.isTerminal(s)) {
        const seat = adapter.currentSeat(s);
        s = adapter.apply(s, (seat === shift ? a : b)(s, seat, rng));
      }
      const sc = Array.from({ length: seats }, (_, k) => (adapter.score ? adapter.score(s, k) : adapter.reward(s, k)));
      const mine = sc[shift];
      const better = sc.filter((v, k) => k !== shift && v > mine).length;
      const equal = sc.filter((v, k) => k !== shift && v === mine).length;
      const top = better === 0;
      const share = top ? 1 / (1 + equal) : 0;
      if (top && equal === 0) W += 1; else if (top) T += 1; else L += 1;
      wr += share; rankSum += 1 + better + equal / 2; scoreSum += mine; games += 1;
    }
    perSeed.push(wr / seats);
    trace?.(seed, wr);
  }
  const n = seeds.length;
  const rate = perSeed.reduce((t, v) => t + v, 0) / n;
  const sd = Math.sqrt(perSeed.reduce((t, v) => t + (v - rate) ** 2, 0) / Math.max(1, n - 1));
  const half = 1.96 * sd / Math.sqrt(n);
  return { n, games, winRate: rate, low: rate - half, high: rate + half, wtl: [W, T, L], baseline: 1 / seats, meanRank: rankSum / games, meanScore: scoreSum / games };
}
