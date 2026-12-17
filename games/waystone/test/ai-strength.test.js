// Strength bars (docs/ai-core.md). Three-player seeded games; each seed is played with the tested strategy in every seat,
// against two of the other. A win counts 1, the chance baseline is 1/3. The LOWER 95% bound must clear the floor.
// Slow, so they run only with AI_ARENA=1 (npm run test:arena). Iteration-limited (no clock). AI_ARENA_SEEDS sets the count.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { measure } from '../../../packages/card-table/ai/measure.js';

const mk = (level) => (g) => ai.computerMove(g, level, { maxMillis: Infinity });
const arena = ai.gameArena(engine, { players: 3 });
const N = Number(process.env.AI_ARENA_SEEDS || 200);
const seeds = Array.from({ length: N }, (_, i) => i + 1);
const rand = (g, seat, rng) => { const m = engine.legalMoves(g); return m[Math.floor(rng() * m.length)]; };
const only = process.env.AI_ARENA_ONLY || '';
// Floors are for three seats (chance is 33%): beating two random players, and a clear edge over two weaker computers.
const bar = (name, a, b, floor) => test(`${name}: lower 95% bound above ${floor * 100}% over ${N} seeds`, { timeout: 7_200_000, skip: !process.env.AI_ARENA || !name.includes(only) }, () => {
  const r = measure(arena, a, b, seeds, { seats: 3 });
  console.log(`  ${name}: ${(r.winRate * 100).toFixed(1)}% (n=${N} seeds, ${r.games} games, W/T/L ${r.wtl.join('/')}, 95% interval ${(r.low * 100).toFixed(1)}-${(r.high * 100).toFixed(1)})`);
  assert.ok(r.low > floor, `${name} lower bound ${r.low}`);
});
bar('hard vs random', mk('hard'), rand, 0.9);
bar('hard vs easy', mk('hard'), mk('easy'), 0.4);
bar('hard vs medium', mk('hard'), mk('medium'), 0.34);
bar('medium vs easy', mk('medium'), mk('easy'), 0.4);
