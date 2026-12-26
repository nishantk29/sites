// The air and gas moving through the machine, drawn as short streaks with a soft bright head: blue while cold, amber
// once squeezed, orange after burning, dull red up the stack. u runs from 0 (outside air) to 1 (top of the stack).
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineSegments } from 'three';
import { specks } from './air.js';
import { CAN, COMP, NCAN, TAU, canTh, hubR, tipR } from '../../film/src/scene.js';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
export const STAGES = [[0, 'inlet'], [0.2, 'comp'], [0.5, 'comb'], [0.62, 'turb'], [0.82, 'exhaust'], [1.01, null]];
export const stageOf = (u) => { let i = 0; while (u >= STAGES[i + 1][0]) i++; return STAGES[i][1]; };

function mid(x, f) { return lerp(hubR(x) + 0.05, tipR(x) - 0.05, f); }

// seed: { a: angle round the shaft, f: 0..1 across the passage, j: 0..1 spread }
export function place(u, s, out) {
  let x, y, z;
  if (u < 0.2) { // through the filter house, down the duct, into the bellmouth
    const t = u / 0.2, zz = (s.f - 0.5) * 3.0, rb = mid(-2.6, s.f);
    if (t < 0.4) { const k = t / 0.4; x = lerp(-10.6, -3.9, ease(k)); y = lerp(6.8 + s.j * 3.2, 6.0 + s.j, k * k); z = zz; }
    else if (t < 0.72) { const k = (t - 0.4) / 0.32; x = -3.9 + (s.j - 0.5) * 1.2 * (1 - k * 0.6); y = lerp(6.0 + s.j, 0.9 * Math.cos(s.a), ease(k)); z = lerp(zz, 0.9 * Math.sin(s.a), k); }
    else { const k = ease((t - 0.72) / 0.28); x = lerp(-3.9 + (s.j - 0.5) * 0.5, COMP.x0, k); y = lerp(0.9, rb, k) * Math.cos(s.a); z = lerp(0.9, rb, k) * Math.sin(s.a); }
  } else if (u < 0.5) {
    const t = (u - 0.2) / 0.3, r = mid((x = lerp(COMP.x0, 1.45, t)), s.f), a = s.a + t * 2.4;
    y = r * Math.cos(a); z = r * Math.sin(a);
  } else if (u < 0.62) { // out to the head of the nearest can, then back in through the flame
    const t = (u - 0.5) / 0.12, i = Math.floor(s.a / TAU * NCAN), th = canTh(i), a0 = s.a + 2.4, sw = s.f * TAU + t * 14;
    let r, a = th;
    if (t < 0.3) { const k = ease(t / 0.3); x = lerp(1.45, CAN.ax + 0.1, k); r = lerp(mid(1.45, s.f), CAN.ar, k); a = a0 + ((((th - a0 + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k; }
    else if (t < 0.8) { const k = (t - 0.3) / 0.5; x = lerp(CAN.ax + 0.1, CAN.bx, k); r = lerp(CAN.ar, CAN.br, k); }
    else { const k = ease((t - 0.8) / 0.2); x = lerp(CAN.bx, 4.0, k); r = lerp(CAN.br, mid(4.0, s.f), k); }
    const w = t > 0.2 && t < 0.85 ? 0.18 * s.j : 0;
    r += w * Math.cos(sw);
    y = r * Math.cos(a) - w * Math.sin(sw) * Math.sin(a); z = r * Math.sin(a) + w * Math.sin(sw) * Math.cos(a);
  } else if (u < 0.82) {
    const t = (u - 0.62) / 0.2, i = Math.floor(s.a / TAU * NCAN), r = mid((x = lerp(4.0, 6.45, t)), s.f), a = canTh(i) + (s.j - 0.5) * 0.4 + t * 3.2;
    y = r * Math.cos(a); z = r * Math.sin(a);
  } else {
    const t = (u - 0.82) / 0.18, a = s.a + 3.2;
    if (t < 0.45) { const k = t / 0.45, r = lerp(mid(6.45, s.f), 0.6 + s.f * 1.3, k); x = lerp(6.45, 10.9 + (s.j - 0.5) * 1.6, k); y = r * Math.cos(a) * (1 - k * 0.3); z = r * Math.sin(a) * (1 - k * 0.2); }
    else { const k = (t - 0.45) / 0.55, r = 0.6 + s.f * 1.3; x = 10.9 + (s.j - 0.5) * 1.6 + Math.sin(k * 5 + s.a) * k * 0.5; y = lerp(r * Math.cos(a) * 0.7, 15.5, k * k * 0.4 + k * 0.6); z = r * Math.sin(a) * 0.8 * (1 + k * 0.4); }
  }
  out[0] = x; out[1] = y; out[2] = z;
}

const cold = new Color(0x3f8fe8), warm = new Color(0xf2b13c), hot = new Color(0xff6a1a), glow = new Color(0xffc56e), spent = new Color(0x9a5a50);
// A path says where a streak is at u (0 to 1), its colour there, which part it is passing, and how big and bright its head is.
export const gasPath = {
  place, stage: stageOf, speed: 0.085, tail: 0.008,
  tint(u, c) {
    if (u < 0.2) c.copy(cold);
    else if (u < 0.5) c.copy(cold).lerp(warm, ease((u - 0.2) / 0.3));
    else if (u < 0.62) c.copy(warm).lerp(hot, Math.min(1, (u - 0.5) / 0.05));
    else if (u < 0.82) c.copy(glow).lerp(hot, (u - 0.62) / 0.2);
    else c.copy(hot).lerp(spent, Math.min(1, (u - 0.82) / 0.08));
  },
  hot: (u) => u > 0.5 && u < 0.82,
  size: (u) => (u > 0.5 && u < 0.82 ? 0.17 : u < 0.2 || u > 0.82 ? 0.16 : 0.12),
  alpha: (u) => (u < 0.2 ? 0.45 : 0.7),
};

export function makeFlow(count, path = gasPath, seed = 7) {
  const seeds = [], pos = new Float32Array(count * 6), col = new Float32Array(count * 6);
  let h = seed;
  const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) seeds.push({ u: (i + rnd()) / count, a: rnd() * TAU, f: rnd(), j: rnd(), v: 0.85 + rnd() * 0.3 });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  const mat = new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const mesh = new LineSegments(g, mat);
  mesh.frustumCulled = false;
  const heads = specks(count, 46);
  // a path may ask for specks along the streak's tail too, so a moving gust reads as one soft comet, not a dash
  const T = path.trail || 0, trail = T ? specks(count * T, 46) : null;

  const c = new Color(), a = [0, 0, 0], b = [0, 0, 0];
  // t: seconds of flow so far; bg: the stage colour (streaks fade into it); focus: Set of parts to keep bright, or null
  function update(t, bg, focus, gain, dark) {
    const hp = heads.pos, ht = heads.tint;
    for (let i = 0; i < count; i++) {
      const s = seeds[i], u = (((s.u + t * path.speed * s.v) % 1) + 1) % 1;
      path.place(u, s, a, t); path.place(Math.max(0, u - path.tail), s, b, t);
      if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > (path.reach || 1.5)) { b[0] = a[0]; b[1] = a[1]; b[2] = a[2]; } // a streak never spans a jump in the path
      if (path.skip && u < path.skip) { b[0] = a[0]; b[1] = a[1]; b[2] = a[2]; } // a streak has no tail until it has left the source
      const o = i * 6;
      pos[o] = a[0]; pos[o + 1] = a[1]; pos[o + 2] = a[2]; pos[o + 3] = b[0]; pos[o + 4] = b[1]; pos[o + 5] = b[2];
      path.tint(u, c, dark);
      let k = path.loop ? 1 : Math.min(1, u / 0.03, (1 - u) / 0.1); // fade in from outside air, out at the top
      if (focus && !focus.has(path.stage(u))) k *= 0.18;
      const boost = path.hot(u) ? gain : 1, hi = i * 3;
      hp[hi] = a[0]; hp[hi + 1] = a[1]; hp[hi + 2] = a[2];
      ht[hi] = c.r * boost; ht[hi + 1] = c.g * boost; ht[hi + 2] = c.b * boost;
      heads.size[i] = path.size(u) * (0.7 + s.j * 0.6) * (dark ? 1 : path.day || 1); // a path may want bigger specks by day
      heads.alpha[i] = Math.min(1, k * path.alpha(u) * (dark ? 1 : path.day || 1));
      if (trail) {
        const ha = heads.alpha[i], hs = heads.size[i];
        for (let j = 1; j <= T; j++) {
          const f = j / (T + 1), ti = i * T + j - 1, p3 = ti * 3;
          path.place(Math.max(0, u - path.tail * f), s, b, t);
          const jump = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > (path.reach || 1.5);
          trail.pos[p3] = b[0]; trail.pos[p3 + 1] = b[1]; trail.pos[p3 + 2] = b[2];
          trail.tint[p3] = ht[hi]; trail.tint[p3 + 1] = ht[hi + 1]; trail.tint[p3 + 2] = ht[hi + 2];
          trail.size[ti] = hs * (1 - f * 0.45);
          trail.alpha[ti] = jump ? 0 : ha * (1 - f) * 0.85;
        }
        path.place(Math.max(0, u - path.tail), s, b, t);
        if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > (path.reach || 1.5)) { b[0] = a[0]; b[1] = a[1]; b[2] = a[2]; }
      }
      c.lerp(bg, 1 - k);
      col[o] = c.r * boost; col[o + 1] = c.g * boost; col[o + 2] = c.b * boost;
      col[o + 3] = c.r * 0.55 + bg.r * 0.45; col[o + 4] = c.g * 0.55 + bg.g * 0.45; col[o + 5] = c.b * 0.55 + bg.b * 0.45;
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    heads.changed();
    if (trail) trail.changed();
  }
  return { path, mesh, material: mat, heads, trail, update };
}
