// The live map's trains must glide: over many updates, with late trains, held trains and answers from old caches, no
// train jumps, rolls backwards or runs on past a stop the feed has not seen it reach.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { decodeTrips } from '../../src/lib/trips.js';
import { segmentIndex } from '../../public/trains.js';
import { planOf, targetAt, placeTrain, replan, takePlan, stepTrain, pointAt, due, FAR_OFF_PX } from '../../public/motion.js';
import { feedSim } from '../feed-sim.mjs';

const seg = segmentIndex(JSON.parse(fs.readFileSync(new URL('../../public/data/segments.json', import.meta.url))));
const recorded = decodeTrips(new Uint8Array(fs.readFileSync(new URL('../fixtures/nqrw.pbf', import.meta.url))));
const metres = (a, b) => Math.hypot((a.lon - b.lon) * 84300, (a.lat - b.lat) * 111320);
const STEP = 0.1, POLL = 15.3;

/** Drives every train through `secs` of answers. see(train, id, now, before) runs after each step. */
function drive({ secs, answer, see }) {
  const live = new Map();
  const placed = new Set();
  let next = 0, moved = 0;
  for (let n = 0; n * STEP < secs; n++) {
    const now = recorded.ts + n * STEP;
    if (n * STEP >= next) {
      next += POLL;
      const a = answer(now);
      for (const t of a ? a.trains : []) {
        const plan = planOf(t, seg, a.feeds.nqrw), was = live.get(t[0]);
        if (!plan) continue;
        const train = takePlan(was, plan, now, seg);
        if (was && train !== was) moved++;
        live.set(t[0], train); placed.add(t[0]);
      }
    }
    for (const [id, train] of live) {
      const before = { s: train.s, v: train.v, plan: train.plan, at: pointAt(train.plan, train.s) };
      stepTrain(train, now, STEP);
      see?.(train, id, now, before);
    }
  }
  return { live, placed, moved };
}

