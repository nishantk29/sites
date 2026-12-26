// Agincourt's deciding moment, sewn: men wade in colour, and the field's own brown thread climbs them stitch by stitch.
// All of it is a pure function of the battle's clock, so scrubbing works both ways. Positions come from the battle's UNITS.
import { UNITS } from './battle.js';
import { buildArmy, poseAt, place, rng } from '../engine/timeline.js';
import { DYES, lay, stem, sewMan } from './men.js';

export const HEIGHT = 100, FLOATS = 9;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
const COATS = [['woad', 'weld'], ['madder', 'weld'], ['woad', 'cream'], ['green', 'cream'], ['weld', 'madder'], ['madder', 'cream']];
const BOWMEN = [['moss', 'madder', 'sky'], ['tan', 'weld', 'woad'], ['green', 'cream', 'madder'], ['woad', 'tan', 'weld'], ['tan', 'madder', 'moss']];
const PLACED = { king: 'english', vanCentre: 'french', main: 'french', wedgeWest: 'archer', wedgeEast: 'archer' };
// Across the field becomes height on the cloth: the far side stands higher and a little smaller.
const LANES = 13, rowY = (x) => 69 + x * 1.95, sizeAt = (x) => 0.92 + x * 0.013;
/** How deep the men in one place stand in the mud, 0 to 1: it deepens where the vanguard has trodden. */
export const depth = (clock) => 0.12 + 0.55 * ease((clock - 42) / 15) + 0.33 * ease((clock - 60) / 14);

