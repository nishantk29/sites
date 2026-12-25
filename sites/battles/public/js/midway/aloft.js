// How the aircraft fly in the usual picture. A squadron follows one unbroken course through the battle's fixes; its planes
// hold ragged vees behind the leader, so each turns where he turned. On top of that a plane runs down a deck and climbs
// out, dives and pulls away low, is chased, or falls. Nose, bank and climb all come from the path itself, never from a pose.
// A pure function of battle time. The close-up keeps its own, simpler flight (flight.js), so that it stays as it was.
import { smooth } from '../engine/timeline.js';
import { PLACES } from './battle.js';
import { headings, ISLE, rounded, SCALE, through } from './sail.js';

const STEP = 0.1, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, ease = (u) => smooth(clamp(u));
export const PARKED = 0.5, DECK = 1.16 * SCALE;
const DROP = 1.25, DIVE = 2.7, AWAY = 3.8;     // DROP matches flight.js, so the bombs land at the seconds the battle gives them

// Who shoots whom down. A unit left out comes down for want of fuel or a deck, and glides.
const RAID = ['zeroHiryu', 'zeroSoryu', 'zeroAkagi', 'zeroKaga'];
const HUNTERS = { marines: RAID, kateHiryu: ['marines'], kateSoryu: ['marines'], valKaga: ['marines'], zeroHiryu: ['marines'], zeroAkagi: ['marines'], zeroKaga: ['marines'], avengers: ['patrol'], marauders: ['patrol'], henderson: ['patrol'], vindicators: ['patrol'],
  hiryuVals: ['yorktownPatrol'], hiryuEscort: ['yorktownPatrol'], tomonaga: ['yorktownPatrol'], tomonagaEscort: ['yorktownPatrol'], yorktownPatrol: ['hiryuEscort', 'tomonagaEscort'], gallaher: ['patrol'], vt8: ['patrol'], vt6: ['patrol'], vt3: ['patrol'], thach: ['patrol'], mcclusky: ['patrol'], leslie: ['patrol'] };
