// Everything that is neither ship nor aircraft: fire and smoke, bombs, shell bursts, tracer, torpedo tracks, splashes and
// bow waves. All of it is worked out from the battle's own hits, losses and attack times (battle.js), so it can be asked
// for at any second. It hands back cards (puffs that face the eye), streaks (short bright lines) and ribbons (foam on the sea).
import { rng } from '../engine/timeline.js';
import { PLACES, TORPEDOES } from './battle.js';
import { TANKS } from './models.js';
import { ISLE, SCALE } from './sail.js';

export const SMOKE = 0, CLOUD = 1, COLUMN = 2, FIRE = 3, FLAK = 4, FOAM = 5;
export const TRACER = 0, DARK = 1;
const frac = (v) => v - Math.floor(v), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Whose guns fire at whom, and when: [the attackers, from, to, bursts a second].
const GUNS = [[['kateHiryu', 'kateSoryu', 'valAkagi', 'valKaga'], 20.2, 26.5, 9], [['avengers', 'marauders'], 33.2, 38, 7], [['henderson'], 43, 48.4, 6], [['vindicators'], 46.4, 50.2, 5],
  [['hiryuVals'], 107.2, 112, 8], [['tomonaga'], 123.4, 127.8, 8], [['gallaher'], 139.4, 146, 7]];

