// Where every little drawing stands in the print, and which pose it is in, worked out from battle time alone, so the slider
// runs it backwards too. A man's stride is tied to the ground his unit covers; what he does follows from the unit's speed,
// its disorder and the battle's own FIRES. Nothing here is a new claim about the history.
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { pathTable, pathAt } from '../ayacucho/drill.js';
import { HALF, heightAt } from './land.js';
import { FIRES, DURATION } from './battle.js';
import { DRAW, MEN, POSE, SMOKES } from './paint.js';

export const FLOATS = 12;
// One full stride (two paces) of a man and of a horse, in field units, for figures drawn as tall as these are.
const STRIDE = { foot: 1.5, horse: 2.6 };
const LAGS = [0, 0.14, 0.3, 0.5];         // seconds behind the unit: how a line gets ragged as it moves
const HIT = 0.32, DROP = 0.3;             // seconds a man is thrown back, then goes down
const DRILL = 5.2;                        // seconds to load and fire once
const WIND = [0.42, -0.13];               // which way all the smoke drifts, field units a second

const thick = (f) => (f.big ? Math.ceil(f.n * 1.7) : f.n); // cannon smoke is drawn denser than FIRES asks, so that a bank of it builds on the ridge

export function buildFigures(army) {
  const count = army.reduce((n, u) => n + u.figures.length, 0), spot = [0, 0];
  const troops = new Float32Array(count * FLOATS), dabs = new Float32Array(count * FLOATS);
  const PUFFS = FIRES.reduce((n, f) => n + thick(f) * 2, 0) + count, smoke = new Float32Array(PUFFS * FLOATS);
  const put = (data, n, x, y, z, size, cell, sx, sy, foot, r, g, b, a) => { const o = n * FLOATS; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = size; data[o + 4] = cell; data[o + 5] = sx; data[o + 6] = sy; data[o + 7] = foot; data[o + 8] = r; data[o + 9] = g; data[o + 10] = b; data[o + 11] = a; };
  const SIDE = { union: [0.16, 0.36, 0.72], confederate: [0.74, 0.2, 0.13] };
  const scatter = FIRES.map((f, i) => { const rand = rng(500 + i); return Array.from({ length: thick(f) * 9 }, () => [rand(), rand(), rand(), rand()]); });
  const paths = army.map((u) => pathTable(u.keys, DURATION)), away = (p) => Math.abs(p.z) > 200;

  // Big smoke comes from the guns that stand where it rises, so each of them flashes and rolls back as it makes its puff.
  const shots = new Map(), battery = FIRES.map((f) => {
    if (!f.big) return null;
    const c = Math.cos((f.a * Math.PI) / 180), s = Math.sin((f.a * Math.PI) / 180), list = [];
    for (const u of army) if (u.kind === 'gun') { const pose = poseAt(u.keys, (f.from + f.to) / 2); if (!away(pose)) u.figures.forEach((g, i) => { place(pose, g.u, g.v, spot); const dx = spot[0] - f.x, dz = spot[1] - f.z; if (Math.abs(dx * c + dz * s) < f.w / 2 + 1.5 && Math.abs(dx * s - dz * c) < 3) { const gun = { x: spot[0], z: spot[1], key: `${u.id}${i}` }; list.push(gun); shots.set(gun.key, 99); } }); }
    return list.length ? list : null;
  });
  const flashes = [];

  function men(t, clock, camYaw) {
    let n = 0, m = 0;
    army.forEach((unit, ui) => {
      const pose = poseAt(unit.keys, t);
      if (pose.z > 200) return;
      const soon = poseAt(unit.keys, t + 0.35), before = poseAt(unit.keys, t - 0.35), jump = away(soon) || away(before);
      const vx = jump ? 0 : soon.x - before.x, vz = jump ? 0 : soon.z - before.z, speed = Math.hypot(vx, vz), moving = speed > 0.3, foot = unit.kind === 'foot';
      const facing = (pose.a * Math.PI) / 180, forward = vx * Math.sin(facing) - vz * Math.cos(facing) > -0.1 * speed, wild = foot && pose.wild > 0.12;
      const firing = wild && !moving, charging = wild && moving && forward && pose.wild > 0.25, row = unit.side === 'union' ? 0 : 1, side = SIDE[unit.side], middle = Math.floor(unit.figures.length / 2);
      const late = moving ? LAGS.map((lag) => { const p = poseAt(unit.keys, t - lag); return away(p) ? pose : p; }) : null, gone = pathAt(paths[ui], t), stride = STRIDE[unit.kind] || 1;
      // Which way a drawing should look, seen from the camera: 0 away, 90 right, 180 towards us, 270 left.
      const way = moving ? Math.atan2(vx, -vz) : facing, seen = ((((way + camYaw) * 180) / Math.PI) % 360 + 360) % 360;
      unit.figures.forEach((f, i) => {
        const since = t - f.falls, fallen = since >= 0, p = fallen ? poseAt(unit.keys, f.falls) : late ? late[Math.floor(f.phase * 3) % 4] : pose, loose = 0.3 + (moving && !fallen ? 0.35 : 0.1) + p.wild * 1.5;
        place(p, f.u, f.v, spot);
        let x = spot[0] + f.jx * loose, z = spot[1] + f.jz * loose;
        if (Math.abs(x) > HALF.x - 0.6 || Math.abs(z) > HALF.z - 0.6) return;
        const turn = (seen + f.jx * 30 + 360) % 360, flip = turn > 180 ? -1 : 1, across = turn > 180 ? 360 - turn : turn; // 0 away .. 180 towards
        if (fallen) {
          // Stopped, thrown back, down on the ground with a little give, then still.
          const cell = since < HIT ? POSE.hit : since < HIT + DROP ? POSE.drop : POSE.down, lying = Math.max(0, since - HIT - DROP), give = cell === POSE.down ? 1 - 0.16 * Math.exp(-lying * 7) : 1, pale = 0.78 + 0.22 * Math.exp(-lying * 1.6), size = cell === POSE.down ? 1.25 : 1.6;
          put(troops, n++, x, heightAt(x, z) + 0.02, z, size, row * MEN + cell, f.phase > 3 ? 1 : -1, give, cell === POSE.down ? 0.1 : 0.06, pale, pale, pale * 0.97, 1);
          return;
        }
        const step = (((gone / stride + f.jx * 0.35 + f.phase * 0.03) % 1) + 1) % 1; let cell, size = 1.6, base = 0.06, lift = 0;
        if (unit.kind === 'gun') {
          const age = shots.get(`${unit.id}${i}`) ?? 99, back = Math.min(1, age / 0.07) * Math.exp(-age * 1.7) * 0.75;
          x -= Math.sin(facing) * back; z += Math.cos(facing) * back; lift = Math.max(0, Math.sin(Math.min(1, age / 0.22) * Math.PI)) * 0.10; cell = across > 45 && across < 135 ? DRAW.gun : DRAW.gunToward; size = 1.9; base = 0.08;
        } else if (unit.kind === 'horse') { cell = DRAW.horse + row * 8 + (across < 40 ? 6 + (moving && step > 0.5 ? 1 : 0) : across > 140 ? 4 + (moving && step > 0.5 ? 1 : 0) : moving ? Math.floor(step * 4) : 0); size = 1.9; }
        else if (i === middle || (unit.figures.length > 45 && i === middle >> 1)) { cell = DRAW.colours + row * 4 + Math.floor((moving ? step : (clock * 0.45 + f.luck) % 1) * 4); size = 2.1; }
        else if (firing) {
          // Each man on his own beat: load, ram, bring it up, fire. The front of the line kneels.
          const beat = ((t / DRILL + f.luck * 3.7 + f.u * 0.8) % 1 + 1) % 1, kneel = f.v < 0.5, aim = beat > 0.62;
          if (across < 28) cell = row * MEN + POSE.away; else if (across > 152) cell = row * MEN + POSE.toward;
          else cell = row * MEN + (aim ? (kneel ? POSE.kneel : POSE.fire) : kneel ? POSE.kneelLoad : beat % 0.2 < 0.1 ? POSE.ram : POSE.load);
          if (aim && beat > 0.84 && beat < 0.875) { const s = Math.sin(facing), c = Math.cos(facing); flashes.push(x + s * 1.0, heightAt(x, z) + (kneel ? 0.75 : 1.0), z - c * 1.0); }
        } else {
          const pair = step > 0.5 ? 1 : 0, still = moving ? 0 : 1;
          if (across < 32) cell = POSE.away + (still ? 0 : pair); else if (across > 148) cell = POSE.toward + (still ? 0 : pair); else cell = still ? POSE.march + 2 : charging ? POSE.charge + Math.floor(step * 4) : POSE.march + Math.floor(step * 8);
          cell += row * MEN;
        }
        const y = heightAt(x, z) + lift, tone = 0.88 + f.luck * 0.2, tall = 0.92 + f.jz * 0.14 + f.luck * 0.08;
        put(troops, n++, x, y, z, size * tall, cell, flip, 1, base, tone, tone, tone, 1);
        put(dabs, m++, x, y + 0.05, z, foot ? 1.15 : 1.9, DRAW.dab, 1, 0.8, 0.5, side[0], side[1], side[2], 0.5);
      });
    });
    return [n, m];
  }

  const list = [];
  function fire(t, eye) {
    list.length = 0; for (const key of shots.keys()) shots.set(key, 99);
    FIRES.forEach((f, fi) => {
      if (t < f.from || t > f.to + 11) return;
      const life = f.big ? 8 : 6, c = Math.cos((f.a * Math.PI) / 180), s = Math.sin((f.a * Math.PI) / 180), guns = battery[fi];
      for (let k = 0, all = thick(f); k < all; k++) {
        const clock = t / life + k / all + scatter[fi][k][3] * 0.4, round = Math.floor(clock), age = (clock - round) * life, born = t - age;
        if (born < f.from || born > f.to) continue;
        const [a, b, d, e] = scatter[fi][(k + round * 7) % scatter[fi].length], u = (a - 0.5) * f.w, out = f.big ? 1.1 : 0.7, gun = guns && guns[(k + round * 3) % guns.length];
        const x = gun ? gun.x + s * out : f.x + u * c + s * (out + b * 0.8), z = gun ? gun.z - c * out : f.z + u * s - c * (out + b * 0.8);
        if (gun) shots.set(gun.key, Math.min(shots.get(gun.key), age));
        if (age < 0.16) list.push([x, heightAt(x, z) + (f.big ? 0.6 : 0.8), z, f.big ? 1.6 : 0.8, DRAW.flash, 1, 1]);
        // It jumps out of the muzzle, spreads, flattens, and then only the wind moves it.
        const grow = 1 - Math.exp(-age * 1.5), old = age / life, size = (f.big ? 1.2 + 3.3 * grow + old * 2.2 : 0.7 + 1.7 * grow + old * 1.6) * (0.8 + d * 0.5), gx = x + WIND[0] * age + s * grow * (f.big ? 1.3 : 0.7), gz = z + WIND[1] * age - c * grow * (f.big ? 1.3 : 0.7);
        list.push([gx, heightAt(x, z) + 0.5 + grow * (f.big ? 0.8 : 0.5) + old * 0.7, gz, size, DRAW.smoke + Math.floor(e * SMOKES), Math.min(1, age * 7) * smooth(Math.min(1, (1 - old) / 0.7)) * (f.big ? 0.86 : 0.74), 0.78 - old * 0.2]);
      }
    });
    const far = (p) => (p[0] - eye[0]) ** 2 + (p[1] - eye[1]) ** 2 + (p[2] - eye[2]) ** 2;
    list.sort((p, q) => far(q) - far(p));
    let n = 0; for (const [x, y, z, size, cell, a, sy] of list) put(smoke, n++, x, y, z, size, cell, 1, sy, 0.5, 1, 1, 1, a);
    // The muzzles of the muskets, from the men as they were drawn last.
    for (let i = 0; i < flashes.length && n < PUFFS; i += 3) put(smoke, n++, flashes[i], flashes[i + 1], flashes[i + 2], 0.55, DRAW.flash, 1, 1, 0.5, 1, 1, 1, 1);
    flashes.length = 0;
    return n;
  }
  return { count, troops, dabs, smoke, men, fire, PUFFS };
}
