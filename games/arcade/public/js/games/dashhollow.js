// Dash Hollow: Burr, a small round runner, rolls through the hollow on momentum. Slopes speed it up or slow it down,
// loops need speed to get round, pits and thorns end the run. One thumb: press to jump, hold for a higher jump.
// 300 seeded levels: longer runs, pits from 1, thorns from 8, loops from 12, springs from 20. Original code and art.
import { W, H, PAL, rng, label, levelSeed } from '../engine.js';
import { scene, shade, rr, dot, block, effects } from '../look.js';

export const meta = {
  id: 'dashhollow', name: 'Dash Hollow', accent: '#A7C47A', field: '#1F4A5C',
  peek: { at: 0.72, play: (g) => { for (let i = 0; i < 75; i++) g.step(); } },
  how: ['Burr runs by itself. Press anywhere to jump; hold for a higher jump.', 'Downhill builds speed and uphill spends it. A loop needs a fast run-up; too slow and Burr rolls back to try again.', 'Clear pits and thorns, reach the flag. Seeds along the way add to the score; a quick run earns more stars.'],
  keyHelp: 'Keys: Space jumps.',
  levels: true,
  keys: { jump: [' ', 'ArrowUp', 'w', 'Enter'] },
  buttons: [{ act: 'jump', label: 'Jump', hold: true }],
};

export const BASE = 400, CRUISE = 3.6, MAXV = 9, GRAV = 0.42, JUMP = 8.6, LOOP_MIN = 5.6, BR = 12;
// Level n: ground pieces from left to right (pits are gaps), thorns, loops, springs and seeds. Every pit, thorn and spring
// follows a flat run-up, and every loop follows a downhill, so each can be met at speed.
export function levelSpec(n) {
  const r = rng(levelSeed('dashhollow', n));
  const ground = [], thorns = [], loops = [], springs = [], seeds = [];
  let x = 0, y = BASE;
  const flat = (len) => { ground.push({ x0: x, x1: x + len, y0: y, y1: y }); x += len; };
  const slope = (len, dy) => { const ny = Math.max(260, Math.min(470, y + dy)); ground.push({ x0: x, x1: x + len, y0: y, y1: ny }); x += len; y = ny; };
  const length = Math.min(9000, 2200 + n * 30);
  flat(360);
  const kinds = ['hill', 'dip', 'pit', ...(n >= 8 ? ['thorn'] : []), ...(n >= 12 ? ['loop'] : []), ...(n >= 20 ? ['spring'] : [])];
  while (x < length) {
    const k = kinds[Math.floor(r() * kinds.length)];
    if (k === 'hill') { const h = 40 + r() * 70; slope(160 + r() * 120, -h); flat(40 + r() * 80); slope(160 + r() * 120, h); }
    else if (k === 'dip') { const h = 40 + r() * 70; slope(160 + r() * 100, h); flat(40 + r() * 60); slope(160 + r() * 100, -h); }
    else if (k === 'pit') { flat(140); const w = 60 + Math.floor(r() * Math.min(50, 10 + n / 4)); x += w; flat(120); }
    else if (k === 'thorn') { flat(140); thorns.push({ x, w: 24 + Math.floor(r() * Math.min(36, n / 6)) }); flat(140); }
    else if (k === 'loop') { if (y > 330) { slope(300, 300 - y); flat(80); } slope(280, 140); flat(60); loops.push({ x, r: 64 }); flat(160); slope(220, -80); }
    else if (k === 'spring') { flat(140); springs.push({ x: x - 50 }); flat(220); }
    if (r() < 0.7) for (let i = 0; i < 3; i++) seeds.push({ x: x - 60 - i * 28, dy: 46 + i * 6 });
  }
  flat(400);
  return { ground, thorns, loops, springs, seeds, end: x - 200, par: Math.round(((x - 200) / CRUISE) * 0.92), seed: levelSeed('dashhollow', n) };
}
export function groundAt(spec, x) {
  for (const g of spec.ground) if (x >= g.x0 && x <= g.x1) return g.y0 + ((g.y1 - g.y0) * (x - g.x0)) / Math.max(1, g.x1 - g.x0);
  return null;
}
export const starsFor = (frames, par) => (frames <= par ? 3 : frames <= par * 1.35 ? 2 : 1);

