// Strength bars (docs/ai-core.md): two-player games, every deal played from both seats. Slow, so they run only with AI_ARENA=1.
// Iteration-limited (no clock), so load cannot change the result. A tie (each side won one of its two seats) counts half.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { playSeeded } from '../../../packages/card-table/ai/arena.js';

const arena = ai.arenaFor(e.newGame, 2);
const mk = (level) => (g, seat, rng) => ai.computerMove(g, level, { maxMillis: Infinity, seed: Math.floor(rng() * 2 ** 31) });
const rand = (g, seat, rng) => { const m = e.legalMoves(g, seat); return m[Math.floor(rng() * m.length)]; };
const seeds = Array.from({ length: Number(process.env.AI_ARENA_SEEDS || 300) }, (_, i) => i + 1);
const vs = (a, b) => {
  const per = seeds.map((s) => playSeeded(arena, [a, b], [s], { duplicate: true }).winRate[0]);
  const rate = per.reduce((t, v) => t + v, 0) / per.length;
  const sd = Math.sqrt(per.reduce((t, v) => t + (v - rate) ** 2, 0) / Math.max(1, per.length - 1));
  const wins = per.filter((v) => v === 1).length, losses = per.filter((v) => v === 0).length;
  return { rate, low: rate - 1.96 * sd / Math.sqrt(per.length), high: rate + 1.96 * sd / Math.sqrt(per.length), wins, losses, ties: per.length - wins - losses };
};
const bar = (name, a, b, floor) => test(`${name}: lower 95% bound above ${floor * 100}% over ${seeds.length} deals`, { timeout: 7_200_000, skip: !process.env.AI_ARENA }, () => {
  const r = vs(a, b);
  console.log(`  ${name}: ${(r.rate * 100).toFixed(1)}% (95% interval ${(r.low * 100).toFixed(1)}-${(r.high * 100).toFixed(1)}, n=${seeds.length}, W/T/L ${r.wins}/${r.ties}/${r.losses})`);
  assert.ok(r.low > floor, `${name} lower bound ${r.low}`);
});
bar('hard vs random', mk('hard'), rand, 0.9);
bar('hard vs easy', mk('hard'), mk('easy'), 0.55);
bar('hard vs medium', mk('hard'), mk('medium'), 0.5);
bar('medium vs easy', mk('medium'), mk('easy'), 0.5);
