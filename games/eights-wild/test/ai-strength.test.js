// Strength bars from docs/ai-core.md: seeded games, each deal played from every seat (4 players: one strategy seat against
// three of the other). Slow, so they run only with AI_ARENA=1 (npm run test:arena). Iteration-limited (no clock), so load
// cannot change the result. AI_ARENA_ONLY=<name substring> runs one pairing; AI_ARENA_SEEDS sets the game count.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { playSeeded } from '../../../packages/card-table/ai/arena.js';

const mk = (level) => (g) => ai.computerMove(g, level, { maxMillis: Infinity });
const arena = ai.gameArena(engine, { players: 4 });
const N = Number(process.env.AI_ARENA_SEEDS || 200);
const seeds = Array.from({ length: N }, (_, i) => i + 1);
const rand = (g, seat, rng) => { const m = arena.legalMoves(g); return m[Math.floor(rng() * m.length)]; };
const wrap = (f) => (g, seat, rng) => (g.phase === 'round-over' ? { type: 'nextRound' } : f(g, seat, rng));
const only = process.env.AI_ARENA_ONLY || '';
const bar = (name, a, b, min) => test(`${name}: wins at least ${min * 100}% of ${N} seeded games`, { timeout: 7_200_000, skip: !process.env.AI_ARENA || !name.includes(only) }, () => {
  const r = playSeeded(arena, [wrap(a), wrap(b), wrap(b), wrap(b)], seeds, { duplicate: true });
  const p = r.winRate[0], half = 1.96 * Math.sqrt(p * (1 - p) / N);
  console.log(`  ${name}: ${(p * 100).toFixed(1)}% (n=${N}, 95% interval ${((p - half) * 100).toFixed(1)}-${((p + half) * 100).toFixed(1)})`);
  assert.ok(p >= min, `${name} ${p}`);
});
bar('hard vs easy', mk('hard'), mk('easy'), 0.88);
bar('hard vs medium', mk('hard'), mk('medium'), 0.62);
bar('medium vs easy', mk('medium'), mk('easy'), 0.65);
bar('hard vs random', mk('hard'), rand, 0.95);
