// What is where on the night river at a moment: every ship, crew, soldier, tent, flame, lantern and wisp of mist, laid
// out afresh each frame from the battle's own units (battle.js). The camp's people, the crews, the swimmers and the
// small boats are scenery and stand outside the units, whose numbers the page gives.
// One list of sixteen numbers per solid thing: x, y, z, its own beat | turn, size, kind, way on | burning, roll, pitch,
// sail furled | mast fallen, shade, pose, stride (for ships the last is lantern light on deck).
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { RIVER, DURATION } from './battle.js';
import { LIGHTS } from './shaders.js';
import { distanceTable, walkedAt, poseFor, STAND, WALK, ROW, CARRY, LIE, RUN, HAUL, WADE, poseInto } from './march.js';
import { fleets, moor } from './fleet.js';
import { ROAD } from './land.js';

// When Huang Gai's ships are lit, when they take on their load, and the wind: from the south-east, up the screen.
export const LIT = 60, LOADED = 40, WIND = [-0.22, -0.975];
export const FLAME = 0, SMOKE = 1, GLOW = 2, DUST = 3, WAKE = 4, MIST = 5, RAIN = 6, SCRAP = 7;
export const lesson = { mode: null };
const moon = [1, 0.09, 0];
const clamp = (v) => Math.min(1, Math.max(0, v));
export const ramp = (t, from, over) => smooth(clamp((t - from) / over));
const turnTo = (from, to, by) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * by;

