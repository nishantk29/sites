// How each subway train moves on the live map. Pure: no DOM, no MapLibre, no clock, so Vitest covers it.
//
// The feeds give no coordinates, only the stops ahead and when. planOf() turns one train's answer into a plan: the
// track ahead with a time at each stop. targetAt() says where that plan puts the train. The drawn train never takes
// that place directly: stepTrain() drives it along the track towards the target, speeding up or slowing down like a
// train, so a new answer changes its speed and not its place. It never rolls backwards. When the answer says it is
// further back than drawn, or that it is held, it slows to a stop and waits.
// Tuned on every line's feed recorded for 14 minutes on 2026-12-22: the feeds' time at a stop is nearer to when the
// train leaves, and it pulls in about this long before.
const DWELL_S = 45;
const LEAVES_S = 20;       // a train reported at a platform has usually been there a while, so it is let go this early
const QUICKEST = 0.45;     // the least share of the timetable's running time a late train may take
const TRUST_S = 90;        // with nothing newer than this from its feed, a train eases to a stop
const QUIET_S = 90;        // the MTA's own rule for a train that is not moving: no movement reported for this long
const SPRINT = 40, SPEED_UP = 2.5, BRAKE = 5; // m/s and m/s2: how hard a train may work to reach its target
const SETTLE_S = 8;        // about how long it takes to close a gap
const FAR_M = 2500;        // further out than this it is not a correction: fade out here and in there
const ASIDE_M = 80;        // the new track may pass this far from the drawn place and still be the same track

/** One train's track ahead. ids: stops; at: metres to each; legs: the track between them; arr/dep: times (epoch s). */
export function planOf(train, seg, feedTs) {
  const [, route, dir, stops, times, , standing, quiet = 0, left = ''] = train;
  const ids = [], T = [];
  stops.forEach((s, i) => { if (seg.stops[s]) { ids.push(s); T.push(times[i]); } }); // a few stops are track points with no place
  if (!ids.length) return null;
  let hold = Infinity; // the time the plan stops at, for a train that is not moving
  if (!standing) {
    const from = [left, seg.pred[route]?.[`${ids[0]}${dir}`]].find((s) => s && s !== ids[0] && seg.stops[s]);
    if (from) {
      const run = seg.run[`${from}>${ids[0]}`] || Math.max(60, seg.leg(from, ids[0]).len / 9);
      ids.unshift(from);
      T.unshift(left ? feedTs - quiet : T[0] - run);
      if (!left && quiet > QUIET_S) hold = feedTs - quiet;
    }
  }
  const legs = [], at = [0];
  for (let i = 1; i < ids.length; i++) { legs.push(seg.leg(ids[i - 1], ids[i])); at.push(at[i - 1] + legs[i - 1].len); }
  // Standing: it was at the platform when the feed was made. Not left its first stop yet: it leaves on time.
  const dep = [standing ? Math.max(T[0], feedTs - (quiet < 0 ? 0 : LEAVES_S)) : T[0]], arr = [-Infinity];
  for (let i = 1; i < ids.length; i++) {
    const run = seg.run[`${ids[i - 1]}>${ids[i]}`] || Math.max(60, legs[i - 1].len / 9);
    const quickest = dep[i - 1] + Math.max(15, QUICKEST * run);
    arr.push(Math.max(quickest, T[i] - Math.min(DWELL_S, 0.45 * (T[i] - T[i - 1]))));
    dep.push(Math.max(T[i], arr[i] + 10));
  }
  // It goes no further than the next stop until the feed says it got there, so a held train is not sent on ahead.
  const limit = ids.length > 1 ? at[1] : 0;
  return { ids, at, legs, arr, dep, until: Math.min(feedTs + TRUST_S, hold), limit, feedTs, start: seg.stops[ids[0]] };
}

// Share of a run done after share u of its time, with a steady pull away and a steady brake (r: share of time for each).
function profile(u, r) {
  const v = 1 / (1 - r);
  if (u < r) return [(v * u * u) / (2 * r), (v * u) / r];
  if (u > 1 - r) return [1 - (v * (1 - u) * (1 - u)) / (2 * r), (v * (1 - u)) / r];
  return [v * (u - r / 2), v];
}

/** Where the plan puts the train at `now`: { s: metres along the plan, v: m/s }. */
export function targetAt(plan, now) {
  const { at, arr, dep } = plan;
  const t = Math.min(now, plan.until);
  let i = 0;
  while (i < at.length - 1 && t >= arr[i + 1]) i++;
  if (i === at.length - 1 || t <= dep[i]) return { s: Math.min(at[i], plan.limit), v: 0 };
  const span = arr[i + 1] - dep[i];
  const [f, speed] = profile((t - dep[i]) / span, Math.min(0.4, Math.max(0.1, 15 / span)));
  const s = at[i] + f * plan.legs[i].len;
  if (s >= plan.limit) return { s: plan.limit, v: 0 };
  return { s, v: now > plan.until ? 0 : (speed * plan.legs[i].len) / span };
}