// The returning strike waited its turn well clear of the fight, and its four groups fly further apart than on the map.
const WAIT = [[37, 0], [44, 1], [51, 1], [61, 0]], WAIT_AT = [15, 15];
const APART = { kateHiryu: [10, -4], kateSoryu: [-10, 1], valAkagi: [6, 11], valKaga: [-8, -11], zeroHiryu: [15, 6], zeroSoryu: [-7, 14], zeroAkagi: [9, 19], zeroKaga: [-17, 5] };
const at = (keys, t) => { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++; return mix(keys[i][1], keys[i + 1][1], ease((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); };

// Threes in a vee, threes of threes behind them: [across, back, up].
function slotOf(i, n, type) {
  const big = type === 'b17' || type === 'b26' ? 1.7 : 1, three = Math.floor(i / 3), place = i % 3, nine = Math.floor(three / 3), k = three % 3;
  const side = (v) => (v === 0 ? 0 : v % 2 ? 1 : -1), rank = Math.ceil(nine / 2);
  const x = side(place) * 1.75 + side(k) * 3.9 + side(nine) * rank * 6.6, z = (place ? 1.5 : 0) + (k ? 2.9 : 0) + rank * 7.4 + (nine === 3 ? 7 : 0);
  return [(n === 1 ? 0 : x) * big, z * big, (k ? 0.35 : 0) + nine * 0.7 + (place ? 0.15 : 0)];
}
const LOW = new Set(['devastator', 'avenger', 'b26', 'kate']);

export function aloftOf(army, sea, duration) {
  const planes = army.filter((u) => u.kind === 'air'), byId = new Map(army.map((u) => [u.id, u]));
  for (const u of planes) u.figures.forEach((f, i) => { f.slot = slotOf(i, u.figures.length, u.type); });
  const courses = new Map(planes.map((u) => {
    const t0 = u.keys[0].t, n = Math.ceil((u.keys[u.keys.length - 1].t + 8 - t0) / STEP) + 1, on = (i) => t0 + i * STEP;
    const list = (name) => Float32Array.from({ length: n }, (_, i) => through(u.keys, name, on(i))), [ax, az] = APART[u.id] || [0, 0];
    const xs = list('x'), zs = list('z'), ys = list('h'), wild = list('wild');
    // While the last ones are still coming up, or going down, the rest circle.
    const last = u.from[2], home = u.to ? u.to[1] : 1e3, turn = u.side === 'japan' ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = on(i), w = u.orbit || u.figures.length === 1 ? 0 : Math.max(1 - ease((t - last) / 2.5), ease((t - home + 3) / 3)), wait = APART[u.id] ? at(WAIT, t) : 0, a = t * 0.62 * turn;
      xs[i] += ax + wait * WAIT_AT[0] + w * 6.5 * Math.cos(a); zs[i] += az + wait * WAIT_AT[1] + w * 6.5 * Math.sin(a);
      if (wait) { xs[i] += wait * 7 * Math.cos(t * 0.5); zs[i] += wait * 7 * Math.sin(t * 0.5); }
    }
    const x = rounded(xs, 7), z = rounded(zs, 7);
    // A wide formation cannot spin round its leader: it comes about at its own pace.
    const yaw = headings(x, z, STEP, 3, 0.3); for (let i = 1; i < n; i++) yaw[i] = yaw[i - 1] + clamp(yaw[i] - yaw[i - 1], -0.075, 0.075);
    const deep = u.orbit ? 0 : u.figures.reduce((sum, f) => sum + f.slot[1], 0) / u.figures.length;
    // How far the leader has come, so that the planes behind him can be put a distance back along his course, not a time.
    const run = new Float32Array(n); for (let i = 1; i < n; i++) run[i] = run[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    return [u, { t0, n, deep, run, x, z, h: rounded(ys, 7), wild, yaw: rounded(yaw, 5) }];
  }));
  const read = (c, list, t) => { const q = clamp((t - c.t0) / STEP, 0, c.n - 1), i = Math.min(c.n - 2, Math.floor(q)); return list[i] + (list[i + 1] - list[i]) * (q - i); };
  // The second at which the leader was `back` units short of where he is at t.
  const behind = (c, t, back) => { const want = read(c, c.run, t) - back; if (want <= 0) return c.t0; let lo = 0, hi = c.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c.run[m] > want) hi = m; else lo = m; } const l = c.run[hi] - c.run[lo]; return c.t0 + (lo + (l > 1e-5 ? clamp((want - c.run[lo]) / l) : 0)) * STEP; };
  /** The middle of a squadron: where its name tag and the camera look for it. */
  const middle = (u, t) => { const c = courses.get(u); t = behind(c, t, c.deep); return [read(c, c.x, t), read(c, c.h, t), read(c, c.z, t), read(c, c.yaw, t)]; };

  const start = (u, f) => {
    if (!u.spotted) return mix(u.from[1], u.from[2], f.rank);
    // The nine fighters at the head of the deck go first.
    return u.type === 'zero' ? mix(1, 3.4, f.rank) : mix(3.5, 8.4, f.rank);
  };
  const landed = (u, f) => (u.to ? mix(u.to[1], u.to[2], f.rank) : Infinity);
  const dropAt = (u, f) => mix(u.dive[1], u.dive[2], f.rank) + DROP;

  function formation(u, f, t, out) {
    const c = courses.get(u), wild = read(c, c.wild, t);
    if (u.orbit) {
      // A fighter on patrol flies his own wide circle, some one way round and some the other.
      const w = u.id === 'patrol' ? 15 : 10, r = w * (0.62 + 0.6 * f.luck), way = f.jx > -0.2 ? 1 : -1, a = f.phase + ((t * 5.6) / r) * way;
      out[0] = read(c, c.x, t) + Math.cos(a) * r; out[1] = read(c, c.h, t) + Math.sin(f.phase * 3 + t * 0.7) * 1.3 + f.jz * 3; out[2] = read(c, c.z, t) + Math.sin(a) * r * 0.85;
      return;
    }
    const [across, back, up] = f.slot, h0 = read(c, c.h, t);
    // Low over the water, with the ships' guns on them, the vees open out into a ragged line.
    const line = LOW.has(u.type) ? ease((3.2 - h0) / 1.6) : 0, wide = 1 + line * 0.55 + wild, deep = back * (1 - line * 0.45);
    const then = behind(c, t, deep), x = read(c, c.x, then), z = read(c, c.z, then), h = read(c, c.h, then), yaw = read(c, c.yaw, then), p = f.phase;
    const side = across * wide + f.jx * (0.7 + line) + Math.sin(t * 0.63 + p) * (0.22 + line * 0.5) + Math.sin(t * 1.9 + p * 3) * wild * 0.9, along = f.jz * (0.8 + line * 2.4) + Math.sin(t * 0.41 + p * 2) * 0.35;
    out[0] = x + Math.cos(yaw) * side + Math.sin(yaw) * along; out[2] = z - Math.sin(yaw) * side + Math.cos(yaw) * along;
    out[1] = Math.max(0.75, h + up * (1 - line) + Math.sin(t * 0.83 + p) * (0.24 - line * 0.1) + f.jz * 0.5 * (1 - line));
  }

  // A plane's place on its own deck before it goes: [across, along], in the ship's own frame.
  const spot = (u, f) => { const i = Math.round(f.rank * u.figures.length - 0.5), row = Math.floor(i / 3); return u.spotted ? [((i % 3) - 1) * 0.84 + (row % 2 ? 0.12 : -0.12), (u.type === 'zero' ? 1.1 : -1.5) - row * 0.82 + (i % 3) * 0.2] : [0, -2.5]; };
  const fields = { x: PLACES.midway.x + 1.9 * ISLE, z: PLACES.midway.z + 4.03 * ISLE, yaw: 1.26, deck: 0.12 };
  // Planes going up or down ask for the same few decks again and again, so the last answers are kept.
  const decks = new Map();
  const base = (id, t) => { const s = byId.get(id); if (!s) return fields; let kept = decks.get(id); if (!kept || kept.size > 60) decks.set(id, kept = new Map()); const key = Math.round(t * 100); let p = kept.get(key); if (!p) { p = sea.shipPose(s, t); p.deck = DECK + p.y; kept.set(key, p); } return p; };
  const onDeck = (b, across, along, out, h = 0) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); out[0] = b.x + across * c + along * s; out[1] = b.deck + h; out[2] = b.z - across * s + along * c; };

  const A = [0, 0, 0], B = [0, 0, 0], E = [0, 0, 0], G = [0, 0, 0];
  function diving(u, f, t, out) {
    const drop = dropAt(u, f), t0 = drop - DIVE;
    if (t <= t0 || t >= drop + AWAY) return;
    if (f.aim === undefined) {
      // Worked out once: where he tips over, where he lets go, and the way he leaves.
      const target = sea.shipPose(byId.get(u.dive[0]), drop), A = [0, 0, 0], B = [0, 0, 0]; formation(u, f, t0 - 0.3, A); formation(u, f, t0, B);
      const low = [target.x + f.jx * 4.5, DECK + 1.6 + f.luck * 1.4, target.z + f.jz * 7], turn = Math.atan2(low[0] - B[0], low[2] - B[2]), off = turn + (f.jx + f.jz) * 0.9;
      f.aim = { from: [...B], run: B.map((v, i) => v + ((v - A[i]) / 0.3) * 0.9), low, way: [Math.sin(turn), Math.cos(turn)], out: [Math.sin(off), Math.cos(off)] };
    }
    const { from, run, low, way, out: go } = f.aim;
    if (t < drop) {
      const u1 = ((t - t0) / DIVE) ** 1.2, v = 1 - u1, steep = [low[0] - way[0] * 2.2, low[1] + 5, low[2] - way[1] * 2.2];
      for (let i = 0; i < 3; i++) out[i] = from[i] * v * v * v + 3 * run[i] * v * v * u1 + 3 * steep[i] * v * u1 * u1 + low[i] * u1 * u1 * u1;
      return;
    }
    // Away flat over the wave tops, then up and round to join the others.
    const q = t - drop, k = ease((q - 1.2) / (AWAY - 1.2)), weave = Math.sin(q * 2.2 + f.phase) * q * 0.35;
    out[0] = mix(low[0] + go[0] * 7.4 * q - go[1] * weave, out[0], k); out[1] = mix(1.3 + f.luck * 0.5 + (low[1] - 1.3) * Math.exp(-q * 1.9), out[1], k); out[2] = mix(low[2] + go[1] * 7.4 * q + go[0] * weave, out[2], k);
  }

  // Everything but the chase: a deck run, the squadron, a dive, a landing.
  function flown(u, f, t, out) {
    formation(u, f, t, out);
    if (u.dive) diving(u, f, t, out);
    const q = t - start(u, f);
    if (q < 7) {
      const b = base(u.from[0], t - q + Math.min(q, 1.5)), [across, along] = spot(u, f), roll = 4.4 * q * q, run = q < 1.4 ? roll : 4.4 * 1.96 + (q - 1.4) * (7 + f.luck * 2);
      // Once clear of the bow they swing out to one side and the other by turns.
      const fan = ((Math.round(f.rank * u.figures.length - 0.5) % 2) * 2 - 1) * Math.max(0, q - 1.5) ** 2 * (0.7 + f.luck * 0.7);
      onDeck(b, across * (1 - ease(q)) + fan, along + run, A, q > 1.3 ? (q - 1.3) * 0.8 - Math.sin(clamp((q - 1.3) / 0.9) * Math.PI) * 0.35 : 0);
      const k = ease((q - 1.6) / (u.spotted ? 5.4 : 3.8)); for (let i = 0; i < 3; i++) out[i] = mix(A[i], out[i], k);
    }
    const left = landed(u, f) - t;
    if (left < 9) {
      const b = base(u.to[0], t), k = ease((9 - left) / 6);
      // They come round on to the deck in a curve, from one side and the other.
      onDeck(b, ((Math.round(f.rank * u.figures.length - 0.5) % 2) * 2 - 1) * Math.max(0, left - 1.6) ** 2 * 0.42, left > 0 ? -5 - left * 4.4 : -5 + (1 - (1 + left) ** 2) * 2.6, A, left > 0 ? left * 0.5 : 0);
      for (let i = 0; i < 3; i++) out[i] = mix(out[i], A[i], k);
    }
  }

  // Each plane shot down by a fighter is given one, the nearest that is free.
  const deaths = [], chases = new Map(), from = [0, 0, 0], C = [0, 0, 0];
  for (const u of planes) for (const f of u.figures) if (f.falls < duration) deaths.push({ u, f });
  deaths.sort((a, b) => a.f.falls - b.f.falls);
  for (const d of deaths) {
    const { u, f } = d, t = f.falls; flown(u, f, t, B); flown(u, f, t - 0.3, A);
    f.end = { at: [...B], speed: B.map((v, i) => clamp((v - A[i]) / 0.3, i === 1 ? -v / 3 : -7, i === 1 ? 2 : 7)) };
    let best = null, near = 1e9; flown(u, f, t - 2.4, C);
    for (const id of t > 146 && u.id === 'patrol' ? [] : HUNTERS[u.id] || []) { const h = byId.get(id); for (const g of h.figures) {
      if (g.falls < t + 3.4 || start(h, g) > t - 4 || landed(h, g) < t + 5 || (chases.get(g) || []).some((c) => Math.abs(c.t - t) < 5.2)) continue;
      flown(h, g, t, from); let far = Math.hypot(from[0] - B[0], from[2] - B[2]); flown(h, g, t - 2.4, from); far = Math.max(far, Math.hypot(from[0] - C[0], from[2] - C[2])); if (far < near) { near = far; best = { h, g }; }
    } }
    d.hit = !!HUNTERS[u.id] && !(t > 146 && u.id === 'patrol'); d.time = f.fall = d.hit ? clamp(1 + B[1] * 0.2, 1.25, 3) : clamp(B[1] * 0.9, 2.5, 5); d.end = t + f.fall; f.burns = d.hit;
    if (best && near < 22) { if (!chases.has(best.g)) chases.set(best.g, []); chases.get(best.g).push({ t, u, f, side: f.jx > 0 ? 1 : -1 }); d.by = best; }
  }
  const lost = (f, t, out) => { const s = t - f.falls, { at: p, speed: v } = f.end; for (let i = 0; i < 3; i += 2) out[i] = p[i] + v[i] * s * (1 - s * 0.12);
    if (f.burns) out[1] = p[1] + v[1] * s - (p[1] + v[1] * f.fall) * (s / f.fall) ** 2; else out[1] = p[1] * (1 - Math.max(0, s / f.fall) ** 1.6); };
  /** Where a plane is, from the moment its wheels leave the deck until the sea or another deck takes it. */
  function place(u, f, t, out) {
    if (t > f.falls) { lost(f, t, out); return; }
    flown(u, f, t, out);
    for (const c of chases.get(f) || []) {
      const s = t - c.t; if (s < -3.4 || s > 3.2) continue;
      // In from behind and above, guns, then up and away to one side.
      if (s < 0) flown(c.u, c.f, t, E); else lost(c.f, t, E); const v = c.f.end.speed, l = Math.hypot(v[0], v[2]) || 1, x = v[0] / l, z = v[2] / l, back = s < 0 ? 2.6 - s * 2.3 : 2.6 - s * 3.4, up = s < 0 ? 0.7 + s * s * 0.5 : 0.7 + s * 1.5, side = c.side * (0.4 + (s < 0 ? s * s * 0.5 : s * 2.4));
      G[0] = E[0] - x * back + z * side; G[1] = Math.max(1, s < 0 ? E[1] + up : c.f.end.at[1] + up); G[2] = E[2] - z * back - x * side;
      const k = s < 0 ? ease((s + 3.4) / 2.4) : 1 - ease((s - 0.7) / 2.5); for (let i = 0; i < 3; i++) out[i] = mix(out[i], G[i], k);
    }
  }

  const P = [0, 0, 0], Q = [0, 0, 0], R = [0, 0, 0], GAP = 0.16;
  /** Fills `out` with x, y, z, turn, climb, bank, size, propeller; says what the plane is doing, or null when it is
   *  not there. `wanted(x, y, z)` may turn a place down, which saves working out the rest of a plane nobody can see. */
  function planeAt(u, f, t, out, wanted) {
    const off = start(u, f), home = landed(u, f); out[7] = 1 + (f.phase % 1);
    if (t < off) {
      if (!u.spotted && t < off - 1.1) return null;
      const b = base(u.from[0], t), [across, along] = spot(u, f); onDeck(b, across, along, out, u.spotted ? 0.15 : 0.15 - ease((off - t - 0.3) / 0.8) * 0.6);
      out[3] = b.yaw + (u.spotted ? f.jx * 0.12 : 0); out[4] = 0.1; out[5] = b.heel ? b.heel + b.list : 0; out[6] = PARKED; if (t < off - 1.6) out[7] = 0;
      return 'deck';
    }
    if (t > f.falls ? t > f.falls + f.fall : t > home + 1.7) return null;
    place(u, f, t, P); if (wanted && !wanted(P[0], P[1], P[2])) return null;
    if (t > home + 0.9 && u.to[0] !== 'midway') { P[1] -= ease((t - home - 0.9) / 0.8) * 0.7; }
    if (t > f.falls) lost(f, t - GAP, Q); else place(u, f, t - GAP, Q); place(u, f, t + GAP, R);
    const vx = R[0] - Q[0], vy = R[1] - Q[1], vz = R[2] - Q[2], flat = Math.hypot(vx, vz) || 1e-4, x = vx / flat, z = vz / flat;
    // Pull to one side is what a bank is for: the harder the turn, the steeper the wings.
    const pull = ((R[0] - 2 * P[0] + Q[0]) * z - (R[2] - 2 * P[2] + Q[2]) * x) / (GAP * GAP);
    out[0] = P[0]; out[1] = P[1]; out[2] = P[2]; out[3] = Math.atan2(vx, vz); out[4] = clamp(Math.atan2(vy, flat), -1.3, 0.9); out[5] = -Math.atan(pull * 0.42) * 0.95 + Math.sin(t * 1.3 + f.phase) * 0.05;
    out[6] = Math.min(mix(PARKED, 1, ease((t - off - 0.9) / 3.6)), mix(PARKED, 1, ease((home - t) / 3.6)));
    if (t < off + 1.2 || t > home) { out[4] = 0.06; out[5] = 0; }
    if (t <= f.falls) return 'up';
    const s = (t - f.falls) / f.fall; if (f.burns) { out[5] += f.jx * 9 * s * s; out[7] = 0.5; } else out[7] = 0; return 'falling';
  }

  // Bombs: one burst for each plane that lived to drop. The hits are spread through the second half of an attack.
  const bombs = [];
  for (const u of planes) if (u.dive) {
    const over = u.figures.filter((f) => f.falls > dropAt(u, f)), target = byId.get(u.dive[0]);
    over.forEach((f, i) => { const t = dropAt(u, f) + 0.25, back = over.length - 1 - i, hit = u.hits > 0 && back % 2 === 0 && back / 2 < u.hits, p = sea.shipPose(target, t), a = f.phase, r = 2.6 + f.luck * 3.4;
      const across = hit ? f.jx * 1.2 : Math.cos(a) * r, along = hit ? f.jz * 8 : Math.sin(a) * r * 1.8, c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      bombs.push({ t, u, f, hit, x: p.x + across * c + along * s, y: hit ? DECK : 0, z: p.z - across * s + along * c, size: hit ? 2.1 : 1.25, seed: f.phase }); });
  }
  return { planes, byId, planeAt, place, middle, start, landed, deaths, bombs, chases };
}