export function effectsOf({ ships, sea, air, duration }) {
  const at = [0, 0, 0], to = [0, 0, 0], rand = rng(1942), flying = (u, f, t) => t > air.start(u, f) + 2 && t < f.falls && t < air.landed(u, f) - 2;
  const shells = [];
  for (const [ids, t0, t1, rate] of GUNS) for (let i = 0; i < (t1 - t0) * rate; i++) {
    const t = t0 + (i + rand() * 0.8) / rate, u = air.byId.get(ids[Math.floor(rand() * ids.length)]), f = u.figures[Math.floor(rand() * u.figures.length)];
    const a = rand() * Math.PI * 2, r = 1.8 + rand() * 3; if (!flying(u, f, t)) continue;
    air.place(u, f, t + 0.25, at); shells.push({ t, x: at[0] + Math.cos(a) * r, y: Math.max(1.2, at[1] + (rand() - 0.35) * 3), z: at[2] + Math.sin(a) * r, s: 0.36 + rand() * 0.4, seed: rand() });
  }
  // Bombs on the two islands, while the raid is overhead.
  const raid = Array.from({ length: 34 }, (_, i) => { const east = rand() > 0.6, a = rand() * Math.PI * 2, r = Math.sqrt(rand()); return { t: 21 + (i / 34) * 5 + rand() * 0.3, x: PLACES.midway.x + ((east ? 3 : -2.3) + Math.cos(a) * r * 2.1) * ISLE, z: PLACES.midway.z + (4.1 + Math.sin(a) * r * 1.35) * ISLE, s: 1.1 + rand() * 0.8, seed: rand() }; });
  // A torpedo is let go by a plane still flying, and runs from there.
  const fish = [];
  for (const [by, id, t0, t1, hits, n] of TORPEDOES) {
    const u = air.byId.get(by), ship = air.byId.get(id), alive = u.figures.filter((f) => f.falls > t0 + 0.4), end = sea.shipPose(ship, t1), ux = Math.sin(end.yaw), uz = Math.cos(end.yaw);
    for (let i = 0; i < Math.min(n, alive.length); i++) {
      const f = alive[Math.floor(((i + 0.5) / n) * alive.length)], t = t0 + i * 0.22; air.place(u, f, t, at);
      const hit = i < hits, along = hit ? (i ? 2.6 : -1.6) : (i % 2 ? 1 : -1) * (9.5 + i * 1.8), dx = end.x + ux * along - at[0], dz = end.z + uz * along - at[2], l = Math.hypot(dx, dz) || 1, side = Math.sign(dx * uz - dz * ux) || 1;
      fish.push({ t, t1, hit, x: at[0], z: at[2], h: at[1], dx: dx / l, dz: dz / l, long: hit ? l - 1.1 : l + 14, seed: f.phase, side });
    }
  }

  // Smoke leans to the north-west: the wind was light and from the south-east.
  function burn(card, x, y, z, level, since, clock, t, wide, seed, k = 1) {
    const n = Math.round(12 + 14 * level);
    for (let i = 0; i < n; i++) {
      const life = 9, run = clock * 0.55 + t * 0.35, age = frac(i / n + run / life);
      if (age * life > since) continue;
      const lap = Math.floor(i / n + run / life), h = frac(Math.sin((i + 1) * 12.99 + lap * 78.2 + seed) * 43758.5), g = frac(h * 57.3);
      const up = age ** 0.8 * (9 + 7 * level) * k, lean = age ** 1.35 * (11 + 6 * level) * k;
      card(x - lean * 0.75 + (h - 0.5) * (wide + age * 3), y + 0.2 + up, z - lean * 0.6 + (g - 0.5) * (wide + age * 3), (0.75 + age * 3.6) * (0.6 + 0.5 * level) * (0.8 + h * 0.4) * k, SMOKE, age, h, Math.max(0, 1 - age * 7) * level);
    }
  }

  function gather(t, clock, { card, streak, ribbon, fires, seen }) {
    let lit = 0;
    for (const s of ships) {
      const p = sea.shipPose(s, t), sin = Math.sin(p.yaw), cos = Math.cos(p.yaw); if (p.sink >= 1) continue;
      if (p.fire > 0.01) {
        const first = s.fire.find(([, v], i) => v === 0 && s.fire[i + 1] && s.fire[i + 1][1] > 0)[0], since = t - (s.id === 'yorktown' && t > 126 ? 126 : first);
        for (const o of p.fire > 0.5 ? [-0.8, 3.4] : [0]) burn(card, p.x + sin * o, 1.4 + p.y, p.z + cos * o, p.fire * (o > 1 ? 0.6 : 1), since, clock, t, 1.6, s.phase + o, 1.2);
        if (lit < 5) fires.set([p.x, p.z, p.fire * (0.85 + 0.15 * Math.sin(clock * 5 + s.phase)), 0], lit++ * 4);
      }
      // The sea thrown up and curling over on both sides of the bow.
      if (p.speed > 0.15 && seen(p.x, 1, p.z, 9) > 16) {
        const long = { destroyer: 2.1, cruiser: 3.4, battleship: 4.6 }[s.hull] || 5.4, big = long > 4 ? 1 : 0.62, push = Math.min(1, p.speed * 1.1);
        for (const e of [-1, 1]) for (let i = 0; i < 5; i++) {
          const run = frac(clock * 0.34 + i / 5 + s.phase), back = long * SCALE - run * 3.4 * big, out = (0.12 + run * 1.05) * big, h = frac(Math.sin((i + 3) * 31.7 + s.phase + e + Math.floor(clock * 0.34 + i / 5 + s.phase) * 9.1) * 437.5);
          card(p.x + sin * back + cos * e * out, 0.06 + p.y, p.z + cos * back - sin * e * out, (0.75 - 0.55 * run) * big * (0.55 + 0.5 * push) * (0.8 + h * 0.4), FOAM, run, h, 1);
        }
      }
    }
    // What the raid set alight: the oil tanks above all, and a hangar.
    const hurt = clamp((t - 21.4) / 2) * clamp(1 - (t - 34) / 60), [mx, mz] = [PLACES.midway.x, PLACES.midway.z];
    if (hurt > 0.02) for (const [x, z, level, since] of [[TANKS[1][0], TANKS[1][1], 0.85, 21.6], [-1.5, 3.4, 0.32, 23.4], [2.4, 3.8, 0.28, 24.6]]) if (t > since) burn(card, mx + x * ISLE, 0.5, mz + z * ISLE, level * hurt, t - since, clock, t, 0.9, x, 0.85);
    for (const b of raid) { const a = (t - b.t) / 1.7; if (a > 0 && a < 1) { card(b.x, 0.5 + a * 1.6, b.z, b.s * (0.32 + a * 0.45), SMOKE, 0.05 + a * 0.6, b.seed, 0); if (a < 0.35) card(b.x, 0.5 + a, b.z, b.s * (0.35 + a * 0.8), FIRE, a * 1.6, b.seed, 1); } else if (a > -0.4 && a <= 0) streak(b.x, -a * 15, b.z, b.x, -a * 15 + 0.32, b.z, 1.5, DARK); }

    for (const { u, f, t: t0, end, by, hit } of air.deaths) {
      if (t < t0 - 1.6 || t > end + 3.4) continue;
      const s = t - t0;
      if (by && s < 0.15) {
        air.place(by.h, by.g, t, at); air.place(u, f, t, to);
        // The fighter's guns, and the rear gunner's answer: every few rounds one that glows.
        for (let i = 0; i < 4; i++) { const q = frac(t * 2.6 + i / 4) * 1.35, r = q + 0.17; if (s > -1.15) streak(at[0] + (to[0] - at[0]) * q, at[1] + (to[1] - at[1]) * q - 0.05, at[2] + (to[2] - at[2]) * q, at[0] + (to[0] - at[0]) * r, at[1] + (to[1] - at[1]) * r - 0.05, at[2] + (to[2] - at[2]) * r, 2.6, TRACER); }
        if (s < -0.3 && !/zero|wildcat|b17/.test(u.type)) for (let i = 0; i < 2; i++) { const q = 0.1 + frac(t * 2.1 + i / 2) * 1.1, r = q + 0.13; streak(to[0] + (at[0] - to[0]) * q, to[1] + 0.2 + (at[1] - to[1]) * q, to[2] + (at[2] - to[2]) * q, to[0] + (at[0] - to[0]) * r, to[1] + 0.2 + (at[1] - to[1]) * r, to[2] + (at[2] - to[2]) * r, 2, TRACER); }
      }
      if (hit && s > 0) {
        if (s < 0.5) { air.place(u, f, t, at); card(at[0], at[1], at[2], 0.5 + s * 1.2, FIRE, s / 0.5 * 0.8, frac(f.phase), 1); }
        // The trail hangs where the plane has been, and thins out there.
        for (let k = 0; k * 0.12 < f.fall; k++) { const born = k * 0.12, age = (s - born) / 2.8; if (age < 0) break; if (age > 1) continue; air.place(u, f, t0 + born, at);
          const h = frac(f.phase * 3 + k * 0.37); card(at[0] - age * 1.3 + (h - 0.5) * age, at[1] + 0.15 + age * 0.9, at[2] - age * 0.9, 0.26 + age * 0.95 + h * 0.14, SMOKE, 0.08 + age * 0.85, h, Math.max(0, 1 - age * 7)); }
      }
      const gone = (t - end) / 1.7; if (gone > 0 && gone < 1.8) { air.place(u, f, end - 0.01, at); if (gone < 1) card(at[0], 1.2, at[2], 1.5, COLUMN, gone, frac(f.phase), 0); for (let i = 0; i < 4; i++) { const a = f.phase + i * 1.6, r = 0.3 + gone * 1.1; card(at[0] + Math.cos(a) * r, 0.22, at[2] + Math.sin(a) * r, 0.5 * (1 - gone * 0.5), FOAM, clamp(gone / 1.8), frac(a), 1); } }
    }
    for (const b of air.bombs) {
      const a = (t - b.t) / 2; if (a < -0.14 || a > 1) continue;
      if (a < 0) { const q = 1 + a / 0.14; air.place(b.u, b.f, b.t - 0.28, at); const y = at[1] + (b.y - at[1]) * q; streak(at[0] + (b.x - at[0]) * q, y, at[2] + (b.z - at[2]) * q, at[0] + (b.x - at[0]) * q, y + 0.45, at[2] + (b.z - at[2]) * q, 3, DARK); continue; }
      card(b.x, b.hit ? 1.6 + a * 1.6 : b.size * 1.25, b.z, b.size * (b.hit ? 0.65 + a * 0.6 : 0.85 + a * 0.35), b.hit ? FIRE : COLUMN, a, frac(b.seed), 1);
      if (!b.hit) for (let i = 0; i < 4; i++) { const c = b.seed + i * 1.6, r = 0.5 + a * 1.6; card(b.x + Math.cos(c) * r, 0.25, b.z + Math.sin(c) * r, 0.65 * (1 - a * 0.4), FOAM, a, frac(c), 1); }
    }
    for (const f of fish) {
      const s = t - f.t; if (s < 0 || t > f.t1 + 4) continue;
      // It drops, throws up a splash, and draws its line of bubbles.
      if (s < 0.3) { const y = f.h * (1 - (s / 0.3) ** 2) - 0.2; streak(f.x + f.dx * s * 5, y, f.z + f.dz * s * 5, f.x + f.dx * (s * 5 + 0.9), y - 0.12, f.z + f.dz * (s * 5 + 0.9), 4, DARK); continue; }
      const q = clamp((s - 0.3) / (f.t1 - f.t - 0.3)), old = clamp((t - f.t1) / 4), x0 = f.x + f.dx * 1.6, z0 = f.z + f.dz * 1.6;
      if (s < 1.6) { const a = (s - 0.3) / 1.3; card(x0, 0.95, z0, 0.85, COLUMN, a, frac(f.seed), 0); for (let i = 0; i < 4; i++) { const c = f.seed + i * 1.6, r = 0.3 + a * 0.9; card(x0 + Math.cos(c) * r, 0.15, z0 + Math.sin(c) * r, 0.5 * (1 - a * 0.4), FOAM, a, frac(c), 1); } }
      ribbon.start(); for (let k = 0; k <= 8; k++) { const d = 1.6 + (f.long - 1.6) * q * (1 - k / 8); ribbon.add(f.x + f.dx * d, f.z + f.dz * d, f.dz, -f.dx, 0.13 + k * 0.035, d, 10, clamp(k / 11 + old)); }
      if (f.hit && t > f.t1) { const a = (t - f.t1) / 3.2, x = f.x + f.dx * f.long, z = f.z + f.dz * f.long; if (a < 1) { card(x, 3.1, z, 2.9, COLUMN, a, 0.3 + frac(f.seed) * 0.3, 0); card(x + 0.8, 2.1, z + 0.4, 2, COLUMN, a, frac(f.seed), 0); } if (a < 0.4) card(x, 1.4, z, 1.6 + a * 2, FIRE, a * 2, 0.4, 1); }
    }
    for (const b of shells) { const a = (t - b.t) / 2.6; if (a > 0 && a < 1) card(b.x - a * 0.9, b.y + a * 0.25, b.z - a * 0.6, b.s * (0.45 + 0.75 * Math.sqrt(a)), FLAK, a, b.seed, a < 0.06 ? 1 : 0); }
  }
  // The guns along a ship's side, firing at whatever is close to her.
  const SHOTS = [['hiryu', 'avengers', 33.6, 37.4], ['akagi', 'marauders', 33.8, 37.4], ['hiryu', 'henderson', 43.6, 48], ['haruna', 'vindicators', 47, 50.4], ['yorktown', 'hiryuVals', 107.8, 112], ['yorktown', 'tomonaga', 123.8, 128], ['hiryu', 'gallaher', 140.6, 145.6]];
  function guns(t, streak) {
    for (const [id, by, t0, t1] of SHOTS) if (t > t0 && t < t1) {
      const p = sea.shipPose(air.byId.get(id), t), u = air.byId.get(by);
      for (let i = 0; i < 9; i++) {
        const f = u.figures[Math.floor((i / 9) * u.figures.length)]; if (!flying(u, f, t)) continue; air.place(u, f, t, to); const far = Math.hypot(to[0] - p.x, to[2] - p.z); if (far > 26) continue;
        const along = ((i % 5) - 2) * 2.4, side = Math.sign((to[0] - p.x) * Math.cos(p.yaw) - (to[2] - p.z) * Math.sin(p.yaw)) * 1.4, x = p.x + Math.sin(p.yaw) * along + Math.cos(p.yaw) * side, z = p.z + Math.cos(p.yaw) * along - Math.sin(p.yaw) * side;
        for (let k = 0; k < 2; k++) { const q = frac(t * 1.9 + i * 0.31 + k / 2), r = Math.min(1.1, q + 0.09), arc = (v) => Math.sin(v * Math.PI) * 0.6; streak(x + (to[0] - x) * q, 1.3 + (to[1] - 1.3) * q + arc(q), z + (to[2] - z) * q, x + (to[0] - x) * r, 1.3 + (to[1] - 1.3) * r + arc(r), z + (to[2] - z) * r, 2.2, TRACER); }
      }
    }
  }
  return { gather, guns, shells, fish };
}
