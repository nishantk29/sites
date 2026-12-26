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
  'confederate-rank', 'confederate-officer', 'confederate-drum', 'confederate-flag', 'confederate-far', 'confederate-rider', 'confederate-crew', 'horse', 'gun', 'limber', 'wagon', 'cow', 'townsman', 'townswoman',
  ...['union', 'confederate'].flatMap((side) => ['rank', 'officer', 'drum', 'flag'].map((role) => `${side}-${role}-near`)), 'union-rider-near', 'confederate-rider-near', 'horse-near', 'driver', 'confederate-hurt', 'gun-near', 'limber-near']; // the same men and horses, drawn round, for those right in front of the reader
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const LAGS = [0, 0.14, 0.3, 0.5];         // seconds behind the unit: how a line gets ragged as it moves
const DRILL = 5.2, HELD = 9;              // seconds of battle to load and fire once; and of the reader's own clock while a step is held
const WIND = [0.42, -0.13];               // which way all the smoke drifts, field units a second
const NEAR = 24, MOST = 170;              // how far the full model is drawn, and how many at once
const LAP = 2.45, CLOSE = 9.5, FEW = 54, STABLE = 14;              // too near to draw, and how far the round model with a face goes, and how many at once
const REACH = 2.6;                        // how far outside the picture a figure can stand and still have his shadow fall in it
const FILE = 0.4, RANK = 0.34, COMPANY = 8; // closed ranks: a shoulder apart, two deep, companies of eight files with a gap between
const TRAIN = [1.3, -24.6, -41.6, -50.2, -72, -67.7], LEAVES = 158; // the pike west, and when the wagons of wounded start along it
const rad = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const thick = (f) => (f.big ? Math.ceil(f.n * 1.7) : f.n);
const banks = (f) => Math.ceil((f.w * (f.bank ?? 1)) / (f.big ? 1.5 : 1.1));

/** Each man's place in the line: [file, rank, company]. The count is the unit's own; only the spacing is drill. */
export function drill(unit) {
  const all = unit.figures, n = all.length, ranks = 2, files = Math.ceil(n / ranks), groups = Math.max(1, Math.round(files / COMPANY));
  const order = all.map((f, i) => i).sort((a, b) => all[a].u - all[b].u || all[a].v - all[b].v), slots = new Array(n);
  order.forEach((i, k) => { const file = Math.floor(k / ranks); slots[i] = [file, k % ranks, Math.min(groups - 1, Math.floor((file * groups) / files))]; });
  return { slots, files, groups, ranks };
}

/** Is this line standing where the battle says shots were being fired just now? */
export function underFire(pose, t) {
  for (const f of FIRES) {
    if (t < f.from || t > f.to) continue;
    const c = Math.cos(f.a * rad), s = Math.sin(f.a * rad), dx = pose.x - f.x, dz = pose.z - f.z, turn = Math.cos((pose.a - f.a) * rad);
    if (turn > 0.3 && Math.abs(dx * c + dz * s) < f.w / 2 + pose.w / 2 && Math.abs(dx * s - dz * c) < 5) return true;
  }
  return false;
}

// What a unit does is a matter of yes or no: it moves, it fires, it charges. Its men are not switches, so each answer is spread over
// the seconds round it, once for the whole battle: five numbers for every fifth of a second.
const BEAT = 0.2, EASE = 3, away = (p) => Math.abs(p.z) > 200;
function mannerOf(unit) {
  const n = Math.ceil(DURATION / BEAT) + 1, raw = Array.from({ length: 4 }, () => new Float32Array(n)), way = new Float32Array(n), gunKind = unit.kind === 'gun'; let last = null;
  for (let k = 0; k < n; k++) {
    const t = k * BEAT, pose = poseAt(unit.keys, t); if (away(pose)) { way[k] = last ?? pose.a * rad; continue; }
    const soon = poseAt(unit.keys, t + 0.35), before = poseAt(unit.keys, t - 0.35), jump = away(soon) || away(before), vx = jump ? 0 : soon.x - before.x, vz = jump ? 0 : soon.z - before.z, speed = Math.hypot(vx, vz), moving = speed > 0.3;
    const facing = pose.a * rad, forward = vx * Math.sin(facing) - vz * Math.cos(facing) > -0.1 * speed, charging = moving && forward && pose.wild > 0.25, routed = moving && !forward && pose.wild > 0.5;
    raw[0][k] = moving ? 1 : 0; raw[1][k] = !moving && !gunKind && (pose.wild > 0.12 || underFire(pose, t)) ? 1 : 0; raw[2][k] = charging ? 1 : 0; raw[3][k] = charging || routed ? 1 : 0;
    const to = moving ? Math.atan2(vx, -vz) : facing; last = last === null ? to : last + Math.atan2(Math.sin(to - last), Math.cos(to - last)); way[k] = last;
  }
  const spread = (list) => list.map((_, k) => { let sum = 0; for (let q = -EASE; q <= EASE; q++) sum += list[clamp(k + q, 0, n - 1)]; return sum / (2 * EASE + 1); });
  raw[1] = raw[1].map((_, k) => { for (let q = -EASE; q <= EASE; q++) if (!raw[1][clamp(k + q, 0, n - 1)]) return 0; return 1; }); // muskets are down again before anybody steps off
  return [...raw.map(spread), spread(way)];
}
const at5 = (list, t) => { const x = clamp(t / BEAT, 0, list.length - 1), i = Math.floor(x); return list[i] + (list[Math.min(list.length - 1, i + 1)] - list[i]) * (x - i); };

