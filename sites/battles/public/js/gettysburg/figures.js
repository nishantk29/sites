// What every man in the print is doing, worked out from battle time, so the slider runs it backwards too. No drawing here.
// A stride is the ground his unit has covered; whether he marches, climbs, kneels, loads, aims, runs or falls follows from the
// unit's speed, its disorder, the battle's own FIRES and the time `falls` gives him. Nothing here is a new claim about the history:
// officers, colour bearers and drummers are among a unit's own figures; gun crews, limbers and led horses are dressing.
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { pathTable, pathAt } from '../ayacucho/drill.js';
import { HALF, heightAt } from './land.js';
import { FIRES, DURATION } from './battle.js';
import { DRAW, SMOKES } from './paint.js';

export const FLOATS = 12, REC = 16;       // numbers in one drawing from the sheet, and in one jointed figure
export const SIZE = 0.85;                 // a man's height in field units: far larger than life, or a division would be a hair-line
export const STRIDE = { foot: 1.15, horse: 2.3 }; // one full stride (two paces), for figures as tall as these
export const KINDS = ['union-rank', 'union-officer', 'union-drum', 'union-flag', 'union-far', 'union-rider', 'union-crew',
  'confederate-rank', 'confederate-officer', 'confederate-drum', 'confederate-flag', 'confederate-far', 'confederate-rider', 'confederate-crew', 'horse', 'gun', 'limber', 'wagon'];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const LAGS = [0, 0.14, 0.3, 0.5];         // seconds behind the unit: how a line gets ragged as it moves
const DRILL = 5.2, HELD = 9;              // seconds of battle to load and fire once; and of the reader's own clock while a step is held
const WIND = [0.42, -0.13];               // which way all the smoke drifts, field units a second
const NEAR = 46, MOST = 520;              // how far the full model is drawn, and how many at once
const rad = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const thick = (f) => (f.big ? Math.ceil(f.n * 1.7) : f.n);

/** Is this line standing where the battle says shots were being fired just now? */
export function underFire(pose, t) {
  for (const f of FIRES) {
    if (t < f.from || t > f.to) continue;
    const c = Math.cos(f.a * rad), s = Math.sin(f.a * rad), dx = pose.x - f.x, dz = pose.z - f.z, turn = Math.cos((pose.a - f.a) * rad);
    if (turn > 0.3 && Math.abs(dx * c + dz * s) < f.w / 2 + pose.w / 2 && Math.abs(dx * s - dz * c) < 5) return true;
  }
  return false;
}

