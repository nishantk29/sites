// Ines, drawn new every frame from where her hands and feet have to be. Feet at 0, 0; she stands 46 units tall.
import { shade, tone, smooth } from './mesh.js';
import { canopy } from './things.js';

const K = {
  coat: shade('#D8402B', '#C94534', { lit: 120 }), coatDark: shade('#A12C28', '#8C2F3C', { lit: 120 }), coatLit: shade('#F0694A', '#E2674C', { lit: 120 }),
  leg: shade('#2B3350', '#1E2748', { lit: 120 }), legBack: shade('#222842', '#161E3A', { lit: 120 }), boot: shade('#3B2A2C', '#241E33', { lit: 120 }),
  skin: shade('#B5714C', '#97604F', { lit: 130 }), skinDark: shade('#8F5539', '#744A44', { lit: 130 }), hair: shade('#2A1C22', '#17142A', { lit: 90 }),
  hat: shade('#FFF4DC', '#D9DCEB', { lit: 110 }), hatDark: shade('#E2C9A2', '#A6ACC9', { lit: 110 }), strap: shade('#5B3B2E', '#453248'),
  pole: shade('#9A6A43', '#7C5E60', { lit: 130 }), copper: shade('#E08A4C', '#D98A58', { lit: 150 }), glove: shade('#F1C15A', '#CFA65C', { lit: 120 }), eye: shade('#1A1218'),
};
const knee = (a, b, l1, l2, bend) => { // two bones from a to b
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy) || 0.01), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [a[0] + dx / d * k - dy / d * h * bend, a[1] + dy / d * k + dx / d * h * bend];
};
const limb = (m, a, b, l1, l2, bend, w1, w2, k) => { const c = knee(a, b, l1, l2, bend); m.line([a, c], [w1, (w1 + w2) / 2], k, true); m.line([c, b], [(w1 + w2) / 2, w2], k, true); };