export function buildFigures(army, scenery = []) {
  const count = army.reduce((n, u) => n + u.figures.length, 0), spot = [0, 0];
  const room = (k) => (/near/.test(k) ? FEW + 20 : /rank|far/.test(k) ? count + 40 : /gun|limber|cow|town/.test(k) ? 80 : 420);
  const lists = KINDS.map((k) => new Float32Array(room(k) * REC)), fill = new Int32Array(KINDS.length);
  const PUFFS = FIRES.reduce((n, f) => n + thick(f) * 2 + banks(f) * 2, 0) + count * 2, smoke = new Float32Array(PUFFS * FLOATS);
  // Is any of a figure, or of the shadow beside him, in the picture? `lens` is the camera's matrix for this moment; without one everything counts.
  let lens = null;
  const seen = (x, y, z) => {
    if (!lens) return true;
    const w = lens[3] * x + lens[7] * y + lens[11] * z + lens[15]; if (w < -REACH) return false;
    const cx = lens[0] * x + lens[4] * y + lens[8] * z + lens[12], cy = lens[1] * x + lens[5] * y + lens[9] * z + lens[13];
    return Math.abs(cx) < w + REACH * (1 + Math.hypot(lens[0], lens[4], lens[8])) && Math.abs(cy) < w + REACH * (1 + Math.hypot(lens[1], lens[5], lens[9]));
  };
  const put = (kind, x, y, z, size, head, step, gait, lean, aim, ram, kneel, fell, luck, fade, carry, kick) => {
    const data = lists[kind]; if (fill[kind] * REC >= data.length || !seen(x, y, z)) return; const o = fill[kind]++ * REC;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = size; data[o + 4] = head; data[o + 5] = step; data[o + 6] = gait; data[o + 7] = lean;
    data[o + 8] = aim; data[o + 9] = ram; data[o + 10] = kneel; data[o + 11] = fell; data[o + 12] = luck; data[o + 13] = fade; data[o + 14] = carry; data[o + 15] = kick;
  };
  const HORSES = { [K.horse]: K['horse-near'], [K['union-rider']]: K['union-rider-near'], [K['confederate-rider']]: K['confederate-rider-near'] };
  // A horse goes in with the round ones when it is close; `from` is the reader's eye for this moment.
  const from = [0, 0, 0], ride = (kind, x, y, z, ...rest) => { const d = Math.hypot(x - from[0], y - from[1], z - from[2]); if (d > LAP) put(d < STABLE ? HORSES[kind] : kind, x, y, z, ...rest); };
  const scatter = FIRES.map((f, i) => { const rand = rng(500 + i); return Array.from({ length: thick(f) * 9 }, () => [rand(), rand(), rand(), rand()]); });
  const paths = army.map((u) => pathTable(u.keys, DURATION)), manners = army.map(mannerOf);
  const drills = army.map((u) => (u.kind === 'foot' ? drill(u) : null)), loose2 = [0, 0];
  // Foot stand shoulder to shoulder in two ranks, by companies; as order breaks (`wild`) they spread over the unit's whole ground.
  const stand = (ui, i, p, f, back, out) => {
    const dr = drills[ui]; if (!dr) return place(p, f.u, f.v, out);
    const [file, rank, group] = dr.slots[i], s = clamp((0.88 * p.w) / dr.files, 0.2, FILE), gap = dr.groups > 1 ? clamp((p.w - dr.files * s) / (dr.groups - 1), 0, 2.4) : 0;
    const lx = (file - (dr.files - 1) / 2) * s + (group - (dr.groups - 1) / 2) * gap, lz = (rank - 0.5) * RANK + back * 0.6, k = smooth(clamp((p.wild - 0.3) / 0.5, 0, 1));
    place(p, 0.5 + lx / p.w, 0.5 + lz / p.d, out);
    if (k > 0) { place(p, f.u, f.v, loose2); out[0] += (loose2[0] - out[0]) * k; out[1] += (loose2[1] - out[1]) * k; }
    return out;
  };
  const roleOf = (unit, i, middle, big) => (unit.kind === 'horse' ? 'rank' : big && i === middle >> 1 ? 'flag' : i === middle ? 'flag' : i % 23 === 7 ? 'officer' : i % 29 === 11 ? 'drum' : 'rank');
  // Where each man lies once he has fallen is fixed the moment he falls.
  const graves = army.map((u, ui) => u.figures.map((f, i) => { if (!(f.falls < Infinity)) return null; const p = poseAt(u.keys, f.falls); stand(ui, i, p, f, 0, spot); const loose = 0.12 + p.wild * 0.9, gx = spot[0] + f.jx * loose, gz = spot[1] + f.jz * loose; return [gx, gz, p.a * rad + (f.luck - 0.5) * 1.6, heightAt(gx, gz)]; }));
  // A unit that stands still keeps its men's places from one frame to the next.
  const held = army.map((u) => ({ sig: NaN, x: new Float64Array(u.figures.length), z: new Float64Array(u.figures.length), y: new Float64Array(u.figures.length) }));

  // Big smoke comes from the guns that stand where it rises, so each of them flashes and rolls back as it makes its puff.
  const shots = new Map(), battery = FIRES.map((f) => {
    if (!f.big) return null;
    const c = Math.cos(f.a * rad), s = Math.sin(f.a * rad), list = [];
    for (const u of army) if (u.kind === 'gun') { const pose = poseAt(u.keys, (f.from + f.to) / 2); if (!away(pose)) u.figures.forEach((g, i) => { place(pose, g.u, g.v, spot); const dx = spot[0] - f.x, dz = spot[1] - f.z; if (Math.abs(dx * c + dz * s) < f.w / 2 + 1.5 && Math.abs(dx * s - dz * c) < 3) { const gun = { x: spot[0], z: spot[1], key: `${u.id}${i}` }; list.push(gun); shots.set(gun.key, 99); } }); }
    return list.length ? list : null;
  });
  // How a man stood at the moment he was hit: he falls from there. His hands have let go by then, so what they did is not asked.
  const lasts = new Map(), lastOf = (ui, i, f) => {
    const key = ui * 1000 + i; let l = lasts.get(key); if (l) return l;
    const unit = army[ui], at = f.falls - 0.001, pose = poseAt(unit.keys, at), [going, firing, charging, hurried, way] = manners[ui].map((list, k) => (k < 4 ? smooth(at5(list, at)) : at5(list, at))), foot = unit.kind === 'foot';
    let p = pose; if (going > 0) { const q = poseAt(unit.keys, at - LAGS[Math.floor(f.phase * 3) % 4]); if (!away(q)) p = q; }
    const soon = poseAt(unit.keys, at + 0.35), before = poseAt(unit.keys, at - 0.35), speed = away(soon) || away(before) ? 0 : Math.hypot(soon.x - before.x, soon.z - before.z), role = roleOf(unit, i, unit.figures.length >> 1, unit.figures.length > 45), loose = (foot ? 0.08 : 0.22) + 0.03 + 0.11 * going + p.wild * 0.9;
    stand(ui, i, p, f, role === 'officer' || role === 'drum' ? 1 : 0, spot); const x = spot[0] + f.jx * loose, z = spot[1] + f.jz * loose, y = heightAt(x, z), ahead = heightAt(x + Math.sin(way) * 0.8, z - Math.cos(way) * 0.8) - y;
    const low = foot ? drills[ui].slots[i][1] === 0 : unit.figures.some((g) => g.v < 0.45) && f.v < 0.45, waits = unit.kind === 'horse' && f.luck < 0.5 ? 1 - going : 0;
    l = { x, z, y, head: way + f.jx * (0.3 - 0.05 * going - 0.18 * firing), step: going > 0 ? (pathAt(paths[ui], at) / STRIDE.foot + f.jx * 0.35 + f.phase * 0.03) * 2 * Math.PI : 0, gait: going * clamp(speed / 1.1, 0.85, 1.15 + 0.35 * hurried), lean: going > 0 ? clamp(ahead * 0.55, 0, 0.4) * going + charging * 0.14 : 0, aim: 0, ram: 0, kneel: role === 'rank' ? Math.max(waits, low ? firing : 0) : waits, carry: hurried * (going > 0 ? 1 : 0) };
    lasts.set(key, l); return l;
  };
  const muzzles = []; // x, y, z, seconds since the shot, luck
  const turns = army.map((u, i) => i), gap2 = new Float32Array(army.length); // the nearest unit is filled first, so the full models go to the men in front

  /** Fills the lists for this moment. `trace`, when given, collects one line a figure for the tests. */
  function men(t, clock, eye = [0, 60, 60], trace, camera = null) {
    fill.fill(0); lens = camera; muzzles.length = 0; for (let i = 0; i < 3; i++) from[i] = eye[i]; let near = 0, close = 0;
    army.forEach((u, i) => { const p = poseAt(u.keys, t); gap2[i] = (p.x - eye[0]) ** 2 + (p.z - eye[2]) ** 2; }); turns.sort((a, b) => gap2[a] - gap2[b]);
    const high = clamp(eye[1] / 20, 1, 3.2); // from far above, men are drawn larger still, so a line reads as a line
    for (const ui of turns) {
      const unit = army[ui], pose = poseAt(unit.keys, t);
      if (away(pose)) continue;
      const soon = poseAt(unit.keys, t + 0.35), before = poseAt(unit.keys, t - 0.35), jump = away(soon) || away(before);
      const vx = jump ? 0 : soon.x - before.x, vz = jump ? 0 : soon.z - before.z, speed = Math.hypot(vx, vz), side = unit.side;
      const facing = pose.a * rad, gunKind = unit.kind === 'gun', mounted = unit.kind === 'horse' && t >= (unit.mounts ?? 0);
      const [going, firing, charging, hurried, way] = manners[ui].map((list, k) => (k < 4 ? smooth(at5(list, t)) : at5(list, t))), late = going > 0 ? LAGS.map((lag) => { const p = poseAt(unit.keys, t - lag); return away(p) ? pose : p; }) : null, gone = pathAt(paths[ui], t);
      const foot = unit.kind === 'foot', middle = unit.figures.length >> 1, big = unit.figures.length > 45, deep = unit.figures.some((f) => f.v < 0.45);
      const H = held[ui], sig = going > 0 ? NaN : pose.x * 3.1 + pose.z * 7.7 + pose.w * 1.3 + pose.d * 0.7 + pose.a * 0.37 + pose.wild * 11 + pose.b * 5, fresh = H.sig === sig; H.sig = sig;
      const pace = going * clamp(speed / 1.1, 0.85, 1.15 + 0.35 * hurried), stride = STRIDE[mounted ? 'horse' : 'foot'];
      unit.figures.forEach((f, i) => {
        const since = t - f.falls, fallen = since >= 0, luck = f.luck;
        const role0 = gunKind ? 'rank' : roleOf(unit, i, middle, big);
        let x, z, y = -1, head = way + f.jx * (0.3 - 0.05 * going - 0.18 * firing);
        const down = fallen ? smooth(Math.min(1, since / 0.6)) : 0;
        if (fallen) { [x, z, head, y] = graves[ui][i]; if (down < 1) { const l = lastOf(ui, i, f); x = l.x + (x - l.x) * down; z = l.z + (z - l.z) * down; y = l.y + (y - l.y) * down; head = l.head + Math.atan2(Math.sin(head - l.head), Math.cos(head - l.head)) * down; } }
        else if (fresh) { x = H.x[i]; z = H.z[i]; y = H.y[i]; }
        else { const p = late ? late[Math.floor(f.phase * 3) % 4] : pose, loose = (foot ? 0.08 : 0.22) + 0.03 + 0.11 * going + p.wild * 0.9; stand(ui, i, p, f, role0 === 'officer' || role0 === 'drum' ? 1 : 0, spot); x = spot[0] + f.jx * loose; z = spot[1] + f.jz * loose; }
        if (Math.abs(x) > HALF.x - 0.6 || Math.abs(z) > HALF.z - 0.6) return;
        if (y < 0) { y = heightAt(x, z); if (going === 0) { H.x[i] = x; H.z[i] = z; H.y[i] = y; } }
        const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2], d = Math.hypot(dx, dy, dz), full = d < NEAR && near < MOST, size = SIZE * (0.94 + f.jz * 0.12 + luck * 0.08);
        if (gunKind) {
          const age = shots.get(`${unit.id}${i}`) ?? 99, back = Math.min(1, age / 0.07) * Math.exp(-age * 1.7) * 0.5, sn = Math.sin(facing), cs = Math.cos(facing);
          const fall = Math.atan2(heightAt(x - sn * 0.9, z + cs * 0.9) - heightAt(x + sn * 0.9, z - cs * 0.9), 1.8 * SIZE * 1.15);
          put(K[d < STABLE ? 'gun-near' : 'gun'], x, y, z, SIZE * 1.15 * (full ? 1 : high), facing, back, 0, Math.abs(fall) > 0.06 ? clamp(fall, -0.6, 0.6) : 0, 0, 0, 0, 0, luck, 0, 0, 0);
          put(K[d < STABLE ? 'limber-near' : 'limber'], x - sn * 2.6, heightAt(x - sn * 2.6, z + cs * 2.6), z + cs * 2.6, SIZE * 1.15, facing + Math.PI, 0, 0, 0, 0, 0, 0, 0, luck, 0, 0, 0);
          if (d < 45) {
            if (d < 22) { const hx = x - sn * 3.3 + cs * 1.1, hz = z + cs * 3.3 + sn * 1.1; if ((luck * 5) % 1 < 0.5) ride(K.horse, hx, heightAt(hx, hz), hz, SIZE, facing + 1.2 + luck, 0, 0, 0, 0, 0, 0, smooth(clamp((t - 131 - luck * 3) / 0.7, 0, 1)), luck, 0, 0, 0); } // a spare horse; shells find it in the cannonade
            if (d < 22) for (const dxh of [-0.3, 0.3]) { const hx = x - sn * 4 + cs * dxh, hz = z + cs * 4 + sn * dxh; ride(K.horse, hx, heightAt(hx, hz), hz, SIZE, facing + Math.PI, 0, 0, 0, 0, 0, 0, 0, (luck + dxh + 1) % 1, 0, 0, 0); }
            // The crew: one rams, one stands to the vent, two bring the next round up. They stand clear when she fires.
            const turn = (t * 0.3 + luck * 3) % 1, rise = (v) => smooth(clamp(v, 0, 1)), // before the cannonade opens, the long line is loading, in spells
              prep = unit.side === 'confederate' && t > 120 && t < 130.5 ? rise(turn / 0.12) * rise((0.7 - turn) / 0.12) * rise((130.5 - t) / 0.4) : 0, busy = Math.max(prep, rise((age - 1.2) / 0.5) * rise((6 - age) / 0.6)),
              work = 1 - prep * (0.45 - 0.45 * Math.sin(t * 2.6 + luck * 40)), crew = d < 17 && near < MOST ? `${side}-crew` : `${side}-far`; if (d < 17) near += 2;
            [[-0.34, -0.35, 1], [0.34, 0.1, 0], [-0.5, 0.75, 0], [0.45, 1.3, 0]].forEach(([a, b, rams], k) => { const cx = x + cs * a - sn * b, cz = z + sn * a + cs * b; put(K[crew], cx, heightAt(cx, cz), cz, size, facing + (rams ? (a < 0 ? 1.2 : -1.2) * busy : (k - 1.5) * 0.3), 0, 0, k > 1 ? 0.12 * prep : 0, 0, rams * busy * work, k === 3 ? prep : 0, 0, (luck * 7 + k * 0.23) % 1, 0, 0, 0); });
          }
          return;
        }
        if (mounted && !fallen) { ride(K[`${side}-rider`], x, y, z, SIZE * (full ? 1 : high), head, (gone / stride + f.jx * 0.35) * 2 * Math.PI, clamp(speed / 1.4, 0.9, 1.5) * going, 0, 0, 0, 0, 0, luck, 0, 0, 0); if (trace) trace.push({ id: unit.id, i, x, z, step: gone / stride, gait: pace, aim: 0, ram: 0, fell: 0 }); return; }
        let step = 0, gait = 0, lean = 0, aim = 0, ram = 0, kneel = 0, fell = 0, carry = 0, kick = 0, role = role0;
        if (fallen) { fell = down; if (down < 1) { const l = lastOf(ui, i, f), left = 1 - down; step = l.step; gait = l.gait * left; lean = l.lean * left; aim = l.aim * left; ram = l.ram * left; kneel = l.kneel * left; carry = l.carry * left; } }
        else if (unit.kind === 'horse' && i % 4 === 3) {
          // Every fourth trooper holds the horses behind the line, and leads them off when it falls back.
          const sn = Math.sin(facing), cs = Math.cos(facing), toward = (stood) => stood + Math.atan2(Math.sin(way - stood), Math.cos(way - stood)) * going; x -= sn * 5.2; z += cs * 5.2; y = heightAt(x, z); head = toward(facing + 0.4); step = (gone / stride + f.jx * 0.35) * 2 * Math.PI; gait = pace;
          if (d < 70 && i % 8 === 3) for (const k of [-1, 1]) {
            const a = toward(facing + Math.PI + k * 0.3), hx = x + cs * 0.55 * k - sn * 0.5, hz = z + sn * 0.55 * k + cs * 0.5;
            ride(K.horse, hx, heightAt(hx, hz), hz, SIZE, a, (gone / STRIDE.horse + k * 0.2 + f.jx) * 2 * Math.PI, clamp(speed / 1.4, 0.6, 1.2) * going, 0, 0, 0, 0, 0, (luck + k * 0.31 + 1) % 1, 0, 0, 0);
          }
        } else {
          if (going > 0) {
            step = (gone / stride + f.jx * 0.35 + f.phase * 0.03) * 2 * Math.PI; gait = pace; carry = hurried;
            const ahead = heightAt(x + Math.sin(way) * 0.8, z - Math.cos(way) * 0.8) - y; lean = clamp(ahead * 0.55, 0, 0.4) * going + charging * 0.14;
          }
          if (unit.kind === 'horse') { kneel = (luck < 0.5 ? 1 : 0) * (1 - going); aim = (luck < 0.3 ? 1 : 0) * (1 - going) * (1 - firing); } // dismounted: half of them down behind the rails, and carbines up while they wait
          if (firing > 0 && role === 'rank') {
            // Each man on his own beat: load, ram, bring it up, fire. The front rank kneels.
            const beat = (((t / DRILL + clock / HELD + luck * 3.7 + f.u * 0.8) % 1) + 1) % 1; kneel = Math.max(kneel, ((foot ? drills[ui].slots[i][1] === 0 : deep && f.v < 0.45) ? 1 : 0) * firing);
            ram = firing * (beat < 0.04 ? beat / 0.04 : beat < 0.5 ? 1 : beat < 0.62 ? 1 - (beat - 0.5) / 0.12 : 0); aim += firing * (beat < 0.5 ? 0 : beat < 0.62 ? (beat - 0.5) / 0.12 : beat < 0.9 ? 1 : 1 - (beat - 0.9) / 0.1);
            const shot = (beat - 0.84 + 1) % 1; kick = firing > 0.95 ? Math.max(0, 1 - shot / 0.05) * (shot < 0.05 ? 1 : 0) : 0;
            if (shot < 0.5 && firing > 0.95) { const sn = Math.sin(head), cs = Math.cos(head), up = kneel ? 0.5 : 0.69; muzzles.push(x + sn * 0.75, y + up, z - cs * 0.75, shot * 6.5, luck); }
          } else if (role === 'officer') aim = Math.max(aim, firing);
          const letGo = f.falls - t > 0.3 ? 1 : smooth(clamp((f.falls - t) / 0.3, 0, 1)); aim *= letGo; ram *= letGo;
        }
        const fade = fallen ? smooth(clamp((since - 0.5) / 1.5, 0, 1)) : 0;
        if (d < LAP) { /* the picture starts two units from the eye: nearer than that only a hand or a boot would show */ }
        else if (!seen(x, y, z)) { /* behind the reader or off to the side */ }
        else if (full) { near++; const round = d < CLOSE && close < FEW; if (round) close++; put(K[round ? `${side}-${role}-near` : `${side}-${role}`], x, y, z, size, head, step, gait, lean, aim, ram, kneel, fell, luck, fade, carry, kick); }
        else put(K[`${side}-far`], x, y, z, size * (fallen ? 1 : high), head, step, gait, lean, aim, ram, kneel, fell, luck, fade, carry, kick);
        if (trace) trace.push({ id: unit.id, i, x, z, step: step / (2 * Math.PI), gait, aim, ram, fell, kneel });
      });
    }
    for (const [kind, x, z, a, luck] of scenery) put(K[kind], x, heightAt(x, z), z, SIZE * (kind === 'wagon' ? 1.2 : kind === 'cow' ? 0.8 : 1), a, 0, 0, 0, 0, 0, 0, 0, luck, 0, 0, 0);
    // Dawn: more of the troopers than the unit's own figures show, close along the rails where the reader stands, with an officer and the guidon.
    if (t < 14.75) { // until the reader, on the way to the next place, has turned from them
      const fa = 285 * rad, sn = Math.sin(fa), cs = Math.cos(fa), at = (s, back) => { spot[0] = -26 + cs * s - sn * back; spot[1] = -41 + sn * s + cs * back; return heightAt(spot[0], spot[1]); };
      for (let k = 0; k < 16; k++) { const luck = (k * 0.618) % 1, y = at(-1.5 + k * 0.5 + luck * 0.2, luck * 0.3 - 0.1); put(K['union-rank-near'], spot[0], y, spot[1], SIZE * (0.94 + luck * 0.1), fa + (luck - 0.5) * 0.3, 0, 0, 0, k % 3 ? 1 : 0, 0, k % 2, 0, luck, 0, 0, 0); }
      let y = at(2.1, 1.1); put(K['union-officer-near'], spot[0], y, spot[1], SIZE, fa + 0.2, 0, 0, 0, 1, 0, 0, 0, 0.4, 0, 0, 0);
      y = at(3.9, 0.9); put(K['union-flag-near'], spot[0], y, spot[1], SIZE, fa, 0, 0, 0, 0, 0, 0, 0, 0.7, 0, 0, 0);
    }
    // 4 July: what the army left beside the pike, a gun without its team.
    if (t >= 160) { put(K['gun-near'], -29.6, heightAt(-29.6, -40.6), -40.6, SIZE * 1.15, 2.2, 0, 0, 0, 0, 0, 0, 0, 0.2, 0, 0, 0); }
    // When the charge is over, ambulances come out onto the field for the wounded.
    if (t > 156.5) for (const [x, z, a] of [[-4.6, 8.6, 1.9], [-7.4, 12.8, -1.2], [-2.2, 14.6, 1.5]]) { put(K.wagon, x, heightAt(x, z), z, SIZE * 1.2, a, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0); for (const q of [-0.3, 0.3]) { const hx = x + Math.sin(a) * 1.75 + Math.cos(a) * q, hz = z - Math.cos(a) * 1.75 + Math.sin(a) * q; ride(K.horse, hx, heightAt(hx, hz), hz, SIZE, a, 0, 0, 0, 0, 0, 0, 0, 0.5 + q, 0, 0, 0); } }
    // 4 July: the wagons of wounded go west along the pike, and men who can still walk go beside them.
    if (t >= LEAVES) for (let k = -9; k < 14; k++) {
      let s = 13 + k * 3.3 + (t - LEAVES) * 1.3, i = 0, len = 0; if (s < 0) continue;
      for (; i < 4; i += 2) { len = Math.hypot(TRAIN[i + 2] - TRAIN[i], TRAIN[i + 3] - TRAIN[i + 1]); if (s < len || i === 2) break; s -= len; }
      const dx = (TRAIN[i + 2] - TRAIN[i]) / len, dz = (TRAIN[i + 3] - TRAIN[i + 1]) / len, x = TRAIN[i] + dx * s, z = TRAIN[i + 1] + dz * s, a = Math.atan2(dx, -dz), step = ((t - LEAVES) * 1.3 / STRIDE.foot + k * 0.37) * 2 * Math.PI;
      if (Math.abs(x) > HALF.x - 2) continue;
      const y = heightAt(x, z), gap = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
      put(K.wagon, x, y, z, SIZE * 1.2, a, 0, 0, 0, 0, 0, 0, 0, ((k + 14) % 14) / 14, 0, 0, ((t - LEAVES) * 1.3) / (0.27 * SIZE * 1.2)); // the last number turns the wheels
      if (gap < 30) put(K.driver, x + dx * 0.68, y - 0.22, z + dz * 0.68, SIZE, a, 0, 0, 0, 0, 0, 0, 0, (k * 0.37 + 9) % 1, 0, 0, 0);
      for (const q of [-0.3, 0.3]) { const hx = x + dx * 1.75 - dz * q, hz = z + dz * 1.75 + dx * q; ride(K.horse, hx, heightAt(hx, hz), hz, SIZE, a, step * 0.5 + q, 0.8, 0, 0, 0, 0, 0, (k * 0.31 + q + 1) % 1, 0, 0, 0); }
      for (const q of [-1, 1]) { const wx = x - dx * (0.4 + q * 0.5) - dz * q * 0.8, wz = z - dz * (0.4 + q * 0.5) + dx * q * 0.8; put(K[gap < NEAR ? 'confederate-hurt' : 'confederate-far'], wx, heightAt(wx, wz), wz, SIZE * 0.95, a, step + q, 0.8, 0.16, 0, 0, 0, 0, (k * 0.17 + q * 0.2 + 1) % 1, 0, 0, 0); }
    }
    return fill;
  }

  // Puffs are kept in one block of numbers and sorted by an index, so a frame makes no rubbish to be cleared away.
  const pool = new Float32Array(PUFFS * 7), key = new Float32Array(PUFFS), order = new Uint16Array(PUFFS); let puffs = 0;
  const add = (x, y, z, size, cell, a, sy) => { if (puffs >= PUFFS - 1) return; const o = puffs++ * 7; pool[o] = x; pool[o + 1] = y; pool[o + 2] = z; pool[o + 3] = size; pool[o + 4] = cell; pool[o + 5] = a; pool[o + 6] = sy; };
  function fire(t, clock, eye) {
    puffs = 0; for (const key of shots.keys()) shots.set(key, 99);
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
        if (age < 0.16 && f.big) add(x, heightAt(x, z) + 0.55, z, 1.3, DRAW.flash, 1, 1);
        // It jumps out of the muzzle, spreads, flattens, and then only the wind moves it.
        const grow = 1 - Math.exp(-age * 1.5), old = age / life, size = (f.big ? 1.2 + 3.4 * grow + old * 3 : 0.5 + 1.2 * grow + old * 1.6) * (0.8 + d * 0.5), gx = x + WIND[0] * age + s * grow * (f.big ? 1.3 : 0.7), gz = z + WIND[1] * age - c * grow * (f.big ? 1.3 : 0.7);
        add(gx, heightAt(x, z) + 0.4 + grow * (f.big ? 0.7 : 0.35) + old * 0.9, gz, size, DRAW.smoke + Math.floor(e * SMOKES), Math.min(1, age * 7) * smooth(Math.min(1, (1 - old) / 0.7)) * (f.big ? 0.86 : 0.7), 0.78 - old * 0.2);
      }
    });
    // The bank: what all those shots leave lying along the line. It thickens while the firing lasts and thins long after.
    FIRES.forEach((f, fi) => {
      const full = smooth(clamp((t - f.from) / (f.big ? 2 : 3.5), 0, 1)) * (1 - smooth(clamp((t - f.to) / 11, 0, 1)));
      if (t < f.from || full < 0.02) return;
      const c = Math.cos(f.a * rad), s = Math.sin(f.a * rad), big = f.big ? 1 : 0;
      for (let k = 0, all = banks(f); k < all; k++) {
        const [a, b, d, e] = scatter[fi][(k * 5 + 3) % scatter[fi].length], roll = tt * 0.11 + b * 6.3, drift = 2 + Math.sin(roll) * 1.5;
        const u = ((k + 0.5) / all - 0.5) * f.w + (a - 0.5) * 1.2, out = (big ? 2 : 1.2) + b * (big ? 3 : 1.6);
        const x = f.x + u * c + s * out + WIND[0] * drift, z = f.z + u * s - c * out + WIND[1] * drift;
        add(x, heightAt(x, z) + (big ? 1.0 : 0.7) + d * 0.5 + Math.sin(roll * 1.7) * 0.12, z, (big ? 5.2 : 2.6) * (0.8 + d * 0.5), DRAW.smoke + Math.floor(e * SMOKES), full * (big ? 0.68 : 0.5) * (0.7 + 0.5 * a), 0.6);
      }
    });
    // Each musket's own puff, from the men as they were last drawn: out of the muzzle, then hanging in front of the line.
    for (let i = 0; i < muzzles.length; i += 5) {
      const age = muzzles[i + 3], grow = 1 - Math.exp(-age * 2.2);
      if (age < 0.12) add(muzzles[i], muzzles[i + 1], muzzles[i + 2], 0.42, DRAW.flash, 1, 1);
      add(muzzles[i] + WIND[0] * age, muzzles[i + 1] + grow * 0.3, muzzles[i + 2] + WIND[1] * age, 0.25 + grow * 1.0, DRAW.smoke + Math.floor(muzzles[i + 4] * SMOKES), Math.min(1, age * 9) * (1 - age / 3.3) * 0.62, 0.8);
    }
    for (let i = 0; i < puffs; i++) { const o = i * 7; order[i] = i; key[i] = (pool[o] - eye[0]) ** 2 + (pool[o + 1] - eye[1]) ** 2 + (pool[o + 2] - eye[2]) ** 2; }
    const sorted = order.subarray(0, puffs).sort((p, q) => key[q] - key[p]);
    for (let n = 0; n < puffs; n++) { const i = sorted[n] * 7, o = n * FLOATS; smoke[o] = pool[i]; smoke[o + 1] = pool[i + 1]; smoke[o + 2] = pool[i + 2]; smoke[o + 3] = pool[i + 3]; smoke[o + 4] = pool[i + 4]; smoke[o + 5] = 1; smoke[o + 6] = pool[i + 6]; smoke[o + 7] = 0.5; smoke[o + 8] = smoke[o + 9] = smoke[o + 10] = 1; smoke[o + 11] = pool[i + 5]; }
    return puffs;
  }
  return { count, lists, smoke, men, fire, PUFFS };
}
