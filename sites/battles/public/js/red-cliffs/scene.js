// What is where on the night river at a moment: every ship, crew, soldier, tent, flame, lantern and wisp of mist, laid
// out afresh each frame from the battle's own units (battle.js). The camp's people, the crews, the swimmers and the
// small boats are scenery and stand outside the units, whose numbers the page gives.
// One list of sixteen numbers per solid thing: x, y, z, its own beat | turn, size, kind, way on | burning, roll, pitch,
// sail furled | mast fallen, shade, pose, stride (for ships the last is lantern light on deck).
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { RIVER, DURATION } from './battle.js';
import { LIGHTS } from './shaders.js';
import { distanceTable, walkedAt, poseFor, STAND, ROW, CARRY, LIE, RUN } from './march.js';
import { fleets, moor } from './fleet.js';

// When Huang Gai's ships are lit, when they take on their load, and the wind: from the south-east, up the screen.
export const LIT = 60, LOADED = 40, WIND = [-0.22, -0.975];
export const FLAME = 0, SMOKE = 1, GLOW = 2, DUST = 3, WAKE = 4, MIST = 5, RAIN = 6;
export const lesson = { mode: null };
const clamp = (v) => Math.min(1, Math.max(0, v));
export const ramp = (t, from, over) => smooth(clamp((t - from) / over));
const turnTo = (from, to, by) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * by;

