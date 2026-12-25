// Puts a moment of the game on the canvas: camera, dusk, light, and every layer in its order.
import { Mesh, vary, shade } from './mesh.js';
import { painter, Glows } from './gl.js';
import { palette, scenery, WARM } from './scenery.js';
import { things } from './things.js';
import { makeInes } from './ines.js';
import { T } from '../core/build.js';

const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);

export function makeStage(canvas, { calm = false } = {}) {
  const gl = painter(canvas);
  if (!gl) return null;
  const behind = new Mesh(), hers = new Mesh(), over = new Mesh(), light = new Glows(), glow = new Glows(), veil = new Mesh();
  let L = null, set = null, kept = null, moving = null, ines = null, cam = null, W = 1, H = 1, k = 1, flash = 0, jolt = 0, reach = 0, ends = 0, low = 0;
  const stage = { load, draw, size, happen, cam: () => cam, scale: () => k };
  return stage;

  function load(level) {
    if (kept) for (const q of Object.values(kept)) gl.drop(q);
    L = level; set = scenery(L); moving = things(L); ines = makeInes(); cam = null; ends = 0; flash = 0; jolt = 0;
    kept = Object.fromEntries(['far', 'mid', 'hills', 'near', 'back', 'land', 'front'].map((n) => [n, gl.keep(set[n])]));
  }
  // How much of the world shows: about 13 tiles across on an upright phone, 13 and a half tiles high on anything wide.
  // `low` is the part of the canvas under the thumbs, kept clear of anything that matters.
  function size(cssW, cssH, dpr, under = 0) {
    W = Math.round(cssW * dpr); H = Math.round(cssH * dpr); low = under * dpr;
    k = Math.min(W / (12.9 * T), (H - low) / (cssW > cssH ? 12.2 * T : 13.4 * T));
    if (cssW > cssH) k = Math.max(k, W / (27 * T));
    gl.size(W, H);
  }
  function happen(e, s) {
    moving.happen(e, s);
    if (e.k === 'strike' && cam && Math.abs(e.x - cam.x) < 600) { flash = calm ? 0.25 : 0.8; jolt = calm ? 0 : 3; }
    if (e.k === 'stuck' || e.k === 'thud' || e.k === 'hit' || e.k === 'beaten') jolt = calm ? 0 : 6;
    if (e.k === 'hurt') jolt = calm ? 0 : 4;
    if (e.k === 'back') cam = null;
  }

  // blowing snow closes in around her; lamps still show through it
  function blind(h, r) {
    const c = shade('#D5D0E4', '#5E6C9E', { lit: 90 }), rings = [[r * 0.5, 0], [r, 170], [r * 1.5, 236], [r * 9, 244]], cy = h.y - 24, N = 36;
    for (let j = 1; j < rings.length; j++) { const [a, ka] = rings[j - 1], [b, kb] = rings[j], u = vary(c, { a: ka }), v = vary(c, { a: kb }); for (let i = 0; i < N; i++) { const p = i / N * 6.28318, q = (i + 1) / N * 6.28318, at = (z, l) => [h.x + Math.cos(z) * l, cy + Math.sin(z) * l * 0.92]; veil.tri(at(p, a), at(q, a), at(p, b), u, u, v); veil.tri(at(q, a), at(q, b), at(p, b), u, v, v); } }
  }
  // ice grows in from the edges of the picture as she gets cold
  function frost(at, w, tl, cold) {
    const grow = Math.max(0, (cold - 0.25) / 0.75); if (!grow) return;
    const c = shade('#F4FAFF', '#BBD4F5', { lit: 0, a: 60 + 150 * grow }), e = vary(c, { a: 0 }), size = 1.1 * T * grow;
    for (const [n, len, spot] of [[Math.ceil(w / 11), w * 2, (u, d) => [at.x - w + u, at.y - tl + d]], [Math.ceil(w / 11), w * 2, (u, d) => [at.x - w + u, at.y + tl - d]], [Math.ceil(tl / 11), tl * 2, (u, d) => [at.x - w + d, at.y - tl + u]], [Math.ceil(tl / 11), tl * 2, (u, d) => [at.x + w - d, at.y - tl + u]]]) {
      const s = len / n; for (let i = 0; i < n; i++) { const k = Math.abs(Math.sin(i * 12.9898 + len) * 43758.5) % 1, d = size * (0.5 + k * 1.9); veil.tri(spot(i * s - s * 0.7, 0), spot(i * s + s * 1.7, 0), spot(i * s + s * (0.2 + k * 0.6), d), c, c, e); }
    }
  }

  // now, was: the rules' state after and before the last step; part: how far between them; dt: sixtieths since the last picture
  function draw(now, was, part, t, dt) {
    const h = { ...now.hero }, a = was.hero, near = Math.abs(h.x - a.x) < 40 && Math.abs(h.y - a.y) < 40;
    if (near) { h.x = mix(a.x, h.x, part); h.y = mix(a.y, h.y, part); }
    const mobs = now.mobs.map((m, i) => { const q = was.mobs[i]; return q && Math.abs(m.x - q.x) < 40 ? { x: mix(q.x, m.x, part), y: mix(q.y, m.y, part) } : m; });
    const boss = now.boss && Object.fromEntries(['x', 'y', 'bx', 'by'].map((q) => [q, mix(was.boss[q], now.boss[q], part)]));
    const ropes = now.ropes.map((q, i) => ({ a: mix(was.ropes[i].a, q.a, part), v: q.v })), sink = now.sink.map((q, i) => mix(was.sink[i], q, part));

    // the camera looks where she is going, and keeps still for small hops
    const half = W / k / 2, tall = H / k, room = low / k;
    let aimX = h.x + Math.max(-1, Math.min(1, (h.hang >= 0 ? (L.ropes[h.hang].dx ? h.vx / 6 : 0) : h.vx / 3.9) + (h.wire >= 0 ? h.wv / 5 : 0))) * half * 0.36 + (h.hang >= 0 && !L.ropes[h.hang].dx ? 0.6 : h.face) * half * 0.12;
    if (L.arena?.kind === 'heron' && now.boss.hp && now.boss.mode !== 'wait') aimX = h.x + Math.max(-half * 0.62, Math.min(half * 0.62, (boss.bx - h.x) * 0.5)); // keep the heron in the picture
    if (L.arena?.kind === 'collector' && ['call', 'sweep', 'down'].includes(now.boss.mode)) aimX = h.x + Math.max(-half * 0.6, Math.min(half * 0.6, (boss.x - h.x) * 0.5)); // and see the Collector coming
    const wantY = h.y - tall * (W > H ? 0.17 : 0.13) + room * 0.5;
    if (!cam) cam = { x: aimX, y: wantY, v: 0 };
    cam.x += (aimX - cam.x) * (1 - Math.pow(0.945, dt));
    const off = wantY - cam.y, slack = h.ground || h.wire >= 0 || h.hang >= 0 || now.done ? 0 : 58;
    if (Math.abs(off) > slack) cam.y += (off - Math.sign(off) * slack) * (1 - Math.pow(Math.abs(off) > 130 ? 0.86 : 0.93, dt));
    if (L.arena && now.boss.hp && now.boss.mode !== 'wait' && 2 * half < L.arena.x1 - L.arena.x0) cam.x = Math.max(L.arena.x0 + half - 60, Math.min(L.arena.x1 - half + 60, cam.x));
    const cx = Math.max(half, Math.min(L.w - half, cam.x));
    jolt *= Math.pow(0.86, dt); flash *= Math.pow(0.84, dt);
    const shot = { x: cx + Math.sin(t * 71) * jolt, y: cam.y + Math.cos(t * 83) * jolt, k };

    const gone = Math.max(0, Math.min(1, now.far / L.w)), dusk = L.dusk || [0, 0.7];
    const night = mix(dusk[0], dusk[1], ease(gone));
    if (now.done) ends = Math.min(1, ends + dt / 90); else ends = 0;
    reach = now.done ? mix(now.far, L.w * 1.6, ease(ends)) : now.far; // throwing the switch lights the rest of the hillside
    gl.look(shot, { night, t: calm ? 0 : t % 1000, reach, flash });

    behind.clear(); hers.clear(); over.clear(); light.clear(); glow.clear(); veil.clear();
    const x0 = shot.x - half - 20, x1 = shot.x + half + 20;
    for (const q of set.lamps) if (q.x > x0 - 240 && q.x < x1 + 240) { const on = Math.max(0, Math.min(1, (reach - q.from + 40) / 60)); if (on) { light.add(q.x, q.y, q.r, WARM, q.k * on); if (q.halo) glow.add(q.x, q.y, 46, WARM, 0.55 * on); } }
    const m2 = { t, tick: now.t - 1 + part, dt, x0, x1, y0: shot.y - tall / 2, y1: shot.y + tall / 2, hero: h, mobs, boss, ropes, sink };
    moving.draw(behind, over, light, glow, now, m2);
    ines.draw(hers, h, t, dt, h.hang >= 0 ? ropes[h.hang].a : 0, now.done);
    const p = ines.lamp, power = [0, 0.4, 0.75, 1.1][h.hp] * (0.35 + night * 0.65) * (h.hp === 1 ? 0.75 + 0.25 * Math.sin(t * 9) : 1);
    light.add(p.x + p.face * 70, p.y + 14, 170, [1, 0.86, 0.6], power * 0.75, 90); light.add(h.x, h.y - 24, 90, [1, 0.8, 0.6], 0.28 * power);
    glow.add(p.x, p.y, 15, [1, 0.88, 0.6], power * 0.9);
    const beam = (w, a2) => { const c = shade('#FFE7AE', '#FFE7AE', { lit: 0, a: a2 * power * (0.25 + night) }), e = { ...c, a: 0 }, L2 = 150; hers.tri([p.x, p.y], [p.x + p.face * L2, p.y - w + 16], [p.x + p.face * L2, p.y + w + 16], c, e, e); };
    if (!now.done) { beam(34, 34); beam(18, 34); }

    if (L.fog && !now.done) blind(h, L.fog * T);
    if (L.cold) frost(shot, half, tall / 2, 1 - h.heat);

    gl.lights(light);
    gl.sky({ ...(L.storm ? palette(L).storm : palette(L).sky), base: 0.3, sun: [0.7, mix(0.74, 0.2, Math.min(1, night * 1.7))], moon: [W > H ? 0.24 : 0.26, mix(0.4, 0.86, Math.max(0, (night - 0.4) / 0.6))] });
    gl.shapes(kept.far, 0.05, 0); gl.shapes(kept.mid, 0.13, 0); gl.shapes(kept.hills, 0.28, 0.12); gl.shapes(kept.near, 0.52, 0.25);
    gl.shapes(kept.back); gl.shapes(kept.land); gl.shapes(behind); gl.shapes(hers, 1, 0.3); gl.shapes(over); gl.shapes(kept.front); if (veil.count) gl.shapes(veil, 1, 0.25);
    gl.glows(glow);
  }
}
