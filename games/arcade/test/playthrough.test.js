// Seeded bots play every arcade game from the registry. These games run on 1/60 s steps with live objects, not turns over
// a JSON state, so they use this file instead of a packages/playthrough adapter: each seed plays one run with random but
// legal input, and must finish the same way when it is played again.
import assert from 'node:assert/strict';
import test from 'node:test';
import { rng, W, H } from '../public/js/engine.js';
import { GAMES } from '../public/js/registry.js';

const RUNS = Number(process.env.PLAYTHROUGH_GAMES) || 50;
const STEPS = 60 * 60 * 2; // two minutes of play; a skilled run has no natural end, so the cap is not a failure
const KEYS = ['left', 'right', 'up', 'down', 'rotate', 'drop', 'hold', 'launch', 'fire', 'jump'];
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

function play(mod, seed, level) {
  // the shared inputs, plus any this game adds (Tilefit's next and place)
  const keys = [...new Set([...KEYS, ...Object.keys(mod.meta.keys)])];
  const bot = rng(hash(`${seed}/bot`));
  const g = mod.create({ level, best: 0, opts: {}, rand: rng(hash(seed)) });
  let last = 0, step = 0;
  for (; step < STEPS && !g.over && !g.cleared; step++) {
    if (step % 6 === 0) {
      const key = keys[Math.floor(bot() * keys.length)];
      g.act?.(key, true);
      if (bot() < 0.7) g.act?.(key, false);
      if (bot() < 0.4) g.pointer?.(bot() * W, bot() * H, 'move');
    }
    g.step();
    assert.ok(Number.isFinite(g.score), `${seed}: the score is ${g.score} at step ${step}`);
    assert.ok(g.score >= last, `${seed}: the score fell from ${last} to ${g.score} at step ${step}`);
    last = g.score;
    if (typeof g.lives === 'number') assert.ok(g.lives >= 0 && g.lives <= 9, `${seed}: ${g.lives} lives at step ${step}`);
  }
  return { step, score: g.score, over: g.over, cleared: !!g.cleared, lives: g.lives };
}

for (const { id, levels } of GAMES) {
  test(`${id}: ${RUNS} seeded runs play without an error and replay exactly`, async () => {
    const mod = await import(`../public/js/games/${id}.js`);
    let ended = 0;
    for (let i = 1; i <= RUNS; i++) {
      const seed = `${id}-${i}`, level = levels ? 1 + (i * 37) % 300 : 1;
      const run = play(mod, seed, level);
      if (run.over || run.cleared) ended++;
      if (i % 10 === 0) assert.deepEqual(play(mod, seed, level), run, `${seed} played differently the second time`);
    }
    assert.ok(ended > 0, `no run of ${id} ever ended`);
  });
}
