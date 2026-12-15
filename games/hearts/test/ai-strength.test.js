// Strength bars from docs/ai-core.md: 200 seeded games, each deal played from every seat. Slow, so they run only with AI_ARENA=1 (npm run test:arena). Iteration-limited (no clock), so load cannot change the result.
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
const vs = (a, b) => playSeeded(arena, [a, b, b, b], seeds, { duplicate: true }).winRate[0];
const bar = (name, a, b, min) => test(`${name}: wins at least ${min * 100}% of 200 seeded games`, { timeout: 3_600_000, skip: !process.env.AI_ARENA }, () => {
  const rate = vs(a, b);
  console.log(`  ${name}: ${(rate * 100).toFixed(1)}%`);
  assert.ok(rate >= min, `${name} ${rate}`);
});
bar('hard vs easy', mk('hard'), mk('easy'), 0.88);
bar('hard vs medium', mk('hard'), mk('medium'), 0.62);
bar('medium vs easy', mk('medium'), mk('easy'), 0.65);
bar('hard vs random', mk('hard'), rand, 0.95);