export function buildFigures(army, scenery = []) {
  const count = army.reduce((n, u) => n + u.figures.length, 0), spot = [0, 0];
  const room = (k) => (/rank|far/.test(k) ? count : /gun|limber/.test(k) ? 80 : 420);
  const lists = KINDS.map((k) => new Float32Array(room(k) * REC)), fill = new Int32Array(KINDS.length);
  const PUFFS = FIRES.reduce((n, f) => n + thick(f) * 2, 0) + count * 2, smoke = new Float32Array(PUFFS * FLOATS);
  const put = (kind, x, y, z, size, head, step, gait, lean, aim, ram, kneel, fell, luck, fade, carry, kick) => {
    const data = lists[kind]; if (fill[kind] * REC >= data.length) return; const o = fill[kind]++ * REC;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = size; data[o + 4] = head; data[o + 5] = step; data[o + 6] = gait; data[o + 7] = lean;
    data[o + 8] = aim; data[o + 9] = ram; data[o + 10] = kneel; data[o + 11] = fell; data[o + 12] = luck; data[o + 13] = fade; data[o + 14] = carry; data[o + 15] = kick;
  };
  const scatter = FIRES.map((f, i) => { const rand = rng(500 + i); return Array.from({ length: thick(f) * 9 }, () => [rand(), rand(), rand(), rand()]); });
  const paths = army.map((u) => pathTable(u.keys, DURATION)), away = (p) => Math.abs(p.z) > 200;
  // Where each man lies once he has fallen is fixed the moment he falls.
  const graves = army.map((u) => u.figures.map((f) => { if (!(f.falls < Infinity)) return null; const p = poseAt(u.keys, f.falls); place(p, f.u, f.v, spot); const loose = 0.25 + p.wild * 0.9; return [spot[0] + f.jx * loose, spot[1] + f.jz * loose, p.a * rad + (f.luck - 0.5) * 1.6]; }));

  // Big smoke comes from the guns that stand where it rises, so each of them flashes and rolls back as it makes its puff.
  const shots = new Map(), battery = FIRES.map((f) => {
    if (!f.big) return null;
    const c = Math.cos(f.a * rad), s = Math.sin(f.a * rad), list = [];
    for (const u of army) if (u.kind === 'gun') { const pose = poseAt(u.keys, (f.from + f.to) / 2); if (!away(pose)) u.figures.forEach((g, i) => { place(pose, g.u, g.v, spot); const dx = spot[0] - f.x, dz = spot[1] - f.z; if (Math.abs(dx * c + dz * s) < f.w / 2 + 1.5 && Math.abs(dx * s - dz * c) < 3) { const gun = { x: spot[0], z: spot[1], key: `${u.id}${i}` }; list.push(gun); shots.set(gun.key, 99); } }); }
    return list.length ? list : null;
  });
  const muzzles = []; // x, y, z, seconds since the shot, luck

  /** Fills the lists for this moment. `trace`, when given, collects one line a figure for the tests. */
  function men(t, clock, eye = [0, 60, 60], trace) {
    fill.fill(0); muzzles.length = 0; let near = 0;
    const high = clamp(eye[1] / 20, 1, 3.2); // from far above, men are drawn larger still, so a line reads as a line
    army.forEach((unit, ui) => {
      const pose = poseAt(unit.keys, t);
      if (away(pose)) return;
      const soon = poseAt(unit.keys, t + 0.35), before = poseAt(unit.keys, t - 0.35), jump = away(soon) || away(before);
      const vx = jump ? 0 : soon.x - before.x, vz = jump ? 0 : soon.z - before.z, speed = Math.hypot(vx, vz), moving = speed > 0.3, side = unit.side;
      const facing = pose.a * rad, forward = vx * Math.sin(facing) - vz * Math.cos(facing) > -0.1 * speed, wild = pose.wild > 0.12, gunKind = unit.kind === 'gun', mounted = unit.kind === 'horse' && moving;
      const firing = !moving && !gunKind && (wild || underFire(pose, t)), charging = wild && moving && forward && pose.wild > 0.25, routed = moving && !forward && pose.wild > 0.5;
      const late = moving ? LAGS.map((lag) => { const p = poseAt(unit.keys, t - lag); return away(p) ? pose : p; }) : null, gone = pathAt(paths[ui], t);
      const way = moving ? Math.atan2(vx, -vz) : facing, middle = unit.figures.length >> 1, big = unit.figures.length > 45, deep = unit.figures.some((f) => f.v < 0.45);
      const pace = moving ? clamp(speed / 1.1, 0.85, charging || routed ? 1.5 : 1.15) : 0, stride = STRIDE[mounted ? 'horse' : 'foot'];
      unit.figures.forEach((f, i) => {
        const since = t - f.falls, fallen = since >= 0, luck = f.luck;
        let x, z, head = way + f.jx * 0.25;
        if (fallen) { [x, z, head] = graves[ui][i]; }
        else { const p = late ? late[Math.floor(f.phase * 3) % 4] : pose, loose = 0.22 + (moving ? 0.2 : 0.05) + p.wild * 0.9; place(p, f.u, f.v, spot); x = spot[0] + f.jx * loose; z = spot[1] + f.jz * loose; }
        if (Math.abs(x) > HALF.x - 0.6 || Math.abs(z) > HALF.z - 0.6) return;
        const y = heightAt(x, z), dx = x - eye[0], dy = y - eye[1], dz = z - eye[2], d = Math.hypot(dx, dy, dz), full = d < NEAR && near < MOST, size = SIZE * (0.94 + f.jz * 0.12 + luck * 0.08);
        if (gunKind) {
          const age = shots.get(`${unit.id}${i}`) ?? 99, back = Math.min(1, age / 0.07) * Math.exp(-age * 1.7) * 0.5, sn = Math.sin(facing), cs = Math.cos(facing);
          put(K.gun, x, y, z, SIZE * 1.15 * (full ? 1 : high), facing, back, 0, 0, 0, 0, 0, 0, luck, 0, 0, 0);
          put(K.limber, x - sn * 2.6, heightAt(x - sn * 2.6, z + cs * 2.6), z + cs * 2.6, SIZE * 1.15, facing + Math.PI, 0, 0, 0, 0, 0, 0, 0, luck, 0, 0, 0);
          if (d < 70) {
            for (const dxh of [-0.3, 0.3]) { const hx = x - sn * 4 + cs * dxh, hz = z + cs * 4 + sn * dxh; put(K.horse, hx, heightAt(hx, hz), hz, SIZE, facing + Math.PI, 0, 0, 0, 0, 0, 0, 0, (luck + dxh + 1) % 1, 0, 0, 0); }
            // The crew: one rams, one stands to the vent, two bring the next round up. They stand clear when she fires.
            const busy = age > 1.2 && age < 6 ? 1 : 0, crew = `${side}-crew`;
            [[-0.34, -0.35, 1], [0.34, 0.1, 0], [-0.5, 0.75, 0], [0.45, 1.3, 0]].forEach(([a, b, rams], k) => { const cx = x + cs * a - sn * b, cz = z + sn * a + cs * b; put(K[crew], cx, heightAt(cx, cz), cz, size, facing + (rams ? (a < 0 ? 1.2 : -1.2) * busy : (k - 1.5) * 0.3), 0, 0, 0, 0, rams * busy, 0, 0, (luck * 7 + k * 0.23) % 1, 0, 0, 0); });
          }
          return;
        }
        if (mounted && !fallen) { put(K[`${side}-rider`], x, y, z, SIZE * (full ? 1 : high), head, (gone / stride + f.jx * 0.35) * 2 * Math.PI, clamp(speed / 1.4, 0.9, 1.5), 0, 0, 0, 0, 0, luck, 0, 0, 0); if (trace) trace.push({ id: unit.id, i, x, z, step: gone / stride, gait: pace, aim: 0, ram: 0, fell: 0 }); return; }
        let step = 0, gait = 0, lean = 0, aim = 0, ram = 0, kneel = 0, fell = 0, carry = 0, kick = 0, role = big && i === middle >> 1 ? 'flag' : i === middle ? 'flag' : i % 23 === 7 ? 'officer' : i % 29 === 11 ? 'drum' : 'rank';
        if (unit.kind === 'horse' && role !== 'rank') role = 'rank';
        if (fallen) fell = smooth(Math.min(1, since / 0.6));
        else if (unit.kind === 'horse' && i % 4 === 3) {
          // Every fourth trooper holds the horses behind the line.
          const sn = Math.sin(facing), cs = Math.cos(facing); x -= sn * 2.4; z += cs * 2.4; head = facing + 0.4;
          if (d < 70) for (const k of [-1, 1]) { const hx = x + cs * 0.55 * k - sn * 0.5, hz = z + sn * 0.55 * k + cs * 0.5; put(K.horse, hx, heightAt(hx, hz), hz, SIZE, facing + Math.PI + k * 0.3, 0, 0, 0, 0, 0, 0, 0, (luck + k * 0.31 + 1) % 1, 0, 0, 0); }
        } else if (moving) {
          step = (gone / stride + f.jx * 0.35 + f.phase * 0.03) * 2 * Math.PI; gait = pace; carry = charging || routed ? 1 : 0;
          const ahead = heightAt(x + Math.sin(way) * 0.8, z - Math.cos(way) * 0.8) - y; lean = clamp(ahead * 0.55, 0, 0.4) + (charging ? 0.14 : 0);
        } else if (firing && role === 'rank') {
          // Each man on his own beat: load, ram, bring it up, fire. The front rank kneels.
          const beat = (((t / DRILL + clock / HELD + luck * 3.7 + f.u * 0.8) % 1) + 1) % 1; kneel = deep && f.v < 0.45 ? 1 : 0; head = facing + f.jx * 0.12;
          ram = beat < 0.5 ? 1 : beat < 0.62 ? 1 - (beat - 0.5) / 0.12 : 0; aim = beat < 0.5 ? 0 : beat < 0.62 ? (beat - 0.5) / 0.12 : beat < 0.9 ? 1 : 1 - (beat - 0.9) / 0.1;
          const shot = (beat - 0.84 + 1) % 1; kick = Math.max(0, 1 - shot / 0.05) * (shot < 0.05 ? 1 : 0);
          if (shot < 0.5) { const sn = Math.sin(head), cs = Math.cos(head), up = kneel ? 0.5 : 0.69; muzzles.push(x + sn * 0.75, y + up, z - cs * 0.75, shot * 6.5, luck); }
        } else if (firing && role === 'officer') aim = 1;
        else head = facing + f.jx * 0.3;
        const fade = fallen ? smooth(Math.min(1, (since - 0.5) / 1.5)) : 0;
        if (full) { near++; put(K[`${side}-${role}`], x, y, z, size, head, step, gait, lean, aim, ram, kneel, fell, luck, fade, carry, kick); }
        else put(K[`${side}-far`], x, y, z, size * (fallen ? 1 : high), head, step, gait, lean, aim, ram, kneel, fell, luck, fade, carry, kick);
        if (trace) trace.push({ id: unit.id, i, x, z, step: step / (2 * Math.PI), gait, aim, ram, fell, kneel });
      });
    });
    for (const [kind, x, z, a, luck] of scenery) put(K[kind], x, heightAt(x, z), z, SIZE * (kind === 'wagon' ? 1.2 : 1), a, 0, 0, 0, 0, 0, 0, 0, luck, 0, 0, 0);
    return fill;
  }

  const list = [];
  function fire(t, clock, eye) {
    list.length = 0; for (const key of shots.keys()) shots.set(key, 99);
    const tt = t + clock * 0.55; // smoke goes on rolling while the reader holds a step
    FIRES.forEach((f, fi) => {
      if (t < f.from || t > f.to + 11) return;
      const life = f.big ? 8 : 6, c = Math.cos(f.a * rad), s = Math.sin(f.a * rad), guns = battery[fi];
      for (let k = 0, all = thick(f); k < all; k++) {
        const turn = tt / life + k / all + scatter[fi][k][3] * 0.4, round = Math.floor(turn), age = (turn - round) * life, born = t - age;
        if (born < f.from || born > f.to) continue;
        const [a, b, d, e] = scatter[fi][(k + round * 7) % scatter[fi].length], u = (a - 0.5) * f.w, out = f.big ? 0.9 : 0.6, gun = guns && guns[(k + round * 3) % guns.length];
        const x = gun ? gun.x + s * out : f.x + u * c + s * (out + b * 0.8), z = gun ? gun.z - c * out : f.z + u * s - c * (out + b * 0.8);
        if (gun) shots.set(gun.key, Math.min(shots.get(gun.key), age));
        if (age < 0.16 && f.big) list.push([x, heightAt(x, z) + 0.55, z, 1.3, DRAW.flash, 1, 1]);
        // It jumps out of the muzzle, spreads, flattens, and then only the wind moves it.
        const grow = 1 - Math.exp(-age * 1.5), old = age / life, size = (f.big ? 1 + 2.6 * grow + old * 2.4 : 0.5 + 1.2 * grow + old * 1.6) * (0.8 + d * 0.5), gx = x + WIND[0] * age + s * grow * (f.big ? 1.3 : 0.7), gz = z + WIND[1] * age - c * grow * (f.big ? 1.3 : 0.7);
        list.push([gx, heightAt(x, z) + 0.4 + grow * (f.big ? 0.7 : 0.35) + old * 0.9, gz, size, DRAW.smoke + Math.floor(e * SMOKES), Math.min(1, age * 7) * smooth(Math.min(1, (1 - old) / 0.7)) * (f.big ? 0.86 : 0.7), 0.78 - old * 0.2]);
      }
    });
    // Each musket's own puff, from the men as they were last drawn: out of the muzzle, then hanging in front of the line.
    for (let i = 0; i < muzzles.length; i += 5) {
      const age = muzzles[i + 3], grow = 1 - Math.exp(-age * 2.2);
      if (age < 0.12) list.push([muzzles[i], muzzles[i + 1], muzzles[i + 2], 0.42, DRAW.flash, 1, 1]);
      list.push([muzzles[i] + WIND[0] * age, muzzles[i + 1] + grow * 0.3, muzzles[i + 2] + WIND[1] * age, 0.25 + grow * 1.0, DRAW.smoke + Math.floor(muzzles[i + 4] * SMOKES), Math.min(1, age * 9) * (1 - age / 3.3) * 0.62, 0.8]);
    }
    const far = (p) => (p[0] - eye[0]) ** 2 + (p[1] - eye[1]) ** 2 + (p[2] - eye[2]) ** 2;
    list.sort((p, q) => far(q) - far(p));
    let n = 0; for (const [x, y, z, size, cell, a, sy] of list) { if (n >= PUFFS) break; const o = n++ * FLOATS; smoke[o] = x; smoke[o + 1] = y; smoke[o + 2] = z; smoke[o + 3] = size; smoke[o + 4] = cell; smoke[o + 5] = 1; smoke[o + 6] = sy; smoke[o + 7] = 0.5; smoke[o + 8] = smoke[o + 9] = smoke[o + 10] = 1; smoke[o + 11] = a; }
    return n;
  }
  return { count, lists, smoke, men, fire, PUFFS };
}
