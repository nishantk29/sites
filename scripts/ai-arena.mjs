// Long strength arenas for the Hearts and Spades computers (docs/ai-core.md). Iteration-limited (no clock), so machine load
// cannot change a result. Slow: run at most a few at once, each with its own output file.
//   node scripts/ai-arena.mjs run <hearts|spades> <A> <B> <fromSeed> <toSeed> > out.json   (levels: easy medium hard random)
//   node scripts/ai-arena.mjs sum out1.json out2.json ...    (adds shards of the same pairing; prints win rate and 95% interval)
// Each seed's deal is played from every seat. Hearts: A in one seat against three B (a win is the best total over the four
// four-hand games). Spades: A's partnership against B's over two-hand games. "meanA" is A's mean points (Hearts) or mean
// score margin (Spades) per game; "meanB" is the same for a B seat.
import { readFileSync } from 'node:fs';
import { createRng } from '../packages/card-table/cards.js';

const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'run') {
  const [game, A, B, from, to] = [args[0], args[1], args[2], Number(args[3]), Number(args[4])];
  const root = new URL(`../games/${game}/public/js/`, import.meta.url);
  const engine = await import(new URL('engine.js', root));
  const ai = await import(new URL('ai.js', root));
  const hearts = game === 'hearts';
  const n = hearts ? 4 : 2;
  const arena = ai.handArena(engine, { hands: hearts ? 4 : 2 });
  const mk = (l) => (l === 'random'
    ? (g, seat, rng) => { const m = arena.legalMoves(g, seat); return m[Math.floor(rng() * m.length)]; }
    : (g) => ai.computerMove(g, l, { maxMillis: Infinity }));
  const strats = hearts ? [mk(A), mk(B), mk(B), mk(B)] : [mk(A), mk(B)];
  let wins = 0, draws = 0, games = 0, sumA = 0, sumB = 0, cnt = 0;
  for (let seed = from; seed < to; seed += 1) {
    const r = new Array(n).fill(0);
    for (let shift = 0; shift < n; shift += 1) {
      const rng = createRng(`arena-${seed}-${shift}`);
      let g = arena.initial(seed, n);
      while (!arena.isTerminal(g)) {
        const seat = arena.currentSeat(g);
        g = arena.apply(g, strats[(seat - shift + n) % n](g, seat, rng));
      }
      for (let k = 0; k < n; k += 1) {
        const seat = (k + shift) % n;
        r[k] += arena.reward(g, seat);
        const pts = hearts ? g.scores[seat] : g.scores[seat % 2] - g.scores[1 - (seat % 2)];
        if (k === 0) { sumA += pts; cnt += 1; } else if (hearts || k === 1) sumB += pts;
      }
    }
    const top = Math.max(...r);
    const lead = r.map((v, k) => (v === top ? k : -1)).filter((k) => k >= 0);
    if (lead.length === 1) { if (lead[0] === 0) wins += 1; } else if (lead.includes(0)) draws += 1;
    games += 1;
  }
  console.log(JSON.stringify({ game, A, B, from, to, games, wins, draws, meanA: sumA / cnt, meanB: sumB / (hearts ? cnt * 3 : cnt) }));
} else if (cmd === 'sum') {
  const rows = args.map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const games = rows.reduce((t, r) => t + r.games, 0);
  const wins = rows.reduce((t, r) => t + r.wins + r.draws / 2, 0);
  const p = wins / games, z = 1.96;
  const centre = (p + (z * z) / (2 * games)) / (1 + (z * z) / games);
  const half = (z * Math.sqrt((p * (1 - p)) / games + (z * z) / (4 * games * games))) / (1 + (z * z) / games);
  const { game, A, B } = rows[0];
  console.log(`${game} ${A} vs ${B}: ${(p * 100).toFixed(1)}% of ${games} games (95% interval ${((centre - half) * 100).toFixed(1)} to ${((centre + half) * 100).toFixed(1)})`);
} else {
  console.log('usage: see the comment at the top of this file');
}