export function stage(army, sets, soften, lights) {
  const { men, horses, tents, land, skiff } = sets, puff = soften.puff, spot = [0, 0];
  const rand = rng(208), camp = [], sums = new Float32Array(LIGHTS * 3);
  const st = { t: 0, clock: 0, eye: [0, 0, 0], mode: null, wind: WIND, puff, kindle, burn, crew, near: (x, z) => Math.hypot(x - st.eye[0], z - st.eye[2]) };
  for (const unit of army) { unit.walked = distanceTable(unit.keys, DURATION); moor(unit); }
  // Cao Cao's camp: rows of tents behind the moored fleet, each with the moment the fire reaches it.
  for (let row = 0; row < 3; row++) for (let x = -46 + row * 3; x <= 48; x += 7.5) {
    const tx = x + rand() * 3, z = RIVER.mid(tx) - RIVER.half - 5 - row * 5.5 - rand() * 2;
    camp.push({ x: tx, z, turn: rand() * 6.28, size: 1.9 + rand() * 0.7, at: 67 + Math.abs(tx + 6) * 0.16 + row * 4.5 + rand() * 4, luck: rand() });
  }
  // Where the fire's light comes from, gathered into a few lamps: twelve along the river and twelve on the shore.
  function kindle(x, z, power) {
    const i = Math.min(11, Math.max(0, Math.floor((x + 66) / 11))) + (z < -16 ? 12 : 0);
    sums[i * 3] += x * power; sums[i * 3 + 1] += z * power; sums[i * 3 + 2] += power;
  }
  // One burning thing: tongues of flame of different heights, smoke that leans with the wind and is lit from below,
  // and embers torn off the top and carried downwind.
  function burn(x, z, since, lasts, size, seed, plume, long = 0, hx = 1, hz = 0) {
    const strength = ramp(since, 0, 1.6) * (1 - ramp(since, lasts, 6)), { clock, wind } = st;
    if (strength <= 0) return strength;
    const flick = 0.86 + 0.14 * Math.sin(clock * 11 + seed * 7), close = st.near(x, z) < 48;
    puff(x, 0.12, z, size * strength * flick, seed, 0.95 * strength, FLAME, 1.5);
    if (close) for (const [along, tall] of [[-0.36, 0.62], [0.3, 0.8], [0.02, 0.45]]) {
      puff(x + hx * long * along + Math.sin(seed * 5 + along) * 0.2, 0.1, z + hz * long * along + 0.15, size * tall * strength, seed + along * 9, 0.85 * strength, FLAME, 1.15 + along);
    }
    kindle(x, z, strength * size * 0.11 * flick);
    if (plume) for (let k = 0; k < 3; k++) {
      const age = (clock * 0.1 + seed * 0.17 + k / 3) % 1, reach = age * 19;
      puff(x + wind[0] * reach + Math.sin(seed + age * 5) * 1.4, size * 0.9 + age * 9, z + wind[1] * reach, 2.6 + age * 9, seed + k, Math.sin(Math.PI * Math.sqrt(age)) * 0.55 * strength, SMOKE);
    }
    for (let k = 0; k < (close ? 7 : 3); k++) {
      const age = (clock * (0.3 + k * 0.05) + seed * 0.31 + k * 0.37) % 1;
      puff(x + wind[0] * age * 11 + Math.sin(seed * 9 + age * 9 + k) * (0.5 + age * 1.6), size * 0.6 + age * (5 + k), z + wind[1] * age * 11 + Math.cos(seed * 4 + age * 7 + k) * 0.8, 0.2 + 0.12 * (k % 3), 0, (1 - age) * strength, GLOW);
    }
    return strength;
  }
  // A man aboard: placed on a ship's own deck, turned with her.
  function crew(x, y, z, yaw, size, lx, ly, lz, side, pose, f, face = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    men.add(x + (c * lx - s * lz) * size, y + ly * size, z + (s * lx + c * lz) * size, f.phase + lx * 9, yaw + face, size * 0.115, side, 0, 0, 0, 0, 0, 0, f.luck, pose, st.clock * 2 + f.phase);
  }

  function troops(unit) {
    const horse = unit.kind === 'horse', cao = unit.side === 'cao', { t, clock, mode } = st;
    unit.figures.forEach((f, i) => {
      // What if: with the fleet still whole, the army stays in its camp.
      const te = mode ? Math.min(t, cao ? 62 : 72) : t;
      const lag = f.luck * 2.2 + f.v * 1.4, fallen = te >= f.falls, when = fallen ? f.falls : Math.max(0, te - lag * ramp(te, 0, 3));
      const pose = poseAt(unit.keys, when), before = poseAt(unit.keys, Math.max(0, when - 0.7));
      const dx = pose.x - before.x, dz = pose.z - before.z, pace = fallen ? 0 : Math.min(1, Math.hypot(dx, dz) * 1.1);
      place(pose, f.u, f.v, spot);
      const flee = pose.wild;
      let x = spot[0] + f.jx * (1.4 + flee * 6), z = spot[1] + f.jz * (1.3 + flee * 5);
      if (flee > 0 && !fallen) { x += Math.sin(clock * 0.9 + f.phase) * flee * 0.7; z += Math.cos(clock * 0.7 + f.phase * 2) * flee * 0.6; }
      const inRiver = Math.abs(z - RIVER.mid(x)) < RIVER.half - 0.6;
      let turn = cao ? Math.PI / 2 : -Math.PI / 2;
      if (pace > 0.05) turn = turnTo(turn, Math.atan2(dz, dx), Math.min(1, pace * 2));
      // A broken unit runs every which way.
      turn += f.jx * flee * 3.2 + Math.sin(clock * 1.1 + f.phase) * flee * 0.5;
      const big = (horse ? 1.25 : 0.95) * (0.9 + f.luck * 0.2), doing = poseFor(pace, flee);
      // The stride comes from the ground covered, so a unit that stands does not walk.
      const stride = walkedAt(unit.walked, when) * 5 + f.phase + (doing === RUN ? clock * 9 : 0);
      if (cao && fallen && f.falls > 62 && f.falls < 84 && i % 6 === 0) burn(x, z, t - f.falls + 1, 6, 1.6, f.phase, false);
      const down = fallen ? ramp(t, f.falls, 1.4) : 0;
      // Men crossing the river are shown aboard small boats, rowing.
      if (inRiver) { if (!fallen && i % 2 === 0) { skiff.add(x, 0.02, z, f.phase, turn, 1.5, cao ? 0 : 1, 1, 0, Math.sin(clock + f.phase) * 0.05, 0, 0, 0, f.luck, 0, 0.5); for (const lx of [-0.2, 0, 0.2]) crew(x, 0.05, z, turn, 1.5, lx, 0.02, 0, cao ? 4 : 5, ROW, f); puff(x - Math.cos(turn) * 1.5, 0.04, z - Math.sin(turn) * 1.5, 0.7, turn, pace, WAKE, 3); } return; }
      const bob = doing === STAND || fallen ? 0 : Math.abs(Math.sin(stride)) * 0.05;
      (horse ? horses : men).add(x, bob - down * 0.08, z, f.phase, turn, big, cao ? (horse ? 7 : 4) : 5, pace, 0, down * 1.5, 0, 0, 0, f.luck, fallen ? STAND : doing, stride);
      // Every third man carries a torch, until the grey morning.
      if (!fallen && i % 3 === 0 && t < 92) {
        const fade = 1 - ramp(t, 86, 6);
        puff(x + 0.2, bob + big * 1.25, z, 0.9 + 0.2 * Math.sin(clock * 9 + f.phase), 0, 0.9 * fade, GLOW);
        puff(x + 0.2, bob + big * 1.12, z, 0.42, f.phase, 0.7 * fade, FLAME, 1.6);
      }
      if (!fallen && pace > 0.2 && i % 3 === 0) {
        const age = (clock * 0.8 + f.luck) % 1;
        puff(x - dx * age * 2, 0.2 + age * 0.8, z - dz * age * 2, 0.9 + age * 2.2, f.phase, pace * (1 - age) * (horse ? 0.4 : 0.26), DUST);
      }
    });
  }

  // The camp: tents, a watch fire, a sentry and a sleeper by each; they run when the fire comes.
  function tentsAndFolk() {
    const { t, clock, mode } = st, up = ramp(t, 24, 6);
    if (up <= 0) return;
    camp.forEach((s, i) => {
      const gone = mode ? 0 : ramp(t, s.at, 7);
      const aflame = !mode && t > s.at - 1.5 ? burn(s.x, s.z, t - s.at + 1.5, 9, s.size * 1.5, i * 2.3, i % 3 === 0) : 0;
      tents.add(s.x, 0, s.z, i, s.turn, s.size * up * (1 - gone * 0.55), 3, 0, clamp(aflame + gone * 0.6), 0, 0, 0, 0, 0, 0, 0.85 * (1 - gone));
      if (up < 1 || t > 86 || st.near(s.x, s.z) > 60) return;
      const fx = s.x + 1.6, fz = s.z + 1.8, alarm = mode ? 0 : t - (s.at - 4 - s.luck * 2), away = Math.max(0, alarm) * 1.5;
      if (alarm < 6) { puff(fx, 0.05, fz, 0.7, i, 0.8, FLAME, 1.3); puff(fx, 0.5, fz, 1.6, 0, 0.5, GLOW); }
      if (away > 16) return;
      const fake = { phase: i * 1.3, luck: s.luck };
      men.add(fx + 0.7 - away * 0.5, 0, fz - away * 0.86, fake.phase, alarm > 0 ? -2.1 : 3.4, 0.8, 4, 0, 0, 0, 0, 0, 0, s.luck, alarm > 0 ? RUN : STAND, clock * 9 + i);
      men.add(fx - 0.9 - away * 0.3, 0, fz + 0.2 - away * 0.9, fake.phase + 2, alarm > 0.8 ? -1.9 : 0.4, 0.8, 4, 0, 0, 0, 0, 0, 0, 1 - s.luck, alarm > 0.8 ? RUN : LIE, clock * 9 + i * 2);
    });
  }

  // The last step: the weakest carry bundles of grass ahead of the column and lay them in the mud; some fall out by the
  // road; rain comes with the grey light.
  function road() {
    const { t, clock } = st, on = ramp(t, 85, 4);
    if (on <= 0) return 0;
    const host = army.find((u) => u.id === 'caoArmy'), pose = poseAt(host.keys, t), r = (pose.a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const gone = walkedAt(host.walked, t);
    for (let i = 0; i < 16; i++) {
      // Carriers walk from the column's head to where the mud begins, drop the bundle, and come back for another.
      const u = (gone * 0.05 + i / 16 + clock * 0.012) % 1, along = -pose.w / 2 - 1 - u * 9, side = ((i % 4) - 1.5) * 0.7;
      men.add(pose.x + along * c - side * s, 0.02, pose.z + along * s + side * c, i, r + Math.PI, 0.8, 4, 0.6, 0, 0, 0, 0, 0, 0.9, CARRY, clock * 5 + i * 2);
    }
    for (let i = 0; i < 12; i++) {
      const along = pose.w / 2 + 2 + i * 2.3, side = (i % 2 ? 1 : -1) * (2.2 + (i % 3) * 0.5);
      men.add(pose.x + along * c - side * s, 0, pose.z + along * s + side * c, i * 3, r + i, 0.82, 4, 0, 0, 0, 0, 0, 0, 0.7, LIE, 0);
    }
    for (let i = 0; i < 70; i++) {
      const fall = (clock * 1.3 + i * 0.618) % 1, x = pose.x + ((i * 7.31) % 34) - 17, z = pose.z + ((i * 3.77) % 26) - 13;
      puff(x, 9 - fall * 9, z, 1.1, 0, on * 0.5, RAIN);
    }
    for (let i = 0; i < 10; i++) puff(pose.x - 30 + i * 7 + Math.sin(clock * 0.1 + i) * 2, 1.2, pose.z - 8 + (i % 3) * 9, 16, i * 3, on * 0.4, MIST, 0.25);
    return on;
  }

  return function compose(t, clock, eye) {
    soften.count = 0; sums.fill(0);
    st.t = t; st.clock = clock; st.eye = eye; st.mode = lesson.mode; st.wind = st.mode === 'wind' ? [-WIND[0], -WIND[1]] : WIND;
    const { mode, wind } = st;
    for (const s of Object.values(sets)) s.n = 0;
    land.add(0, 0, 0, 0, 0, 1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    tentsAndFolk();
    // The wind, drawn: pale streaks crossing the river the way it blows, while it matters.
    const gust = ramp(t, 30, 5) * (1 - ramp(t, 76, 6));
    if (gust > 0) for (let i = 0; i < 26; i++) {
      const u = (clock * 0.16 + i * 0.618) % 1, x = -46 + ((i * 29.3) % 92), z = -wind[1] * 24 - 2, y = 1.5 + (i % 5) * 0.9;
      for (let k = 0; k < 5; k++) { const v = u - k * 0.012; if (v > 0) puff(x + wind[0] * v * 48, y, z + wind[1] * v * 48, 0.3 - k * 0.04, 1, gust * Math.sin(Math.PI * v) * (0.5 - k * 0.08), GLOW); }
    }
    for (const unit of army) if (unit.kind === 'warship' || unit.kind === 'fireship') fleets(unit, st, sets); else troops(unit);
    // Arrows in the first clash: streaks of light crossing between the fleets.
    if (t > 15 && t < 26) for (let i = 0; i < 46; i++) {
      const u = (t * 0.55 + i * 0.137) % 1, way = i % 2 ? 1 : -1, x0 = -2 + ((i * 7.93) % 22) - way * 10;
      for (let k = 0; k < 4; k++) { const v = u - k * 0.018; if (v > 0) puff(x0 + way * 20 * v, 1.2 + Math.sin(v * Math.PI) * 3.4, ((i * 3.1) % 11) - 4, 0.3 - k * 0.05, 1, Math.sin(v * Math.PI) * (1 - k * 0.22), GLOW); }
    }
    // Where the fire ships strike, a burst of light.
    const strike = mode === 'wind' ? 0 : ramp(t, 62.5, 1.2) * (1 - ramp(t, 64, 4));
    if (strike > 0) for (let i = 0; i < 5; i++) { const x = -30 + i * 12; puff(x, 2, -9, 14 * strike, 0, 0.5 * strike, GLOW); kindle(x, -9, strike * 1.6); }
    // One great bank of smoke rolls north-west off the burning fleet and across the moon.
    const pall = ramp(t, 63, 6) * (1 - 0.6 * ramp(t, 84, 12)) * (mode === 'wind' ? 0 : mode ? 0.3 : 1);
    if (pall > 0) for (let i = 0; i < 22; i++) {
      const age = (i / 22 + clock * 0.02) % 1, x0 = -46 + ((i * 37) % 92);
      puff(x0 + wind[0] * age * 70, 7 + age * 22 + (i % 3) * 3, -16 + wind[1] * age * 60, 16 + age * 26, i * 1.7, pall * 0.62 * Math.sin(Math.PI * age), SMOKE);
    }
    // Mist on the river, moving with the night air; ash in the air once the fire has passed.
    for (let i = 0; i < 20; i++) {
      const x = -90 + ((i * 23 + clock * 0.7) % 180);
      puff(x, 0.7, RIVER.mid(x) + Math.sin(i * 5.3) * 12, 15 + (i % 4) * 5, i, 0.5, MIST, 0.16);
    }
    const ash = ramp(t, 66, 10) * (1 - ramp(t, 90, 8));
    if (ash > 0) for (let i = 0; i < 90; i++) {
      const age = (clock * (0.03 + (i % 7) * 0.006) + i * 0.618) % 1;
      puff(-50 + ((i * 47.7) % 100) + wind[0] * age * 30, 0.6 + age * 16, 6 + Math.sin(i * 1.7) * 14 + wind[1] * age * 30, 0.16, 0, ash * Math.sin(Math.PI * age) * 0.8, GLOW);
    }
    const dawn = road();
    let blaze = 0;
    for (let i = 0; i < LIGHTS; i++) {
      const w = sums[i * 3 + 2];
      lights.set(w > 0.02 ? [sums[i * 3] / w, 2, sums[i * 3 + 1] / w, Math.min(2.6, Math.sqrt(w) * 0.85)] : [0, 0, 0, 0], i * 4);
      blaze += w;
    }
    return { blaze: Math.min(1, blaze / 30), dawn: ramp(t, 84, 11) * (mode ? 0 : 1), wind, rain: dawn };
  };
}
