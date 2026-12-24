// Strength bars (docs/ai-core.md). Seeded games; each seed is played with the tested strategy in every seat, against the
// other in the rest. A win counts 1 (a shared win its share). The LOWER 95% bound must clear the floor.
// Slow, so they run only with AI_ARENA=1 (npm run test:arena). AI_ARENA_SEEDS sets the count.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { measure } from '../../../packages/card-table/ai/measure.js';

const mk = (level) => (g) => ai.computerMove(g, level);
const N = Number(process.env.AI_ARENA_SEEDS || 200);
const seeds = Array.from({ length: N }, (_, i) => i + 1);
const rand = (g, seat, rng) => { const m = engine.legalMoves(g); return m[Math.floor(rng() * m.length)]; };
const only = process.env.AI_ARENA_ONLY || '';
const bar = (name, seats, a, b, floor) => test(`${name}: lower 95% bound above ${floor * 100}% over ${N} seeds`, { timeout: 7_200_000, skip: !process.env.AI_ARENA || !name.includes(only) }, () => {
  const r = measure(ai.gameArena(engine, { players: seats }), a, b, seeds, { seats });
  console.log(`  ${name}: ${(r.winRate * 100).toFixed(1)}% (n=${N} seeds, ${r.games} games, W/T/L ${r.wtl.join('/')}, 95% interval ${(r.low * 100).toFixed(1)}-${(r.high * 100).toFixed(1)})`);
  assert.ok(r.low > floor, `${name} lower bound ${r.low}`);
});
bar('hard vs random, three seats', 3, mk('hard'), rand, 0.9);
bar('hard vs easy, two seats', 2, mk('hard'), mk('easy'), 0.75);
bar('hard vs medium, two seats', 2, mk('hard'), mk('medium'), 0.65);
bar('hard vs medium, three seats', 3, mk('hard'), mk('medium'), 0.38);
bar('medium vs easy, three seats', 3, mk('medium'), mk('easy'), 0.5);
