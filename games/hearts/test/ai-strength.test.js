// Strength bars (docs/ai-core.md): seeded games, each deal played from every seat. Slow, so they run only with AI_ARENA=1 (npm run test:arena). Iteration-limited (no clock), so load cannot change the result.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { playSeeded } from '../../../packages/card-table/ai/arena.js';
import { loadLevel, saveLevel, levelConfig } from '../../../packages/card-table/ai/levels.js';
import { search } from '../../../packages/card-table/ai/ismcts.js';

const mk = (level) => (g) => ai.computerMove(g, level, { maxMillis: Infinity });
const arena = ai.handArena(engine, { hands: 4 });
const seeds = Array.from({ length: Number(process.env.AI_ARENA_SEEDS || 200) }, (_, i) => i + 1);
const rand = (g, seat, rng) => { const m = arena.legalMoves(g, seat); return m[Math.floor(rng() * m.length)]; };
// Each seed (a deal played from every seat) is one observation; its win rate is 0, 1/4.. or 1 and the interval is taken over seeds.
const vs = (a, b) => {
  const per = seeds.map((s) => playSeeded(arena, [a, b, b, b], [s], { duplicate: true }).winRate[0]);
  const rate = per.reduce((t, v) => t + v, 0) / per.length;
  const sd = Math.sqrt(per.reduce((t, v) => t + (v - rate) ** 2, 0) / Math.max(1, per.length - 1));
  return { rate, low: rate - 1.96 * sd / Math.sqrt(per.length), high: rate + 1.96 * sd / Math.sqrt(per.length) };
};
// Significance-based bars: the LOWER 95% bound of the win rate must clear the floor (one seat against three, chance is 25%).
const bar = (name, a, b, floor) => test(`${name}: lower 95% bound above ${floor * 100}% over ${seeds.length} seeded games`, { timeout: 7_200_000, skip: !process.env.AI_ARENA }, () => {
  const r = vs(a, b);
  console.log(`  ${name}: ${(r.rate * 100).toFixed(1)}% (95% interval ${(r.low * 100).toFixed(1)}-${(r.high * 100).toFixed(1)}, n=${seeds.length})`);
  assert.ok(r.low > floor, `${name} lower bound ${r.low}`);
});
bar('hard vs random', mk('hard'), rand, 0.9);
bar('hard vs easy', mk('hard'), mk('easy'), 0.6);
bar('hard vs medium', mk('hard'), mk('medium'), 0.28);
bar('medium vs easy', mk('medium'), mk('easy'), 0.25);
