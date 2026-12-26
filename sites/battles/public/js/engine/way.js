// How a man in a picture gets from one thing to the next. He has a place and a job, or a path that he goes along; he may be told
// something else part way, arrive, or be hit. Whatever happens he passes from one pose to the other and starts, stops and turns
// over a third of a second or so, because a figure that changes from one frame to the next looks like a broken toy.
// Plain functions of the battle's clock, so that the slider can run them backwards and tests can ask them with no browser.
import { clamp, clear, falling, ramp } from './pace.js';

const { abs, atan2, hypot, min, PI } = Math;
export const TURN = 0.32; // seconds to leave one job, and as long again to take up the next
/** How fast a man goes on one leg of his path, in metres a second: before the first and after the last he stands. */
export const pace = (q, leg) => (leg < 0 || leg > q.length - 2 ? 0 : hypot(q[leg + 1][1] - q[leg][1], q[leg + 1][2] - q[leg][2]) / (q[leg + 1][0] - q[leg][0]));
const legAt = (q, t) => { let i = -1; while (i < q.length - 1 && q[i + 1][0] <= t) i++; return i; };
/** The way he looks on a leg: along it, and where he stands still the way he came, or the way he will go. */
function heading(q, leg) { const goes = (k) => pace(q, k) > 0.02; let k = min(leg, q.length - 2); while (k >= 0 && !goes(k)) k--; if (k < 0) k = q.findIndex((_, i) => goes(i)); return k < 0 ? 0 : atan2(q[k + 1][1] - q[k][1], q[k][2] - q[k + 1][2]); }
const round = (a) => a - 2 * PI * Math.round(a / (2 * PI));

/**
 * What moves the men of one battle. `jobs`: what they can do, each a function that sets a pose. `strides`: the jobs a man can do while
 * he walks; at any other he runs when he goes faster than `hurry` (`run(man)` says how). `rest(man)`: the pose that lies between two jobs. `lie`: the two ways
 * to lie. `step(man, speed)`: how much ground one full stride covers. `full(man)`: at what speed his legs swing fully. `leads`: a man on
 * the move looks where he goes, whatever his own `yaw`. `gallop`, `fallen` and `faded` are for the battles that need them.
 */
export function mover({ jobs, strides, hurry = 1.2, run = () => 'run', rest, lie, step, full = () => 1, leads = false, gallop = () => 0, fallen = null, faded = 1 }) {
  /** His job at a second: the last order he had (`next`: [second, job, and which way to look if that changes]), what waits at the end of his path (`then`), or just running. */
  function jobAt(man, t) {
    let job = man.job; for (const [at, order] of man.next ?? []) if (t >= at) job = order; if (!man.path) return job;
    const q = man.path, leg = legAt(q, t); if (leg === q.length - 1) return man.then ?? job; if (strides.has(job)) return job;
    return pace(q, leg) > hurry ? run(man) : leg === q.length - 2 ? man.then ?? job : job;
  }
  function yawAt(man, t) {
    let yaw = man.yaw; for (const [at, , look] of man.next ?? []) if (t >= at && look !== undefined) yaw = look; const q = man.path; if (!q) return yaw ?? 0;
    const leg = legAt(q, t); return (leads ? pace(q, leg) > 0.02 : yaw === undefined) || yaw === undefined ? heading(q, leg) + (man.back && leads ? PI : 0) : yaw;
  }
  /** Where he is on his path. A rider with something to do at the end of it pulls up over the last stretch. */
  function along(man, t, m) {
    const q = man.path, leg = legAt(q, t), [a, b] = leg < 0 ? [q[0], q[0]] : leg > q.length - 2 ? [q.at(-1), q.at(-1)] : [q[leg], q[leg + 1]], all = b[0] - a[0], pull = man.rides && man.then && leg === q.length - 2 ? min(0.9, all / 2) : 0, v = all && 1 / (all - pull / 2), left = b[0] - t, slow = pull > 0 && left < pull;
    const u = slow ? 1 - (v * left * left) / (2 * pull) : v * (t - a[0]), long = hypot(b[1] - a[1], b[2] - a[2]);
    m.x = a[1] + (b[1] - a[1]) * u; m.z = a[2] + (b[2] - a[2]) * u; m.speed = long * v * (slow ? left / pull : 1);
    m.phase = (long * u) / step(man, pace(q, leg)); for (let k = 0; k < leg && k < q.length - 1; k++) m.phase += (pace(q, k) * (q[k + 1][0] - q[k][0])) / step(man, pace(q, k)); if (man.back) m.phase = -m.phase;
  }
  const before = {}, after = {}, seams = [];
  /**
   * One man at battle second `t`. He has a place and a job, or a `path` of [second, x, z] that he goes along, with his job at either
   * end of it. `falls` is when he is hit. The picture's idle clock moves those who stand, the battle's clock those who go.
   */
  function moveMan(man, t, clock, m) {
    clear(m); const s = man.seed, now = man.falls === undefined ? t : min(t, man.falls), q = man.path, plain = !q && !man.next; seams.length = 0; jobs[plain ? man.job : jobAt(man, now)](m, clock, s, man, t);
    // The seconds near this one at which something changes for him, and how far he is through each: 0 before, 1 after.
    if (q) for (const [at] of q) if (abs(now - at) < TURN) seams.push(at); if (man.next) for (const [at] of man.next) if (abs(now - at) < TURN && !seams.includes(at)) seams.push(at);
    let calm = 1; for (const at of seams) if (jobAt(man, at - 0.001) !== jobAt(man, at)) calm = min(calm, ramp(abs(now - at), 0, TURN));
    if (calm < 1) { m.c = rest(man); for (const part of ['w', 'turn', 'neck', 'rear']) m[part] *= calm; }
    const through = (at) => { const u = ramp(now, at - TURN, at + TURN); return now < at ? u : u - 1; };
    m.x = man.x; m.z = man.z; m.yaw = plain ? man.yaw ?? 0 : yawAt(man, now); m.speed = m.down = 0; for (const at of seams) m.yaw += round(yawAt(man, at) - yawAt(man, at - 0.001)) * through(at);
    if (q) {
      along(man, now, m); let speed = m.speed; for (const [at] of q) if (abs(now - at) < TURN) { along(man, at - 0.001, before); along(man, at, after); speed += (after.speed - before.speed) * through(at); }
      if (speed > 0.05) { m.gallop = gallop(man, speed); m.phase += s; m.stride = ramp(speed, 0.05, full(man)); m.rear *= 1 - m.gallop; }
    }
    if (man.falls !== undefined && t > man.falls) { const f = falling(t - man.falls, s > 0.5 ? 1 : -1), up = 1 - f.down; m.down = f.down; m.stride *= up; m.turn *= up; m.neck *= up; m.rear *= up; m.tool = 0; m.faded = f.faded * faded; if (!fallen?.(man, f, m)) { m.c = s > 0.5 ? lie[0] : lie[1]; m.w *= up; m.tilt = f.tilt; } }
    return m;
  }
  return { moveMan, jobAt, yawAt };
}