/** The point s metres along the plan, and the heading of the track there. Before 0 it stays at the start. */
export function pointAt(plan, s) {
  if (!plan.legs.length) { const [lon, lat] = plan.start; return { lon, lat, bearing: 0 }; }
  let i = 0;
  while (i < plan.legs.length - 1 && s > plan.at[i + 1]) i++;
  return plan.legs[i].point(s - plan.at[i]);
}

/** A train as drawn: `plan`, `s` (metres along it) and `v` (m/s). */
export function placeTrain(plan, now) { return { plan, s: targetAt(plan, now).s, v: 0 }; }

function withStart(plan, ids, seg) { // the same plan with earlier stops put in front, for a train drawn behind it
  let p = plan;
  for (const id of ids.slice().reverse()) {
    const leg = seg.leg(id, p.ids[0]);
    p = { ...p, ids: [id, ...p.ids], legs: [leg, ...p.legs], at: [0, ...p.at.map((x) => x + leg.len)], arr: [-Infinity, ...p.arr], dep: [-Infinity, ...p.dep], limit: p.limit + leg.len };
  }
  return p;
}
const metres = (a, b) => Math.hypot((a.lon - b.lon) * 84300, (a.lat - b.lat) * 111320);

/**
 * Gives a drawn train a new plan without moving it: finds the same spot on the new track. Returns false when the new
 * plan is somewhere else altogether (another branch, or too far to drive to), and the caller places it afresh.
 */
export function replan(train, plan, now, seg) {
  if (plan.feedTs < train.plan.feedTs) return true; // an older answer from another cache: keep what we have
  const old = train.plan;
  let j = 0;
  while (j < old.legs.length - 1 && train.s >= old.at[j + 1]) j++;
  const from = old.ids[j], to = old.ids[j + 1], here = pointAt(old, train.s);
  let p = plan, s = null;
  const k = p.ids.indexOf(to);
  if (to && k > 0) s = p.at[k] - (old.at[j + 1] - train.s);
  else if (to && k === 0) { p = withStart(plan, [from], seg); s = train.s - old.at[j]; }
  else if (plan.ids.includes(from)) s = p.at[p.ids.indexOf(from)] + (train.s - old.at[j]);
  else {
    const m = old.ids.findIndex((id, i) => i > j && plan.ids.includes(id));
    if (m > 0 && plan.ids.indexOf(old.ids[m]) <= 1) {
      p = withStart({ ...plan }, old.ids.slice(j, m - plan.ids.indexOf(old.ids[m])), seg);
      s = train.s - old.at[j];
    }
  }
  if (s === null || s < -1 || metres(pointAt(p, s), here) > ASIDE_M || Math.abs(targetAt(p, now).s - s) > FAR_M) return false;
  train.plan = p; train.s = s;
  return true;
}

/**
 * The drawn train after a new answer: the same one on its new plan, or a fresh one where the plan puts it when that is
 * somewhere else altogether. The feeds now and then put a train several stops away for one answer, so a place that far
 * off is believed the second time.
 */
export function takePlan(train, plan, now, seg) {
  if (!train) return placeTrain(plan, now);
  const fits = replan(train, plan, now, seg);
  if (!fits && train.doubt) return placeTrain(plan, now);
  train.doubt = !fits;
  return train;
}

/** Moves a drawn train on to `now`, `dt` seconds after it was last moved. After a long break (the page was hidden) it is
 *  simply put where it should be. */
/**
 * Whether a train is worked out on this draw. One that was more than FAR_OFF_PX off the screen at its last look is only looked at
 * every 8th draw (every 2nd while the camera moves), staggered by `n` so they are not all on the same draw. It cannot be seen
 * in the meantime, and a train drawn from the clock catches up in one step. `off` is how far outside the screen it was, in px.
 */
export const FAR_OFF_PX = 150; // the fastest train goes about 110 px in the 0.5 s between looks, even at the closest zoom
export function due(off, n, drawN, moving) {
  if (!(off > FAR_OFF_PX)) return true;
  return (drawN + n) % (moving ? 2 : 8) === 0;
}

export function stepTrain(train, now, dt) {
  const goal = targetAt(train.plan, now);
  if (dt > 1.5) { train.s = Math.max(train.s, goal.s); train.v = goal.v; return train; }
  const room = train.plan.limit - train.s; // brake in time for the stop it may not pass
  const stopping = room >= 0 ? Math.sqrt(2 * 0.7 * BRAKE * room) : Infinity;
  const want = Math.min(Math.max(SPRINT, goal.v), stopping, Math.max(0, goal.v + (goal.s - train.s) / SETTLE_S));
  train.v += Math.min(SPEED_UP * dt, Math.max(-BRAKE * dt, want - train.v));
  train.s += room >= 0 ? Math.min(room, train.v * dt) : train.v * dt;
  return train;
}