export function create({ level = 1, sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const spec = levelSpec(level);
  const g = { score: 0, over: false, best, level, cleared: false, stars: 0, seeds: 0 };
  const p = { x: 80, y: BASE, vx: CRUISE * 0.6, vy: 0, ground: true, loop: null, spin: 0 };
  const got = new Set(), passed = new Set(), puff = [];
  let held = false, frames = 0;
  const fx = g.fx = effects(calm);
  g.info = () => `Level ${level}  ${Math.min(100, Math.round((p.x / spec.end) * 100))}%  Seeds ${g.seeds}`;
  const camOf = (part) => Math.max(0, p.x - (p.loop ? 0 : p.vx * (1 - part)) - 110);
  const jump = () => { if (p.ground && !p.loop) { p.vy = -JUMP; p.ground = false; sfx.blip(420, 0.05, 'triangle'); } };
  g.act = (name, down) => { if (name !== 'jump') return; if (down && !held) jump(); held = down; };
  g.pointer = (x, y, phase) => { if (phase === 'down') g.act('jump', true); else if (phase === 'up' || phase === 'cancel') g.act('jump', false); };
  const fail = () => { g.over = true; g.fell = true; fx.jolt(10); fx.burst(p.x - camOf(1), Math.min(H - 10, p.y - BR), '#A7C47A', 20, 5); sfx.blip(120, 0.3, 'sawtooth'); };
  g.step = () => {
    if (g.over) return;
    frames++;
    if (p.loop) {
      // round the loop: the angle runs at the current speed; Burr comes out where it went in, still moving
      p.loop.a += p.vx / p.loop.r; p.vx = Math.max(LOOP_MIN - 0.4, p.vx - 0.01);
      if (p.loop.a >= Math.PI * 2) { p.loop = null; p.x += 2; sfx.blip(760, 0.08, 'triangle'); }
      return;
    }
    if (p.ground) {
      const gy0 = groundAt(spec, p.x - 2), gy1 = groundAt(spec, p.x + 2);
      const up = gy0 != null && gy1 != null ? (gy0 - gy1) / 4 : 0; // positive going uphill
      p.vx += (p.vx < CRUISE ? 0.1 : -0.012) - up * 0.14;
      p.vx = Math.max(-MAXV, Math.min(MAXV, p.vx));
      p.x += p.vx;
      const gy = groundAt(spec, p.x);
      if (gy == null) { p.ground = false; p.vy = -up * p.vx; }
      else p.y = gy;
    } else {
      if (!held && p.vy < -3) p.vy = -3; // let go early for a short hop
      p.vy += GRAV; p.x += p.vx; p.y += p.vy;
      const gy = groundAt(spec, p.x);
      if (gy != null && p.y >= gy && p.vy >= 0 && p.y - gy < 30) { p.y = gy; p.vy = 0; p.ground = true; for (const d of [-1, 1]) puff.push({ x: p.x + d * 6, y: p.y, vx: d * 0.9, t: 0 }); }
    }
    p.spin += p.vx / BR;
    if (p.y > H + 60) return fail();
    for (const l of spec.loops) {
      const k = 'l' + l.x;
      if (p.ground && p.vx > 0 && !passed.has(k) && p.x >= l.x && p.x - p.vx < l.x) {
        if (p.vx >= LOOP_MIN) { p.loop = { ...l, a: 0, y: p.y }; passed.add(k); }
        else { p.x = l.x - 1; p.vx = -Math.max(1.2, p.vx * 0.6); sfx.blip(180, 0.06); }
      }
    }
    for (const t of spec.thorns) if (p.x + BR * 0.6 > t.x && p.x - BR * 0.6 < t.x + t.w && p.y > (groundAt(spec, p.x) ?? BASE) - 14) return fail();
    for (const s of spec.springs) if (p.ground && Math.abs(p.x - s.x) < 14) { p.vy = -JUMP * 1.45; p.ground = false; sfx.blip(620, 0.08, 'triangle'); }
    spec.seeds.forEach((s, i) => {
      if (got.has(i)) return;
      const sy = (groundAt(spec, s.x) ?? BASE) - s.dy;
      if (Math.abs(p.x - s.x) < 16 && Math.abs(p.y - BR - sy) < 26) { got.add(i); g.seeds++; fx.burst(s.x - camOf(1), sy, PAL.barley, 5, 2.4); fx.ring(s.x - camOf(1), sy, PAL.barley, 16); g.score += 20; sfx.blip(980, 0.03); }
    });
    if (p.x >= spec.end) { g.cleared = true; g.over = true; g.stars = starsFor(frames, spec.par); g.score += 500 + g.stars * 200; sfx.blip(880, 0.2, 'triangle'); }
  };
  // Hills far off move slower than the ones near; trees stand on the near ones.
  const hills = (c, cam, rate, y, tall, wide, color, trees) => {
    const at = (sx) => y + Math.sin((sx + cam * rate) / wide) * tall + Math.sin((sx + cam * rate) / (wide * 0.41)) * tall * 0.3;
    c.fillStyle = color; c.beginPath(); c.moveTo(0, H);
    for (let sx = 0; sx <= W; sx += 12) c.lineTo(sx, at(sx));
    c.lineTo(W, H); c.fill();
    if (!trees) return;
    for (let k = Math.floor((cam * rate) / 74); k * 74 - cam * rate < W + 30; k++) {
      const x = k * 74 + ((k * 37) % 29) - cam * rate, h = 26 + ((k * 53) % 19), g0 = at(x) + 5;
      c.fillRect(x - 2, g0 - 10, 4, 12); dot(c, x, g0 - h * 0.75, h * 0.36); dot(c, x - h * 0.2, g0 - h * 0.5, h * 0.3); dot(c, x + h * 0.22, g0 - h * 0.5, h * 0.28);
    }
  };
  g.draw = (c, part = 1) => {
    const back = 1 - part, vx = p.loop ? 0 : p.vx * back, cam = camOf(part), GRASS = '#A7C47A', EARTH = '#3C2C2A';
    scene(c, 'dash', (k) => { k.fillStyle = meta.field; k.fillRect(0, 0, W, H); k.fillStyle = shade(meta.field, 0.12); dot(k, 270, 130, 74); k.fillStyle = '#F6E3B0'; dot(k, 270, 130, 42); });
    c.save(); fx.shift(c);
    hills(c, cam, 0.12, 300, 26, 88, shade(meta.field, -0.16), false);
    hills(c, cam, 0.3, 352, 20, 64, shade(meta.field, -0.36), true);
    const near = (x, pad = 40) => x > cam - pad && x < cam + W + pad;
    for (const s of spec.springs) if (near(s.x)) { const gy = groundAt(spec, s.x) ?? BASE; c.strokeStyle = PAL.iron; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 4; k++) c.lineTo(s.x - cam + (k % 2 ? 7 : -7), gy - 1 - k * 3); c.stroke(); block(c, s.x - 14 - cam, gy - 16, 28, 8, PAL.barley, { r: 4 }); }
    for (const t of spec.thorns) if (near(t.x)) for (let k = 0; k < t.w; k += 12) { const gy = (groundAt(spec, t.x + k) ?? BASE) + 1, x = t.x + k - cam; c.fillStyle = shade(PAL.clay, -0.35); c.beginPath(); c.moveTo(x, gy); c.lineTo(x + 6, gy - 17); c.lineTo(x + 12, gy); c.fill(); c.fillStyle = PAL.clay; c.beginPath(); c.moveTo(x, gy); c.lineTo(x + 6, gy - 17); c.lineTo(x + 7, gy); c.fill(); }
    for (const l of spec.loops) if (near(l.x, 90)) { const gy = groundAt(spec, l.x); c.strokeStyle = shade(GRASS, -0.45); c.lineWidth = 11; c.beginPath(); c.arc(l.x - cam, gy - l.r + 2, l.r + 3, 0, 7); c.stroke(); c.strokeStyle = GRASS; c.lineWidth = 6; c.beginPath(); c.arc(l.x - cam, gy - l.r, l.r + 2, 0, 7); c.stroke(); }
    // the ground: earth with a thick turf edge. Pieces that touch are drawn as one, so no seams show on a slope
    for (let i = 0; i < spec.ground.length;) {
      const run = [spec.ground[i++]];
      while (i < spec.ground.length && spec.ground[i].x0 <= run[run.length - 1].x1 + 0.01) run.push(spec.ground[i++]);
      const see = run.filter((s) => s.x1 > cam - 30 && s.x0 < cam + W + 30);
      if (!see.length) continue;
      const a = see[0], z = see[see.length - 1], pts = [[a.x0, a.y0], ...see.map((s) => [s.x1, s.y1])];
      const line = (dy) => { c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x - cam, y + dy) : c.moveTo(x - cam, y + dy))); };
      c.fillStyle = EARTH; line(0); c.lineTo(z.x1 - cam, H); c.lineTo(a.x0 - cam, H); c.fill();
      c.save(); c.clip();
      c.fillStyle = shade(EARTH, 0.09); for (let k = Math.floor(cam / 46); k * 46 < cam + W + 20; k++) { const y = groundAt(spec, k * 46); if (y != null) rr(c, k * 46 - cam, y + 34 + ((k * 31) % 60), 14 + ((k * 17) % 10), 7, 4); }
      c.lineJoin = 'round'; c.strokeStyle = shade(GRASS, -0.42); c.lineWidth = 30; line(0); c.stroke(); c.strokeStyle = GRASS; c.lineWidth = 18; line(0); c.stroke();
      c.restore();
    }
    spec.seeds.forEach((s, i) => { if (got.has(i) || !near(s.x)) return; const sy = (groundAt(spec, s.x) ?? BASE) - s.dy + (calm ? 0 : Math.sin(frames / 16 + i) * 2.5), x = s.x - cam; c.fillStyle = shade(PAL.barley, -0.35); c.beginPath(); c.ellipse(x, sy + 1.5, 5.5, 8, 0.5, 0, 7); c.fill(); c.fillStyle = PAL.barley; c.beginPath(); c.ellipse(x, sy, 5.5, 7.5, 0.5, 0, 7); c.fill(); c.fillStyle = shade(PAL.barley, 0.6); c.beginPath(); c.ellipse(x - 1.5, sy - 2.5, 1.3, 2.4, 0.5, 0, 7); c.fill(); });
    const flag = spec.end - cam;
    if (flag < W + 40) { const gy = groundAt(spec, spec.end) ?? BASE, wave = calm ? 0 : Math.sin(frames / 12) * 3; c.fillStyle = PAL.paper; rr(c, flag, gy - 84, 5, 84, 2); c.fillStyle = PAL.clay; c.beginPath(); c.moveTo(flag + 5, gy - 82); c.quadraticCurveTo(flag + 22, gy - 86 + wave, flag + 40, gy - 78 + wave); c.lineTo(flag + 40, gy - 56 + wave); c.quadraticCurveTo(flag + 22, gy - 62 + wave, flag + 5, gy - 58); c.fill(); }
    c.fillStyle = PAL.paper;
    for (let i = puff.length - 1; i >= 0; i--) { const d = puff[i]; if (++d.t > 16 || calm) { puff.splice(i, 1); continue; } c.globalAlpha = 0.5 * (1 - d.t / 16); dot(c, d.x + d.vx * d.t - cam, d.y - 3 - d.t * 0.3, 3 + d.t / 4); }
    c.globalAlpha = 1;
    // Burr rolls, but its face stays the right way up
    let bx = p.x - vx - cam, by = p.y - (p.ground ? 0 : p.vy * back) - BR, rot = p.spin;
    if (p.loop) { const a = p.loop.a - (p.vx / p.loop.r) * back, cx = p.loop.x - cam, cy = p.loop.y - p.loop.r; bx = cx + Math.sin(a) * (p.loop.r - BR); by = cy + Math.cos(a) * (p.loop.r - BR); rot = -a; }
    if (!g.fell) {
      c.save(); c.translate(bx, by);
      c.save(); c.rotate(calm ? 0 : rot); c.fillStyle = shade(PAL.clay, -0.25);
      for (let k = 0; k < 9; k++) { c.rotate((Math.PI * 2) / 9); c.beginPath(); c.moveTo(-4.5, -BR); c.lineTo(0, -BR - 5); c.lineTo(4.5, -BR); c.fill(); }
      c.restore();
      c.fillStyle = PAL.clay; dot(c, 0, 0, BR + 1); c.fillStyle = shade(PAL.clay, 0.35); c.beginPath(); c.ellipse(-3, -7, 5, 2.4, -0.4, 0, 7); c.fill();
      c.fillStyle = '#FFFFFF'; dot(c, 3, -2, 3.8); dot(c, 9, -2, 3.2); c.fillStyle = PAL.ink; dot(c, 4.4, -1.6, 1.9); dot(c, 9.9, -1.6, 1.7);
      c.strokeStyle = PAL.ink; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.arc(5, 3, 3.4, 0.2, 2.4); c.stroke();
      c.restore();
    }
    fx.draw(c);
    c.restore();
    c.fillStyle = shade(meta.field, -0.45); rr(c, 20, 16, W - 40, 8, 4);
    c.fillStyle = GRASS; rr(c, 20, 16, Math.max(8, (W - 40) * Math.min(1, p.x / spec.end)), 8, 4);
    if (frames < 120 && !g.over && !g.still) label(c, 'Press to jump', W / 2, 54, { size: 17, align: 'center' });
  };
  g.debug = () => ({ p, spec });
  return g;
}
