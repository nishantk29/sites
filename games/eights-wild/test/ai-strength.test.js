// Strength bars (docs/ai-core.md). Two-player seeded games; every seed is played from both seats, and the 95% interval is
// taken over seeds. Each bar is significance-based: the LOWER 95% bound of the win rate must clear the stated floor.
// Slow, so they run only with AI_ARENA=1 (npm run test:arena). Iteration-limited (no clock), so load cannot change the result.
// AI_ARENA_SEEDS sets the seed count (default 200), AI_ARENA_ONLY=<name substring> runs one pairing.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { measure } from '../../../packages/card-table/ai/measure.js';

const mk = (level) => (g) => ai.computerMove(g, level, { maxMillis: Infinity });
const arena = ai.gameArena(engine, { players: 2 });
const N = Number(process.env.AI_ARENA_SEEDS || 200);
const seeds = Array.from({ length: N }, (_, i) => i + 1);
const rand = (g, seat, rng) => { const m = engine.legalMoves(g); return m[Math.floor(rng() * m.length)]; };
const wrap = (f) => (g, seat, rng) => (g.phase === 'round-over' ? { type: 'nextRound' } : f(g, seat, rng));
const only = process.env.AI_ARENA_ONLY || '';
const bar = (name, a, b, floor) => test(`${name}: lower 95% bound above ${floor * 100}% over ${N} seeds`, { timeout: 7_200_000, skip: !process.env.AI_ARENA || !name.includes(only) }, () => {
  const r = measure(arena, wrap(a), wrap(b), seeds, { seats: 2 });
  console.log(`  ${name}: ${(r.winRate * 100).toFixed(1)}% (n=${N} seeds, ${r.games} games, W/T/L ${r.wtl.join('/')}, 95% interval ${(r.low * 100).toFixed(1)}-${(r.high * 100).toFixed(1)}, mean rank ${r.meanRank.toFixed(2)})`);
  assert.ok(r.low > floor, `${name} lower bound ${r.low}`);
});
bar('hard vs random', mk('hard'), rand, 0.85);
bar('hard vs easy', mk('hard'), mk('easy'), 0.55);
bar('hard vs medium', mk('hard'), mk('medium'), 0.5);
bar('medium vs easy', mk('medium'), mk('easy'), 0.5);