export function* field(view) {
  const { W, scale, near, far } = view, turnOf = {}, rand = rng(1415), men = [], fixed = [];
  const sx = (z, c) => W / 2 - (z - c) * scale, centre = (t) => mix(near, far, ease((t - 41) / 19));
  for (const unit of buildArmy(UNITS, 1415)) {
    const kind = PLACED[unit.id]; if (!kind) continue;
    for (const f of unit.figures) {
      yield; const [x] = place(poseAt(unit.keys, 66), f.u, f.v); if (Math.abs(x) > LANES) continue;
      const n = turnOf[kind] = (turnOf[kind] ?? 0) + 1 + (f.luck > 0.6 ? 1 : 0), pick = kind === 'archer' ? BOWMEN[n % 5] : COATS[n % 6];
      const sewn = sewMan({ kind, coat: kind === 'english' ? 'cream' : pick[0], trim: pick[1], hose: pick[2] }, rand);
      men.push({ unit, f, kind, x, row: Float32Array.from(sewn.flatMap((s) => [s.x, s.y, s.angle, s.long, s.thick, ...s.dye, s.luck, s.part])) });
    }
  }
  men.sort((a, b) => a.x - b.x);

  // The ground, in long laid rows. Each stitch is green until the vanguard has walked over it, then it is sewn again in brown.
  const ground = [], span = W / scale / 2 + 3, left = -((far + span) * scale), right = -((near - span) * scale);
  for (let y = 38; y < 103; y += 1.25, yield) for (let x = left + rand() * 6; x < right; x += 6.4) { const k = rand(); ground.push({ x: x + rand() * 2, y: y + rand() * 0.4, long: 6.2 + rand() * 2.4, luck: k, wave: rand(), dye: DYES[k < 0.5 ? 'green' : k < 0.88 ? 'moss' : 'tan'], mud: DYES[rand() < 0.62 ? 'mud' : rand() < 0.5 ? 'wet' : 'tan'] }); }
  const wood = [], put = (x, y, angle, long, thick, dye) => wood.push([x, y, angle, long, thick, ...dye]);
  for (let x = left; x < right + 8; x += 9 + rand() * 5) { const h = 8 + rand() * 7, r = 5.5 + rand() * 2.5, dim = (d) => (a, b, c, l, w, dye) => put(a, b, c, l, w, dye.map((v) => v * d)); stem(dim(0.6), [[x, 40], [x + 0.6, 40 - h]], 'tan', 1.5, rand); lay(dim(0.5 + rand() * 0.22), Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, q = 1 + 0.09 * Math.sin(a * 5 + x) + 0.05 * Math.sin(a * 3 + x * 2); return [x + Math.cos(a) * r * q, 38 - h - r * 0.4 + Math.sin(a) * r * 0.95 * q]; }), rand() < 0.5 ? 'green' : 'moss', 1.1 + rand() * 0.6, rand, 1.05); }
  // Arrows: loosed in flights from beside the English line until the archers drop their bows.
  const arrows = Array.from({ length: 84 }, (_, i) => { const flight = Math.floor(i / 12), when = 42 + flight * 2.5 + rand() * 0.5, c = mix(-8, 9, ease((when - 42) / 17)); return { when, z: c - 9 + rand() * 13, row: (rand() * 2 - 1) * 9, far: rand() }; }).sort((a, b) => a.row - b.row);
  const banners = [['king', 0.62, 'cross'], ['vanCentre', 0.3, 'albret']].map(([id, along, sign]) => ({ keys: men.find((m) => m.unit.id === id).unit.keys, along, sign, cloth: sewBanner(sign, rand) }));
  const most = ground.length + wood.length + men.reduce((n, m) => n + m.row.length / 10 + 14, 0) + arrows.length * 12 + banners.reduce((n, b) => n + b.cloth.length, 0), data = new Float32Array(most * FLOATS);

  let o = 0; // how far the row of stitches has been filled
  function draw(t) {
    o = 0; const c = centre(t), cam = W / 2 + c * scale, deep = depth(t);
    const put = (x, y, angle, long, thick, r, g, b, seed) => { if (x < -14 || x > W + 14) return; data[o] = x; data[o + 1] = y; data[o + 2] = angle; data[o + 3] = long; data[o + 4] = thick; data[o + 5] = r; data[o + 6] = g; data[o + 7] = b; data[o + 8] = seed; o += FLOATS; };
    for (const s of wood) put(s[0] + cam, s[1], s[2], s[3], s[4], s[5], s[6], s[7], 0.3);
    const van = poseAt(men.find((m) => m.unit.id === 'vanCentre').unit.keys, t), front = van.z + van.d / 2;
    for (const g of ground) {
      const z = -g.x / scale, lane = clamp(1.25 - Math.abs((g.y - 69) / 1.95) / 17), trod = clamp((front - z + 1 + g.luck * 5 - 3) / 1.6) * step(g.wave, lane), turn = Math.abs(trod - 0.5) * 2;
      const dye = trod > 0.5 ? g.mud : g.dye, churn = trod * (g.wave - 0.5) * 0.75 * deep;
      put(g.x + cam, g.y + churn * 1.4, churn + Math.sin(g.x * 0.09 + g.y * 0.4) * 0.05, g.long * (0.25 + 0.75 * turn), 1.38 + trod * 0.35 * g.luck, dye[0], dye[1], dye[2], g.wave);
    }
    let a = 0, flag = 0; const flags = banners.map((b) => ({ ...b, x: 0 }));
    for (const man of men) {
      while (a < arrows.length && arrows[a].row <= man.x) shaft(arrows[a++], t, cam, put);
      while (flag < flags.length && man.x >= -1) { const b = flags[flag++], p = poseAt(b.keys, t); wave(b, -(p.z + (b.along - 0.5) * p.d) * scale + cam, rowY(-1), t, put); }
      sew(man, t, cam, deep, put);
    }
    while (a < arrows.length) shaft(arrows[a++], t, cam, put);
    return o / FLOATS;
  }
  const spot = [0, 0], at = new Float32Array(55);
  function sew(man, t, cam, deep, put) {
    const { unit, f, kind } = man, pose = poseAt(unit.keys, t), french = kind === 'french', faces = french ? -1 : 1;
    const room = kind === 'archer' ? 1.55 : french ? 1.2 : 1.3, spread = (p) => { place(p, f.u, f.v, spot); spot[1] = p.z + (spot[1] - p.z) * room; };
    spread(pose); let x = spot[0] + f.jx * 0.5, z = spot[1] + f.jz * 2.2 + f.jx * 1.6; if (Math.abs(x) > LANES + 5) return;
    const fell = t - Math.min(f.falls, french && f.falls > 84 ? 1e9 : f.falls), down = ease(fell / 1.1);
    if (fell > 0) { spread(poseAt(unit.keys, f.falls)); x = spot[0] + f.jx * 0.5; z = spot[1] + f.jz * 2.2 + f.jx * 1.6; }
    // His stride comes from the ground he has covered, and shortens as he sinks.
    const before = poseAt(unit.keys, t - 0.25), speed = Math.abs(pose.z - before.z) * 4, go = clamp(speed / 0.9), walk = z * 1.05 + f.phase, size = sizeAt(x), S = size * faces;
    const sunk = (french ? deep : deep * 0.35) * (0.75 + f.luck * 0.5), press = french ? ease((t - 60) / 7) : 0, fight = clamp(pose.wild * 1.6) * (1 - down);
    const jolt = Math.sin(t * 5.2 + f.phase * 3), hipX = -z * scale + cam + jolt * press * 0.35, sink = sunk * (french ? 4.6 : 2), hipY = rowY(x) - 13 * size + sink * size + (1 - Math.abs(Math.sin(walk))) * go * 0.8 + down * 9.6 * size;
    const lean = french ? 0.16 + 0.16 * go + press * (0.10 + 0.05 * jolt) : 0.06 + 0.1 * go + fight * 0.12 * jolt, fall = down * (1.38 + (f.luck - 0.5) * 0.3) * (f.jx > 0 ? 1 : -1.08);
    const swing = Math.sin(walk), lift = (s) => Math.max(0, Math.cos(walk + (s > 0 ? 0 : Math.PI))) * go, bent = 0.34 * go + press * 0.25 + 0.05;
    if (hipX < -34 || hipX > W + 34) return;
    const joints = legs(swing, lift, go, sunk, down); let armAt, toolAt, pull = 0; const bowUp = t < 60 + f.luck * 3;
    if (kind === 'archer') { const w = clamp((t - 62) / 3), blow = Math.pow(0.5 + 0.5 * Math.sin(t * 3.1 + f.phase), 2); const cycle = ((t + f.phase) / 2.6) % 1; pull = t < 41 ? 0 : cycle < 0.6 ? ease(cycle / 0.5) : 0; armAt = bowUp ? -1.12 : mix(-0.4, mix(-0.4, -2.4, blow), w * clamp(fight + 0.15)); toolAt = bowUp ? -0.5 : armAt + 1.2; }
    else { const push = Math.sin(t * 2.7 + f.phase) * 0.5; armAt = mix(-0.35, french ? 0.12 : -0.42, press) + (kind === 'english' ? push * 0.22 * clamp((t - 57) / 3) : 0) * (1 - down); toolAt = french ? mix(-0.72, mix(-0.12, -1.25 - f.jx * 0.5, press), ease((t - 53) / 5)) : -0.08 + push * 0.12; }
    // A dropped weapon ends up lying along the ground.
    toolAt = mix(toolAt, 0.08 - fall - lean, down);
    const cl = Math.cos(lean + fall), sl = Math.sin(lean + fall), cf = Math.cos(fall), sf = Math.sin(fall), shoulder = [0.2, -8.4], hand = [Math.cos(armAt + 0.72) * 7, Math.sin(armAt + 0.72) * 7];
    const covered = french ? clamp(fell / 12) * 0.78 : clamp(fell / 9) * 0.6, mudLine = 13.5 * sunk * (french ? 1 : 0.8) * (1 - down * 0.72);
    // Each limb's place, worked out once: how far it turns, and where its joint has got to.
    const limb = (i, turned, x0, y0, whole = true) => { const ca = whole ? cl : cf, sa = whole ? sl : sf, all = turned + (whole ? lean + fall : fall); at[i * 5] = Math.cos(all); at[i * 5 + 1] = Math.sin(all); at[i * 5 + 2] = x0 * ca - y0 * sa; at[i * 5 + 3] = x0 * sa + y0 * ca; at[i * 5 + 4] = all; };
    joints.forEach((j, i) => { limb(i ? 1 : 3, j.hip, 0, 0, false); limb(i ? 2 : 4, j.hip + j.knee, -Math.sin(j.hip) * 6, Math.cos(j.hip) * 6, false); });
    limb(0, armAt + 0.18, 1, shoulder[1]); limb(5, 0, 0, 0); limb(6, bent, 0.5, -10); limb(7, armAt, shoulder[0], shoulder[1]); for (const i of [8, 9, 10]) limb(i, toolAt, shoulder[0] + hand[0], shoulder[1] + hand[1]);
    const floor = rowY(x) + sink * 0.4;
    // Every stitch of him passes through here in every picture, thousands in all, so his numbers lie in one plain row.
    const row = man.row, flip = faces < 0;
    for (let q = 0; q < row.length; q += 10) {
      const part = row[q + 9]; if (kind === 'archer' && (bowUp ? part === 8 : part > 8)) continue;
      const m = part * 5, sy = row[q + 1], luck = row[q + 8]; let px = row[q], angle = row[q + 2] + at[m + 4];
      if (part === 10) { px -= pull * 5.5 * (1 - Math.abs(sy) / 11.5) + 2.4; angle -= Math.sign(sy) * pull * 0.45; }
      const X = hipX + (px * at[m] - sy * at[m + 1] + at[m + 2]) * S; if (X < -14 || X > W + 14) continue;
      const Y = hipY + (px * at[m + 1] + sy * at[m] + at[m + 3]) * size, long = row[q + 3] * size, thick = row[q + 4] * size, A = flip ? Math.PI - angle : angle;
      data[o] = X; data[o + 1] = Y; data[o + 8] = luck;
      // The field takes him from the feet: a stitch below the mud line, or anywhere once he is down, is sewn over in brown.
      const mud = (mudLine - floor + Y + (luck - 0.5) * 5) / 1.4, over = (covered - luck) * 9, most = mud > over ? mud : over;
      if (most > 0) {
        const taken = most > 1 ? 1 : most, k = taken * (0.75 + luck * 0.25), dye = luck > 0.6 ? DYES.wet : DYES.mud, d = A - Math.PI * Math.floor(A / Math.PI + 0.5); // laid flat, the short way round
        data[o + 2] = d * (1 - k * 0.85) + (luck - 0.5) * 0.5 * k; data[o + 3] = long * (1 + 0.5 * k) * (0.35 + 0.65 * Math.abs(taken - 0.5) * 2); data[o + 4] = thick * (1 + 0.25 * k);
        data[o + 5] = mix(row[q + 5], dye[0], k); data[o + 6] = mix(row[q + 6], dye[1], k); data[o + 7] = mix(row[q + 7], dye[2], k);
      } else { data[o + 2] = A; data[o + 3] = long; data[o + 4] = thick; data[o + 5] = row[q + 5]; data[o + 6] = row[q + 6]; data[o + 7] = row[q + 7]; }
      o += FLOATS;
    }
    if (!french && kind !== 'archer') return;
    // Wet thread drags between the boot and the ground until it parts.
    joints.forEach((j, side) => {
      const kx = -Math.sin(j.hip) * 6 - Math.sin(j.hip + j.knee) * 6.6, ky = Math.cos(j.hip) * 6 + Math.cos(j.hip + j.knee) * 6.6, fx = hipX + kx * S, fy = hipY + ky * size, base = rowY(x) + 1.2, gap = base - fy;
      if (down > 0.1) return;
      for (let i = 0; i < 4; i++) { const at = (i - 1.5) * 1.5 * size; if (gap > 1.2 && gap < 4 + f.luck * 3 + i * 0.5) put(fx + at * 0.7, (fy + base) / 2, Math.PI / 2 + (i - 1.5) * 0.14, gap * 1.1, clamp(1.25 - gap * 0.13, 0.3, 1.2), ...DYES.wet, 0.2 + i * 0.2); put(fx + at * 1.7, base + (i % 2) * 0.8, (i - 1.5) * 0.12, 4.6 * size, 1.4, ...(i % 2 ? DYES.mud : DYES.wet), 0.1 + i * 0.22); }
    });
  }
  return { draw, data, centre, men: men.length, most };
}
const step = (a, b) => (a < b ? 1 : 0);
/** The two legs: near, then far. A boot is dragged up high out of the mud before it swings. */
function legs(swing, lift, go, sunk, down) { return [1, -1].map((s) => { const up = lift(s), hip = -s * swing * 0.42 * go * (1 - sunk * 0.25) - up * (0.35 + sunk * 0.75) - (1 - go) * s * 0.16; return { hip: hip * (1 - down * 0.6), knee: (up * (0.7 + sunk * 0.95) + 0.08) * (1 - down * 0.4) + down * 0.4 }; }); }
function shaft(arrow, t, cam, put) {
  const u = (t - arrow.when) / 1.15; if (u < 0) return;
  const x1 = cam - arrow.z * 3.4, y1 = rowY(arrow.row) - 1, x0 = cam - 17 * 3.4 + arrow.far * 6, y0 = rowY(arrow.row) - 24, at = (k) => [mix(x0, x1, k), mix(y0, y1, k) - Math.sin(Math.PI * k) * (20 + arrow.far * 8) * (1 - k * 0.35)];
  const k = Math.min(1, u), [x, y] = at(k), [bx, by] = at(k - 0.02), d = Math.atan2(y - by, x - bx), c = Math.cos(d), s = Math.sin(d);
  if (k < 1) for (let i = 1; i < 6; i++) { const e = k - i * 0.045; if (e > 0) { const [qx, qy] = at(e), [rx, ry] = at(e - 0.02); put(qx - c * 5, qy - s * 5, Math.atan2(qy - ry, qx - rx), 2.8, 0.34, 0.5, 0.62, 0.66, 0.5); } }
  const lie = k < 1 ? 0 : 1.6; put(x - c * (3.6 - lie), y - s * (3.6 - lie), d, 8.4 - lie * 1.4, 0.66, ...DYES.cream, 0.6);
  for (const e of [-1, 1]) put(x - c * (7.2 - lie * 1.2) - s * e * 0.6, y - s * (7.2 - lie * 1.2) + c * e * 0.6, d - e * 0.55, 1.9, 0.6, ...DYES.madder, 0.4);
}
/** A banner: Saint George's cross for the English; Albret's quarters, lilies on blue and plain red, for the French. */
function sewBanner(sign, rand) {
  const out = [], add = (x, y, angle, long, thick, dye) => out.push({ x, y, angle, long, thick, dye }), box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  stem(add, [[0, 0], [0, -47]], 'tan', 1.25, rand);
  if (sign === 'cross') { lay(add, box(0.6, -46, 17, 13), 'cream', 0.02, rand); lay(add, box(0.6, -40.8, 17, 2.8), 'madder', 0.02, rand); lay(add, box(7.4, -46, 2.8, 13), 'madder', 1.57, rand); }
  else { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = 0.6 + i * 8.5, y = -46 + j * 6.5; lay(add, box(x, y, 8.5, 6.5), i === j ? 'woad' : 'madder', 0.02, rand); if (i === j) for (const [u, v] of [[2.4, 2.6], [6, 2.6], [4.2, 5]]) { stem(add, [[x + u, y + v - 1.5], [x + u, y + v + 1]], 'weld', 0.85, rand); stem(add, [[x + u - 1.2, y + v - 0.2], [x + u + 1.2, y + v - 0.2]], 'weld', 0.6, rand); } } }
  stem(add, loop([[0.6, -46], [17.6, -46], [17.6, -33], [0.6, -33]]), 'ink', 0.55, rand); return out;
}
const loop = (o) => [...o, o[0]];
function wave(b, x, y, t, put) { for (const s of b.cloth) { const fly = Math.max(0, s.x) / 17.6, lift = Math.sin(s.x * 0.42 - t * 3) * 1.5 * fly, slope = Math.cos(s.x * 0.42 - t * 3) * 0.6 * fly * 0.42; put(x + s.x, y + s.y + lift, s.angle + slope * Math.abs(Math.cos(s.angle)), s.long, s.thick, ...s.dye, 0.5); } }
/** Wide boxes see both lines; a phone sees the same men, closer, and follows them across. */
export function viewFor(width, height) { const W = (width / height) * HEIGHT, wide = W > 140; return { W, scale: 3.4, near: wide ? 1 : -9, far: wide ? 11 : 15 }; }