export function stage(army, sets, soften, lights) {
  const { tents, land, skiff, crows } = sets, puff = soften.puff, spot = [0, 0];
  const rand = rng(208), camp = [], sums = new Float32Array(LIGHTS * 3), now = {}, was = {};
  const st = { t: 0, clock: 0, eye: [0, 0, 0], mode: null, wind: WIND, puff, kindle, burn, crew, near: (x, z) => Math.hypot(x - st.eye[0], z - st.eye[2]) };
  // Figures near the eye get the fine drawing, the rest the plain one; nobody is drawn so close that he would walk
  // through the reader.
  const lod = (fine, far, within, clear) => ({ add(x, y, z, a, b, c, d, e, f, g, h, i, j, k, l, m) { const off = st.near(x, z); if (off > clear) (off < within ? fine : far).add(x, y, z, a, b, c, d, e, f, g, h, i, j, k, l, m); } });
  const men = lod(sets.men, sets.menFar, 14, 4), horses = lod(sets.horses, sets.horsesFar, 24, 3.6), all = { ...sets, men };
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
  // One burning thing. A single great flame stands a little off the middle, as tall as it happens to be, with a lower
  // one at the other end when the eye is near; a white-gold heart lies low on the deck; smoke rolls up and leans with
  // the wind, lit from below; sparks and burning scraps tear off and stream downwind.
  function burn(x, z, since, lasts, size, seed, plume, long = 0, hx = 1, hz = 0) {
    const strength = ramp(since, 0, 1.6) * (1 - ramp(since, lasts, 6)), { clock, wind } = st;
    if (strength <= 0) return strength;
    const close = st.near(x, z) < 36, flick = 0.88 + 0.12 * Math.sin(clock * 7 + seed * 7), own = Math.abs(seed * 0.731) % 1, off = (own - 0.5) * 0.5 * long;
    const fx = x + hx * off, fz = z + hz * off;
    puff(fx, 0.1, fz, size * (0.72 + own * 0.36) * strength * flick, seed, strength, FLAME, 0.95 + own * own * 0.95);
    if (close && long) { const o2 = off + (own > 0.5 ? -0.42 : 0.42) * long; puff(x + hx * o2, 0.1, z + hz * o2 + 0.1, size * (0.5 + (1 - own) * 0.35) * strength, seed + 3.7, 0.9 * strength, FLAME, 1 + (1 - own) * 0.6); }
    if (close) puff(fx, size * 0.2, fz, size * 1.3, 1, 0.3 * strength * flick, GLOW);
    kindle(x, z, strength * size * 0.075 * flick);
    if (plume) for (let k = 0; k < 3; k++) {
      const age = (clock * 0.085 + seed * 0.17 + k / 3) % 1, reach = age * 21;
      puff(fx + wind[0] * reach + Math.sin(seed + age * 5) * 1.6, size * 1.1 + age * 11, fz + wind[1] * reach, 3.2 + age * 11, seed + k, Math.sin(Math.PI * Math.sqrt(age)) * 0.72 * strength, SMOKE);
    }
    for (let k = 0; k < (close ? 5 : 1); k++) {
      const age = (clock * (0.26 + k * 0.045) + seed * 0.31 + k * 0.37) % 1, gust = 1 + 0.5 * Math.sin(clock * 0.7 + seed + k);
      puff(fx + wind[0] * age * 15 * gust + Math.sin(seed * 9 + age * 9 + k) * (0.4 + age * 1.8), size * 0.7 + age * (5 + k) + Math.sin(age * 12 + k) * 0.5, fz + wind[1] * age * 15 * gust + Math.cos(seed * 4 + age * 7 + k) * 0.9, 0.16 + 0.1 * (k % 3), 1, (1 - age * age) * strength, GLOW);
    }
    if (close) for (let k = 0; k < 2; k++) {
      const age = (clock * (0.16 + k * 0.05) + seed * 0.53 + k * 0.5) % 1;
      puff(fx + wind[0] * age * 12 + Math.sin(seed * 3 + age * 6) * 1.2, size * 0.8 + age * 9 - age * age * 5.5, fz + wind[1] * age * 12, 0.3 + own * 0.3, seed + k * 0.37, (1 - age) * strength, SCRAP);
    }
    return strength;
  }
  // A man aboard: placed on a ship's own deck, turned with her.
  function crew(x, y, z, yaw, size, lx, ly, lz, side, pose, f, face = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    men.add(x + (c * lx - s * lz) * size, y + ly * size, z + (s * lx + c * lz) * size, f.phase + lx * 9 + lz * 5, yaw + face, size * 0.115, side, 0, 0, pose === LIE ? 1 : 0, 0, 0, 0, f.luck, pose, st.clock * 2 + f.phase);
  }

  function troops(unit) {
    const horse = unit.kind === 'horse', cao = unit.side === 'cao', { t, clock, mode } = st;
    unit.figures.forEach((f, i) => {
      // What if: with the fleet still whole, the army stays in its camp.
      const te = mode ? Math.min(t, cao ? 62 : 72) : t;
      const lag = f.luck * 2.2 + f.v * 1.4, fallen = te >= f.falls, when = fallen ? f.falls : Math.max(0, te - lag * ramp(te, 0, 3));
      const pose = poseInto(unit.keys, when, now), before = poseInto(unit.keys, Math.max(0, when - 0.7), was);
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
      // In the marsh the going is knee deep: men wade, and horses sink to the knee.
      const mud = z < -30 ? ramp(t, 85, 5) : 0;
      const big = (horse ? 1.25 : 0.95) * (0.9 + f.luck * 0.2), walk = poseFor(pace, flee), doing = walk === WALK && mud > 0.5 ? WADE : walk;
      // The stride comes from the ground covered, so a unit that stands does not walk.
      const stride = walkedAt(unit.walked, when) * (mud > 0.5 ? 2.4 : 5) + f.phase * 6 + (doing === RUN ? clock * 9 : 0);
      if (cao && fallen && f.falls > 62 && f.falls < 84 && i % 6 === 0) burn(x, z, t - f.falls + 1, 6, 1.6, f.phase, false);
      const down = fallen ? ramp(t, f.falls, 1.4) : 0;
      // Men crossing the river are shown aboard small boats, rowing.
      if (inRiver) { if (!fallen && i % 2 === 0) { skiff.add(x, 0.02, z, f.phase, turn, 1.5, cao ? 0 : 1, 1, 0, Math.sin(clock + f.phase) * 0.05, 0, 0, 0, f.luck, 0, 0.5); for (const lx of [-0.2, 0, 0.2]) crew(x, 0.05, z, turn, 1.5, lx, 0.02, 0, cao ? 4 : 5, ROW, f); puff(x - Math.cos(turn) * 1.5, 0.04, z - Math.sin(turn) * 1.5, 0.7, turn, pace, WAKE, 3); } return; }
      const bob = doing === STAND || fallen ? 0 : Math.abs(Math.sin(stride)) * 0.05;
      if (horse) horses.add(x, bob - mud * big * 0.26 - down * 0.08, z, f.phase, turn, big, 7, pace, 0, down * 1.5, 0, 0, 0, f.luck, 0, stride);
      else men.add(x, bob - mud * 0.07, z, f.phase, turn, big, cao ? 4 : 5, pace, 0, down, 0, 0, 0, f.luck, fallen ? LIE : doing, stride);
      // Every third man carries a torch, until the grey morning.
      if (!fallen && i % 3 === 0 && t < 92) {
        const fade = 1 - ramp(t, 86, 6);
        puff(x + 0.2, bob + big * 1.25, z, 0.9 + 0.2 * Math.sin(clock * 9 + f.phase), 0, 0.9 * fade, GLOW);
        puff(x + 0.2, bob + big * 1.12, z, 0.42, f.phase, 0.7 * fade, FLAME, 1.6);
      }
      if (!fallen && pace > 0.2 && i % 3 === 0 && t < 84) {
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
      const aflame = !mode && t > s.at - 1.5 ? burn(s.x, s.z, t - s.at + 1.5, Math.min(9, 80 - s.at), s.size * 1.5, i * 2.3, i % 3 === 0) : 0;
      tents.add(s.x, 0, s.z, i, s.turn, s.size * up * (1 - gone * 0.55), 3, 0, clamp(aflame + gone * 0.6), 0, 0, 0, 0, 0, 0, 0.85 * (1 - gone));
      if (up < 1 || t > 86 || st.near(s.x, s.z) > 60) return;
      const fx = s.x + 1.6, fz = s.z + 1.8, alarm = mode ? 0 : t - (s.at - 4 - s.luck * 2), away = Math.max(0, alarm) * 1.5;
      if (alarm < 6) { puff(fx, 0.05, fz, 0.7, i, 0.8, FLAME, 1.3); puff(fx, 0.5, fz, 1.6, 0, 0.5, GLOW); }
      if (away > 16) return;
      men.add(fx + 0.7 - away * 0.5, 0, fz - away * 0.86, i * 1.3, alarm > 0 ? -2.1 : 3.4, 0.8, 4, 0, 0, 0, 0, 0, 0, s.luck, alarm > 0 ? RUN : STAND, clock * 9 + i);
      men.add(fx - 0.9 - away * 0.3, 0, fz + 0.2 - away * 0.9, i * 1.3 + 2, alarm > 0.8 ? -1.9 : 0.4, 0.8, 4, 0, 0, alarm > 0.8 ? 0 : 1, 0, 0, 0, 1 - s.luck, alarm > 0.8 ? RUN : LIE, clock * 9 + i * 2);
    });
  }

  // The last step, at grey dawn in the marsh: the weakest carry bundles of grass ahead of the column and lay them in the
  // mud; men drag led horses through it; some have fallen out beside the road and some lie where they dropped; crows
  // come down; thin rain, and mist lying in layers.
  function road() {
    const { t, clock } = st, on = ramp(t, 85, 4);
    if (on <= 0) return 0;
    const host = army.find((u) => u.id === 'caoArmy'), pose = poseAt(host.keys, t), r = (pose.a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const gone = walkedAt(host.walked, t);
    for (let i = 0; i < 28; i++) {
      // Carriers walk from the column's head to where the mud begins, drop the bundle, and come back for another.
      const u = (gone * 0.05 + i / 28 + clock * 0.012) % 1, along = -pose.w / 2 + 6 - u * 16, side = ((i % 4) - 1.5) * 0.8;
      men.add(pose.x + along * c - side * s, -0.05, pose.z + along * s + side * c, i * 1.37, r + Math.PI, 0.78 + (i % 5) * 0.03, 4, 0.6, 0, 0, 0, 0, 0, (i * 0.37) % 1, CARRY, clock * 4 + i * 2);
    }
    for (let i = 0; i < 5; i++) {
      // A led horse, in to the knee, and the man hauling on its halter.
      const along = -pose.w * 0.3 + i * pose.w * 0.16, side = (i % 2 ? 1 : -1) * 1.7, x = pose.x + along * c - side * s, z = pose.z + along * s + side * c, step = gone * 2 + i * 1.9;
      horses.add(x, -0.32, z, i * 2.3, r + Math.PI, 1.2, 7, 0.45, 0, 0, 0, 0, 0, (i * 0.29 + 0.1) % 1, 1, step);
      men.add(x - c * 1.25, -0.08, z - s * 1.25, i * 3.1, r + Math.PI, 0.86, 4, 0.5, 0, 0, 0, 0, 0, (i * 0.43) % 1, HAUL, step * 1.3);
    }
    for (let i = 0; i < 16; i++) {
      // Those who can go no further: lying, or standing bent beside the road.
      const [x, z] = ROAD.at(24 - i * 3.3, (i % 2 ? 1 : -1) * (2.4 + (i % 3) * 0.7));
      if (z > pose.z + 14) continue;
      men.add(x, 0, z, i * 3, i * 2.3, 0.84, 4, 0, 0, i % 4 === 3 ? 0 : 1, 0, 0, 0, (i * 0.61) % 1, i % 4 === 3 ? STAND : LIE, 0);
    }
    for (let i = 0; i < 9; i++) {
      // Crows: most wheel over the tail of the column, a few are down among the fallen.
      const down = i > 5, a = clock * (0.5 + i * 0.05) + i * 1.9, [cx, cz] = ROAD.at(down ? 14 - i * 2.9 : 8, down ? 3 + (i % 2) : 0), rad = 4 + i * 1.3;
      if (down) crows.add(cx, 0.1, cz, i, i * 2, 0.45, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      else crows.add(cx + Math.cos(a) * rad, 4.5 + i * 0.8 + Math.sin(a * 0.7) * 0.6, cz + Math.sin(a) * rad, i, a + Math.PI / 2, 0.6, 9, 1, 0, 0.35, 0, 0, 0, 0, 0, 0);
    }
    for (let i = 0; i < 44; i++) {
      const fall = (clock * 1.3 + i * 0.618) % 1, x = st.eye[0] - 14 + ((i * 7.31) % 28), z = st.eye[2] - 4 - ((i * 3.77) % 22);
      puff(x, 8 - fall * 8, z, 1, 0, on * 0.3, RAIN);
    }
    // Mist in layers: low bands that drift, thicker the further up the road.
    for (let i = 0; i < 12; i++) { const [x, z] = ROAD.at(-30 + i * 6.5 + Math.sin(clock * 0.07 + i) * 2, ((i * 5) % 9) * 5 - 20); puff(x, 0.9 + (i % 3) * 0.5, z, 17 + (i % 4) * 4, i * 3, on * (0.3 + (i % 3) * 0.08), MIST, 0.2); }
    return on;
  }

  return function compose(t, clock, eye) {
    soften.count = 0; soften.lights = 0; sums.fill(0);
    st.t = t; st.clock = clock; st.eye = eye; st.mode = lesson.mode; st.wind = st.mode === 'wind' ? [-WIND[0], -WIND[1]] : WIND;
    const { mode, wind } = st;
    for (const s of Object.values(sets)) s.n = 0;
    const duel = ramp(t, 15, 3.5) * (1 - ramp(t, 26, 3.5)); st.duel = duel;
    land.add(0, 0, 0, 0, 0, 1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    tentsAndFolk();
    // The wind, drawn: pale streaks crossing the river the way it blows, while it matters.
    const gust = ramp(t, 30, 5) * (1 - ramp(t, 76, 6));
    if (gust > 0) for (let i = 0; i < 18; i++) {
      const u = (clock * 0.16 + i * 0.618) % 1, x = -46 + ((i * 29.3) % 92), z = -wind[1] * 24 - 2, y = 1.5 + (i % 5) * 0.9;
      for (let k = 0; k < 4; k++) { const v = u - k * 0.012; if (v > 0) puff(x + wind[0] * v * 48, y, z + wind[1] * v * 48, 0.3 - k * 0.04, 1, gust * Math.sin(Math.PI * v) * (0.5 - k * 0.08), GLOW); }
    }
    for (const unit of army) if (unit.kind === 'warship' || unit.kind === 'fireship') fleets(unit, st, all); else troops(unit);
    // The first clash: arrows cross between the ships that have met, as short streaks of light, and haze hides the rest.
    if (duel > 0) {
      for (let i = 0; i < 30; i++) {
        const u = (t * 0.6 + i * 0.137) % 1, way = i % 2 ? 1 : -1, x0 = ((i * 7.93) % 9) - 4.5 - way * 5.5;
        for (let k = 0; k < 4; k++) { const v = u - k * 0.014; if (v > 0) puff(x0 + way * 11 * v, 0.9 + Math.sin(v * Math.PI) * 1.7, ((i * 3.1) % 7) - 3.5, 0.2 - k * 0.035, 1, duel * Math.sin(v * Math.PI) * (1 - k * 0.22), GLOW); }
      }
      for (let i = 0; i < 12; i++) { const a = i * 0.524 + 0.2, x = Math.cos(a) * 10.5 + Math.sin(clock * 0.1 + i), z = Math.sin(a) * 10; if (st.near(x, z) > 7) puff(x, 1.5, z, 13, i * 2.1, duel * 0.6, MIST, 0.36); }
    }
    // Lanterns of the allied camp at the foot of the cliff (the cliff's own shader shows their light on the rock).
    if (t < 86) for (let j = 0; j < 10; j++) { const x = -5 + j * 6; puff(x, 1, RIVER.mid(x) + RIVER.half + 2.2, 0.8, 1, 0.85, GLOW); }
    // Where the fire ships strike, a burst of light.
    const strike = mode === 'wind' ? 0 : ramp(t, 62.5, 1.2) * (1 - ramp(t, 64, 4));
    if (strike > 0) for (let i = 0; i < 5; i++) { const x = -30 + i * 12; puff(x, 2, -9, 14 * strike, 0, 0.5 * strike, GLOW); kindle(x, -9, strike * 1.6); }
    // One great bank of smoke rolls north-west off the burning fleet and across the moon.
    const pall = ramp(t, 63, 6) * (1 - ramp(t, 82, 7)) * (mode === 'wind' ? 0 : mode ? 0.3 : 1);
    if (pall > 0) for (let i = 0; i < 22; i++) {
      const age = (i / 22 + clock * 0.02) % 1, x0 = -46 + ((i * 37) % 92);
      puff(x0 + wind[0] * age * 70, 7 + age * 22 + (i % 3) * 3, -16 + wind[1] * age * 60, 16 + age * 26, i * 1.7, pall * 0.7 * Math.sin(Math.PI * age), SMOKE);
    }
    // Mist on the river, moving with the night air; ash in the air once the fire has passed.
    for (let i = 0; i < 20; i++) {
      const x = -90 + ((i * 23 + clock * 0.7) % 180);
      puff(x, 0.7, RIVER.mid(x) + Math.sin(i * 5.3) * 12, 15 + (i % 4) * 5, i, 0.5, MIST, 0.16);
    }
    const ash = ramp(t, 66, 10) * (1 - ramp(t, 90, 8));
    if (ash > 0) for (let i = 0; i < 36; i++) {
      const age = (clock * (0.03 + (i % 7) * 0.006) + i * 0.618) % 1;
      puff(-50 + ((i * 47.7) % 100) + wind[0] * age * 30, 0.6 + age * 16, 6 + Math.sin(i * 1.7) * 14 + wind[1] * age * 30, 0.16, 0, ash * Math.sin(Math.PI * age) * 0.8, GLOW);
    }
    const dawn = road();
    let blaze = 0;
    for (let i = 0; i < LIGHTS; i++) {
      const w = sums[i * 3 + 2];
      const on = w > 0.02, o = i * 4;
      lights[o] = on ? sums[i * 3] / w : 0; lights[o + 1] = on ? 2 : 0; lights[o + 2] = on ? sums[i * 3 + 1] / w : 0; lights[o + 3] = on ? Math.min(2.6, Math.sqrt(w) * 0.85) * (1 - 0.85 * ramp(t, 83, 7)) : 0;
      blaze += w;
    }
    // The moon stands low downstream on the first night and has gone round to the north by the night of the fire.
    const round = ramp(t, 9.5, 4), az = -0.1 - 1.053 * round;
    moon[0] = Math.cos(az) * 0.996; moon[1] = 0.102 - 0.016 * round; moon[2] = Math.sin(az) * 0.996;
    return { blaze: Math.min(1, blaze / 30), dawn: ramp(t, 83, 7.5) * (mode ? 0 : 1), wind, rain: dawn, moon };
  };
}