describe('trains glide between updates', () => {
  it('over 10 minutes and 40 answers, no train jumps, rolls back or changes speed abruptly', () => {
    const sim = feedSim(recorded.trains, recorded.ts, { holdShare: 0.15 });
    let fastest = 0, back = 0, jolt = 0, steps = 0;
    const last = new Map();
    const { placed, moved } = drive({
      secs: 600, answer: (t) => sim.answerAt(t),
      see(train, id, now, before) {
        steps++;
        const here = pointAt(train.plan, train.s), prev = last.get(id);
        if (prev && prev.train === train) fastest = Math.max(fastest, metres(here, prev.here) / STEP); // across answers too
        last.set(id, { train, here });
        back = Math.min(back, train.s - before.s);
        jolt = Math.max(jolt, Math.abs(train.v - before.v) / STEP);
      },
    });
    expect(placed.size).toBeGreaterThan(50);
    expect(steps).toBeGreaterThan(200000);
    expect(back).toBe(0);
    expect(fastest).toBeLessThan(45); // m/s
    expect(jolt).toBeLessThanOrEqual(5.001); // m/s2
    expect(moved).toBeLessThanOrEqual(3); // trains that had to be put somewhere else altogether
  });

  it('a held train eases to a stop, waits, and goes on once the feed says so', () => {
    const sim = feedSim(recorded.trains, recorded.ts, { holdShare: 1, seed: 3 });
    const held = new Map(sim.world.filter((w) => w.hold && w.hold.from > recorded.ts + 20 && w.hold.to < recorded.ts + 420).map((w) => [w.id, w]));
    const rest = new Map(), passed = [];
    const after = new Map();
    drive({
      secs: 600, answer: (t) => sim.answerAt(t),
      see(train, id, now) {
        const w = held.get(id);
        if (!w) return;
        const k = train.plan.ids.indexOf(w.stops[w.hold.k]);
        if (now > w.hold.from && now < w.hold.to) {
          if (k >= 0 && train.s > train.plan.at[k] + 1) passed.push(`${id} ${Math.round(train.s - train.plan.at[k])} m past ${w.stops[w.hold.k]} of ${train.plan.ids.join(' ')}`);
          if (now > w.hold.to - 2) rest.set(id, train.v);
        }
        if (now > w.hold.to + 100) after.set(id, k < 0 || train.s >= train.plan.at[k] - 1);
      },
    });
    expect(rest.size).toBeGreaterThan(15);
    expect([...new Set(passed)]).toEqual([]);
    expect([...rest.values()].filter((v) => v > 0.5)).toEqual([]);
    expect([...after.values()].filter(Boolean).length / after.size).toBeGreaterThan(0.9);
  });

  it('when the feed goes quiet, every train eases to a stop and stays there', () => {
    const sim = feedSim(recorded.trains, recorded.ts, { holdShare: 0 });
    const speeds = [];
    drive({ secs: 240, answer: (t) => (t < recorded.ts + 60 ? sim.answerAt(t) : null), see(train, id, now) { if (now > recorded.ts + 200) speeds.push(train.v); } });
    expect(speeds.length).toBeGreaterThan(1000);
    expect(speeds.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(0.01);
  });
});

describe('one train', () => {
  const at = (times, more = []) => ['x', 'R', 'S', ['R16', 'R17', 'R18'].slice(0, times.length), times, 'R45', ...more];
  it('waits at the platform, then runs to the next stop and no further until the feed says it arrived', () => {
    const plan = planOf(at([1000, 1100, 1200], [1, 0, '']), seg, 1000);
    expect(targetAt(plan, 990)).toEqual({ s: 0, v: 0 });
    const mid = targetAt(plan, 1030);
    expect(mid.s).toBeGreaterThan(0); expect(mid.s).toBeLessThan(plan.at[1]); expect(mid.v).toBeGreaterThan(0);
    expect(targetAt(plan, 1089)).toEqual({ s: plan.at[1], v: 0 });
  });
  it('no movement reported for over 90 s: the plan stays where the train was last seen moving', () => {
    const plan = planOf(at([1100], [0, 100, '']), seg, 1090);
    expect(targetAt(plan, 1100).s).toBe(targetAt(plan, 1150).s);
    expect(targetAt(plan, 1100).v).toBe(0);
  });
  it('an update that says it is further back leaves it in place, slowing to a stop', () => {
    const train = placeTrain(planOf(at([1000, 1100], [1, 0, '']), seg, 1000), 1040);
    const was = train.s;
    expect(replan(train, planOf(at([1000, 1200], [1, 0, '']), seg, 1040), 1040, seg)).toBe(true);
    expect(train.s).toBeCloseTo(was, 6);
    stepTrain(train, 1040.1, 0.1);
    expect(train.s).toBeGreaterThanOrEqual(was);
  });
  it('an answer older than the one it runs on is ignored', () => {
    const train = placeTrain(planOf(at([1000, 1100], [1, 0, '']), seg, 1030), 1040), { plan } = train;
    expect(replan(train, planOf(at([1000, 1100], [1, 0, '']), seg, 1010), 1040, seg)).toBe(true);
    expect(train.plan).toBe(plan);
  });
  it('a train on the way back on another line\'s track is placed afresh', () => {
    const train = placeTrain(planOf(at([1000, 1100], [1, 0, '']), seg, 1000), 1040);
    expect(replan(train, planOf(['x', 'R', 'S', ['R40', 'R41'], [1000, 1100], 'R45', 1, 0, ''], seg, 1040), 1040, seg)).toBe(false);
  });
  it('one answer that puts it several stops away is not believed; two are', () => {
    const train = placeTrain(planOf(at([1000, 1100], [1, 0, '']), seg, 1000), 1040);
    const away = (ts) => planOf(['x', 'R', 'S', ['R40', 'R41'], [1000, 1100], 'R45', 1, 0, ''], seg, ts);
    expect(takePlan(train, away(1040), 1040, seg)).toBe(train);
    expect(takePlan(train, away(1055), 1055, seg)).not.toBe(train);
  });
});

describe('trains far off screen are worked out now and then, those near the screen every draw', () => {
  it('every draw for a train on or near the screen', () => {
    for (const off of [0, -300, 1, FAR_OFF_PX]) for (let d = 0; d < 20; d++) expect(due(off, 3, d, false)).toBe(true);
    expect(due(undefined, 0, 5, false)).toBe(true); // not looked at yet
  });
  it('one draw in eight for a far one, one in two while the camera moves', () => {
    const hits = (moving) => Array.from({ length: 64 }, (_, d) => due(FAR_OFF_PX + 1, 5, d, moving)).filter(Boolean).length;
    expect(hits(false)).toBe(8);
    expect(hits(true)).toBe(32);
  });
  it('far trains are staggered so they are not all on the same draw', () => {
    const on = (d) => Array.from({ length: 8 }, (_, n) => due(900, n, d, false)).filter(Boolean).length;
    for (let d = 0; d < 8; d++) expect(on(d)).toBe(1);
  });
});
