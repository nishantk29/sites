// Dash Hollow: Burr, a small round runner, rolls through the hollow on momentum. Slopes speed it up or slow it down,
// loops need speed to get round, pits and thorns end the run. One thumb: press to jump, hold for a higher jump.
// 300 seeded levels: longer runs, pits from 3, thorns from 8, loops from 12, springs from 20. Original code and art.
import { W, H, PAL, rng, label, levelSeed } from '../engine.js';

export const meta = {
  id: 'dashhollow', name: 'Dash Hollow', accent: '#A7C47A',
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
  const kinds = ['hill', 'dip', ...(n >= 3 ? ['pit'] : []), ...(n >= 8 ? ['thorn'] : []), ...(n >= 12 ? ['loop'] : []), ...(n >= 20 ? ['spring'] : [])];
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
  const got = new Set(), passed = new Set();
  let held = false, frames = 0, dust = [];
  g.info = () => `Level ${level}  ${Math.min(100, Math.round((p.x / spec.end) * 100))}%  Seeds ${g.seeds}`;
  const jump = () => { if (p.ground && !p.loop) { p.vy = -JUMP; p.ground = false; sfx.blip(420, 0.05, 'triangle'); } };
  g.act = (name, down) => { if (name !== 'jump') return; if (down && !held) jump(); held = down; };
  g.pointer = (x, y, phase) => { if (phase === 'down') g.act('jump', true); else if (phase === 'up' || phase === 'cancel') g.act('jump', false); };
  const fail = () => { g.over = true; sfx.blip(120, 0.3, 'sawtooth'); };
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
      if (gy != null && p.y >= gy && p.vy >= 0 && p.y - gy < 30) { p.y = gy; p.vy = 0; p.ground = true; dust = calm ? [] : [{ x: p.x, t: 10 }]; }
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
      if (Math.abs(p.x - s.x) < 16 && Math.abs(p.y - BR - sy) < 26) { got.add(i); g.seeds++; g.score += 20; sfx.blip(980, 0.03); }
    });
    if (p.x >= spec.end) { g.cleared = true; g.over = true; g.stars = starsFor(frames, spec.par); g.score += 500 + g.stars * 200; sfx.blip(880, 0.2, 'triangle'); }
  };
  g.draw = (c) => {
    const cam = Math.max(0, p.x - 110);
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    // far ridge: a slow parallax band
    c.fillStyle = 'rgba(167,196,122,.08)'; c.beginPath(); c.moveTo(0, H);
    for (let sx = 0; sx <= W; sx += 20) c.lineTo(sx, 300 + Math.sin((sx + cam * 0.3) / 70) * 24); c.lineTo(W, H); c.fill();
    for (const s of spec.ground) {
      if (s.x1 < cam - 10 || s.x0 > cam + W + 10) continue;
      c.fillStyle = '#2f3a26'; c.beginPath(); c.moveTo(s.x0 - cam, s.y0); c.lineTo(s.x1 - cam, s.y1); c.lineTo(s.x1 - cam, H); c.lineTo(s.x0 - cam, H); c.fill();
      c.strokeStyle = '#A7C47A'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x0 - cam, s.y0); c.lineTo(s.x1 - cam, s.y1); c.stroke();
    }
    for (const l of spec.loops) { if (Math.abs(l.x - cam - W / 2) > W) continue; const gy = groundAt(spec, l.x); c.strokeStyle = '#A7C47A'; c.lineWidth = 6; c.beginPath(); c.arc(l.x - cam, gy - l.r, l.r, 0, 7); c.stroke(); }
    c.fillStyle = PAL.clay;
    for (const t of spec.thorns) { if (t.x + t.w < cam || t.x > cam + W) continue; for (let k = 0; k < t.w; k += 12) { const gy = groundAt(spec, t.x + k) ?? BASE; c.beginPath(); c.moveTo(t.x + k - cam, gy); c.lineTo(t.x + k + 6 - cam, gy - 14); c.lineTo(t.x + k + 12 - cam, gy); c.fill(); } }
    for (const s of spec.springs) { const gy = groundAt(spec, s.x) ?? BASE; c.fillStyle = PAL.barley; c.fillRect(s.x - 12 - cam, gy - 6, 24, 6); }
    spec.seeds.forEach((s, i) => { if (got.has(i) || Math.abs(s.x - cam - W / 2) > W) return; const sy = (groundAt(spec, s.x) ?? BASE) - s.dy; c.fillStyle = PAL.barley; c.beginPath(); c.ellipse(s.x - cam, sy, 4, 6, 0.5, 0, 7); c.fill(); });
    const fx = spec.end - cam; if (fx < W + 20) { const gy = groundAt(spec, spec.end) ?? BASE; c.fillStyle = PAL.paper; c.fillRect(fx, gy - 60, 3, 60); c.fillStyle = PAL.barley; c.fillRect(fx + 3, gy - 60, 22, 14); }
    for (const d of dust) { if (d.t-- <= 0) continue; c.fillStyle = `rgba(244,239,230,${d.t / 20})`; c.beginPath(); c.arc(d.x - cam - 6, p.y - 2, 10 - d.t / 2, 0, 7); c.fill(); }
    // Burr: a round runner with a band and one eye; rolls as it moves
    let bx = p.x - cam, by = p.y - BR, rot = p.spin;
    if (p.loop) { const a = p.loop.a, cx = p.loop.x - cam, cy = p.loop.y - p.loop.r; bx = cx + Math.sin(a) * (p.loop.r - BR); by = cy + Math.cos(a) * (p.loop.r - BR); rot = -a; }
    c.save(); c.translate(bx, by); c.rotate(calm ? 0 : rot);
    c.fillStyle = '#A7C47A'; c.beginPath(); c.arc(0, 0, BR, 0, 7); c.fill();
    c.fillStyle = PAL.ink; c.fillRect(-BR, -3, BR * 2, 6);
    c.fillStyle = PAL.paper; c.beginPath(); c.arc(5, -1, 2.5, 0, 7); c.fill();
    c.restore();
    c.fillStyle = 'rgba(244,239,230,.15)'; c.fillRect(20, 18, W - 40, 4);
    c.fillStyle = '#A7C47A'; c.fillRect(20, 18, (W - 40) * Math.min(1, p.x / spec.end), 4);
    if (frames < 90 && !g.over) label(c, 'Press to jump', W / 2, 60, { size: 17, color: PAL.iron, align: 'center' });
  };
  g.debug = () => ({ p, spec });
  return g;
}