export function makeInes() {
  const braid = [0, 1, 2, 3, 4].map(() => ({ x: 0, y: 0, px: 0, py: 0 }));
  let lean = 0, squash = 0, sx = 1, first = true;
  return { draw, lamp: { x: 0, y: 0, face: 1 } };

  // h: the hero, x and y already placed between two steps; dt in sixtieths; tilt: how far the rope she hangs from leans
  function draw(m, h, t, dt, tilt = 0, done = 0) {
    const on = h.wire >= 0 || h.hang >= 0 || h.open, tail = h.hang >= 0 ? tilt * 7 * h.face : h.open ? h.vx * h.face * 0.5 : h.wv * h.face, air = !h.ground && !on, speed = Math.abs(h.vx), run = Math.min(1, speed / 3.4);
    const k = 1 - Math.pow(0.78, dt);
    lean += ((on ? Math.max(-0.5, Math.min(0.5, -tail * 0.055)) : h.ground ? run * 0.17 : 0.06 + h.vy * 0.012) - lean) * k;
    squash += ((h.land ? 0.11 * (h.land / 10) : air ? -0.05 : 0) - squash) * (1 - Math.pow(0.55, dt));
    sx += (h.face - sx) * (1 - Math.pow(0.6, dt)); if (Math.abs(sx) < 0.2) sx = h.face * 0.2;
    if (h.sore && h.safe && !h.stun && h.hp && (h.safe >> 2) % 3 === 0 && h.safe < 88 && !done) return; // just hurt: she flickers
    const f = h.face, ph = h.run / 9.2, breathe = Math.sin(t * 2.2) * (1 - run);
    m.at(h.x, h.y, 0, sx, 1 - squash);

    const hip = [0, -20 + (h.ground ? Math.abs(Math.sin(ph)) * -1.6 * run : 0) + (h.land > 4 ? 2 : 0)];
    const chest = [Math.sin(lean) * 14 + hip[0], hip[1] - Math.cos(lean) * 13.5 + breathe * 0.35];
    const head = [chest[0] + Math.sin(lean) * 6 + 1.2, chest[1] - 8.6];

    // feet
    let A, B;
    if (on) { const s = Math.sin(t * 3) * 1.5, d = -Math.max(-9, Math.min(9, tail)) * 1.1; A = [-2 + d + s, -1.5]; B = [4 + d * 0.7 - s, -5]; }
    else if (air) { const up = h.vy < 0; A = up ? [-9, -4.5] : [-6, -2]; B = up ? [8, -9.5] : [6, -4.5]; }
    else { const st = (p) => { const c = Math.cos(p), s = Math.sin(p); return [c * 10.5 * run - 0.5, -Math.max(0, s) * 8 * run]; }; A = st(ph); B = st(ph + Math.PI); if (run < 0.3) { A = [-4.6 + (A[0] + 0.5), A[1]]; B = [4.2 + (B[0] + 0.5), B[1]]; } }
    const leg = (hipAt, foot, c, boot) => { limb(m, hipAt, [foot[0], foot[1] - 3.4], 9.4, 9.4, -1, 6.4, 5, c); m.line([[foot[0] - 1.4, foot[1] - 5.6], [foot[0] - 0.8, foot[1] - 2.4]], [5.6, 5], boot, true); m.line([[foot[0] - 0.8, foot[1] - 2.2], [foot[0] + 4.2, foot[1] - 1.8]], [4.6, 3.6], boot, true); };
    const boot = h.boots ? K.glove : K.boot;
    leg([hip[0] - 1.4, hip[1]], A, K.legBack, h.boots ? tone(K.glove, 0.8) : tone(K.boot, 0.85));

    // where the pole is
    const sh = [chest[0] - 0.4, chest[1] + 1.4];
    let hand, tip, butt, hand2 = null;
    if (on) { hand = [head[0] + 2 - Math.abs(lean) * 2, -52]; tip = [1, -58]; butt = [4, -26]; hand2 = [2.6, -43]; }
    else if (h.swing) {
      const q = 1 - h.swing / 16, a = q < 0.2 ? -2.5 - q * 2 : -2.9 + Math.min(1, (q - 0.2) / 0.42) * 3.5; // back over the shoulder, then through
      hand = [sh[0] + Math.cos(a) * 11 + 3, sh[1] + Math.sin(a) * 11 + 2]; tip = [hand[0] + Math.cos(a) * 35, hand[1] + Math.sin(a) * 35]; butt = [hand[0] - Math.cos(a) * 9, hand[1] - Math.sin(a) * 9]; hand2 = [hand[0] - Math.cos(a) * 7, hand[1] - Math.sin(a) * 7];
      if (q > 0.24 && q < 0.78) { const arc = []; for (let i = 0; i <= 8; i++) { const b = a - i * 0.17; arc.push([sh[0] + 3 + Math.cos(b) * 45, sh[1] + 2 + Math.sin(b) * 45]); } m.line(arc, [7, 0.4], { ...K.hat, a: 120 }); }
    } else if (air) { hand = [sh[0] + 9, sh[1] - 3 - (h.vy < 0 ? 4 : 0)]; const a = -1.25; tip = [hand[0] + Math.cos(a) * 26, hand[1] + Math.sin(a) * 26]; butt = [hand[0] - Math.cos(a) * 16, hand[1] - Math.sin(a) * 16]; }
    else { const s = Math.sin(ph) * run; hand = [sh[0] + 7 + s * 1.6, sh[1] + 5]; const a = -2.62 + s * 0.05; tip = [hand[0] + Math.cos(a) * 34, hand[1] + Math.sin(a) * 34]; butt = [hand[0] - Math.cos(a) * 11, hand[1] - Math.sin(a) * 11]; } // carried on the shoulder
    if (done) { const q = Math.min(1, done / 24); hand = [sh[0] + 8, sh[1] + 6 - q * 4]; tip = [hand[0] + 1, hand[1] - 30]; butt = [hand[0] - 0.6, 0]; }

    if (h.open) { canopy(m, t); tip = [4, -56]; }
    else if (h.kite) for (const [q, c] of [[0, K.coatLit], [4.4, K.hat], [8.8, K.glove]]) m.line([[chest[0] - 9 - lean * 4, chest[1] - 4 + q], [chest[0] - 9 - lean * 6, chest[1] + q]], 6.4, c, true); // the kite rolled on her back

    // far arm
    const free = hand2 || (h.ground ? [sh[0] - 5 - Math.sin(ph) * 7 * run, sh[1] + 12 - Math.abs(Math.sin(ph)) * 2 * run] : [sh[0] - 11, sh[1] + 4]);
    limb(m, [sh[0] - 1, sh[1]], free, 7.2, 7.2, 1, 5.4, 4.4, K.coatDark); m.disc(free[0], free[1], 2.7, tone(K.glove, 0.85), 10);

    // the braid follows a step behind
    const wx = h.x + (head[0] - 5.4) * f, wy = h.y + head[1] + 1.5;
    if (first || Math.abs(braid[0].x - wx) > 60) { for (const b of braid) { b.x = b.px = wx - f * 2; b.y = b.py = wy; } first = false; }
    braid[0].x = wx; braid[0].y = wy;
    for (let i = 1; i < braid.length; i++) { const b = braid[i], vx = (b.x - b.px) * 0.86, vy = (b.y - b.py) * 0.86; b.px = b.x; b.py = b.y; b.x += vx * dt + Math.sin(t * 2 + i) * 0.03 * dt; b.y += vy * dt + 0.34 * dt * dt; }
    for (let j = 0; j < 3; j++) for (let i = 1; i < braid.length; i++) { const a = braid[i - 1], b = braid[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; b.x = a.x + dx / d * 4.1; b.y = a.y + dy / d * 4.1; }

    // body: a short work coat that flares with the run
    const kick = Math.min(5, speed * 1.1) + (air ? Math.max(-2, Math.min(5, h.vy * 0.5)) : 0), fl = Math.sin(ph * 2) * run;
    const nx = Math.cos(lean), ny = Math.sin(lean), P = (u, v) => [chest[0] + u * nx - v * -ny * -1, chest[1] + v * nx + u * ny * 0.5];
    leg([hip[0] + 1.2, hip[1]], B, K.leg, boot);
    m.fillDown(smooth([[chest[0] - 5.4, chest[1] - 1.5], [chest[0] + 1, chest[1] - 3.4], [chest[0] + 5.6, chest[1] - 0.4], [hip[0] + 6, hip[1] - 4], [hip[0] + 7 - kick * 0.2, hip[1] + 4.6], [hip[0] + 1, hip[1] + 5.4 + fl], [hip[0] - 7.4 - kick, hip[1] + 4.4 - kick * 0.45 + fl], [hip[0] - 6.4 - kick * 0.3, hip[1] - 4]], 4), K.coatLit, K.coat, chest[1] - 3, hip[1] + 3);
    m.line([[hip[0] - 6.7 - kick * 0.2, hip[1] - 2.6], [hip[0] + 6.6, hip[1] - 2.8]], 2.6, K.strap);
    m.line([[chest[0] + 4.8, chest[1]], [hip[0] - 4, hip[1] - 3]], 1.7, K.strap); // the strap of the coil
    for (const q of [4.7, 3, 1.5]) m.ring(hip[0] - 3.8, hip[1] + 1, q, 1.25, q === 3 ? tone(K.copper, 0.78) : K.copper, 14);

    // head
    m.reset();
    m.line(smooth(braid.map((b) => [b.x, b.y]), 3, true), [4.4, 2.2], K.hair, true); { const e = braid[4]; m.disc(e.x, e.y, 1.8, K.coatLit, 8); }
    m.at(h.x, h.y, 0, sx, 1 - squash);
    m.line([[chest[0] + 0.8, chest[1]], [head[0] - 0.4, head[1] + 3]], 4.4, K.skinDark);
    m.disc(head[0], head[1], 6.1, K.skin, 20, 6.5);
    m.tri([head[0] + 5.2, head[1] - 0.6], [head[0] + 8, head[1] + 1.7], [head[0] + 5.2, head[1] + 2.6], K.skin);
    m.fill(smooth([[head[0] - 6.4, head[1] - 3], [head[0] + 1.6, head[1] - 4], [head[0] - 0.6, head[1] + 0.4], [head[0] - 2, head[1] + 4.8], [head[0] - 5.6, head[1] + 4]], 3), K.hair);
    if (Math.sin(t * 0.9) > 0.988) m.line([[head[0] + 2.2, head[1] + 0.2], [head[0] + 4.4, head[1] + 0.3]], 0.9, K.eye); else m.disc(head[0] + 3.4, head[1] - 0.1, 1, K.eye, 8, 1.5);
    m.line([[head[0] + 2.2, head[1] - 2.2], [head[0] + 5, head[1] - 2.5]], 0.9, K.hair);
    // helmet, tilted with the run, and its lamp
    const hx = head[0] + 0.2, hy = head[1] - 2.7;
    m.fillDown(smooth([[hx - 7.6, hy + 0.6], [hx - 6.9, hy - 4.4], [hx - 2.6, hy - 8], [hx + 2.6, hy - 7.9], [hx + 6.3, hy - 4.2], [hx + 6.8, hy + 0.2]], 4), K.hat, K.hatDark, hy - 6, hy + 2);
    m.line([[hx - 8.2, hy + 1], [hx + 9.6, hy + 0.4]], [2.2, 2], K.hat, true); m.line([[hx - 1, hy - 8.2], [hx - 0.4, hy - 1]], 1.7, K.hatDark);
    m.disc(hx + 6.8, hy - 3, 2.9, K.strap, 12); m.disc(hx + 7.7, hy - 3, 2.1, { ...K.hat, d: [255, 236, 170], n: h.hp > 1 ? [255, 236, 170] : [170, 130, 110], lit: 0 }, 12);
    this.lamp.x = h.x + (hx + 9) * f; this.lamp.y = h.y + hy - 3; this.lamp.face = f;

    // pole, then the near arm over it
    m.line([butt, tip], 2.5, K.pole, true);
    const a = Math.atan2(tip[1] - butt[1], tip[0] - butt[0]), side = on ? 1 : -1; // a hook of copper on the end
    const hk = []; for (let i = 0; i <= 7; i++) { const b = a + side * (-1.5 + i * 0.52); hk.push([tip[0] + Math.cos(a) * 1 + Math.cos(b) * 4.2 + Math.cos(a + side * 1.57) * 4.2, tip[1] + Math.sin(a) * 1 + Math.sin(b) * 4.2 + Math.sin(a + side * 1.57) * 4.2]); }
    m.line(hk, [2.5, 1.7], K.copper, true);
    limb(m, sh, hand, 7.6, 7.6, on ? -1 : 1, 5.8, 4.6, K.coat); m.disc(hand[0], hand[1], 3, K.glove, 12);
    m.reset();
  }
}
