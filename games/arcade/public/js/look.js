// The arcade's shared drawing kit: toy blocks like the ones on the front page, one coloured scene per game, and the short
// effects (chips, rings, a jolt). Everything still is drawn once and stamped, so a full board costs a frame very little.
// Nothing here touches a game's rules or its seeded random.
import { W, H, PAL } from './engine.js';

const mixed = new Map();
// k above 0 mixes toward white, below 0 toward black.
export function shade(hex, k) {
  const key = hex + k;
  if (!mixed.has(key)) {
    const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, a = Math.abs(k);
    mixed.set(key, '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * a).toString(16).padStart(2, '0')).join(''));
  }
  return mixed.get(key);
}
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill(); }
export function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

const stamps = new Map();
let S = 2; // the pixels in one playfield unit, read once a frame by scene()
export function stamp(c, name, x, y, w, h, paint) {
  const key = `${name}@${S.toFixed(3)}`;
  let s = stamps.get(key);
  if (!s) {
    if (stamps.size > 500) stamps.clear();
    s = document.createElement('canvas');
    s.width = Math.ceil(w * S); s.height = Math.ceil(h * S);
    const k = s.getContext('2d'); k.scale(S, S); paint(k);
    stamps.set(key, s);
  }
  c.drawImage(s, x, y, s.width / S, s.height / S);
}
// The ground of a playfield. Call it first in every draw.
export function scene(c, name, paint) {
  S = Math.max(0.5, Math.abs(c.getTransform().a));
  stamp(c, `scene:${name}`, 0, 0, W, H, paint);
}

// One toy block: a darker lip under it and a light edge on top. `studs` marks how many more hits it takes.
export function block(c, x, y, w, h, color, { r = Math.min(w, h) * 0.22, studs = 0 } = {}) {
  stamp(c, `block:${color}:${w}:${h}:${r}:${studs}`, x, y, w, h, (k) => {
    const lip = Math.max(2, Math.min(w, h) * 0.14);
    k.fillStyle = shade(color, -0.36); rr(k, 0, 0, w, h, r);
    k.fillStyle = color; rr(k, 0, 0, w, h - lip, r);
    k.fillStyle = shade(color, 0.42); rr(k, r * 0.9, lip * 0.55, w - r * 1.8, Math.max(1.2, lip * 0.5), lip);
    k.fillStyle = shade(color, -0.52);
    for (let i = 0; i < studs; i++) dot(k, w / 2 + (i - (studs - 1) / 2) * 9, (h - lip) / 2 + 1, 2.6);
  });
}
export function ball(c, x, y, r, color = PAL.paper) {
  const d = r * 2;
  stamp(c, `ball:${color}:${r}`, x - r, y - r, d, d, (k) => {
    k.fillStyle = shade(color, -0.3); dot(k, r, r, r);
    k.fillStyle = color; k.beginPath(); k.arc(r, r * 0.86, r * 0.86, 0, 7); k.fill();
    k.fillStyle = '#FFFFFF'; dot(k, r * 0.7, r * 0.55, r * 0.2);
  });
}
// A fading tail behind a moving ball: `past` holds its last few places, oldest first.
export function tail(c, past, r, color = PAL.paper) {
  c.fillStyle = color;
  past.forEach((p, i) => { c.globalAlpha = ((i + 1) / past.length) * 0.28; dot(c, p.x, p.y, r * (0.4 + (0.5 * (i + 1)) / past.length)); });
  c.globalAlpha = 1;
}
export const ease = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;
// Frames of 1/60 s since this was last asked, for anything that moves only on screen.
export function clock() {
  let last = 0;
  return () => { const now = performance.now(), n = Math.min(50, last ? now - last : 0) / (1000 / 60); last = now; return n; };
}

const MOST = 150; // chips at once, so a big clear never slows a phone
export function effects(calm) {
  const chips = [], rings = [], tick = clock();
  let jolt = 0;
  const add = (x, y, color, n, power) => { for (let i = 0; i < n && chips.length < MOST; i++) { const a = Math.random() * 6.28, v = power * (0.3 + Math.random() * 0.7); chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.35, s: 3 + Math.random() * 4, a, t: 0, life: 26 + Math.random() * 22, color }); } };
  return {
    burst(x, y, color, n = 7, power = 3) { if (!calm) add(x, y, color, n, power); },
    ring(x, y, color = PAL.paper, r = 24) { if (!calm && rings.length < 12) rings.push({ x, y, r, color, t: 0 }); },
    jolt(n = 7) { if (!calm) jolt = Math.max(jolt, n); },
    // a level cleared: chips from both sides
    cheer(colors = [PAL.clay, PAL.barley, PAL.pine, PAL.sky, PAL.lilac]) { if (!calm) colors.forEach((k, i) => { add(W * 0.2, H * 0.45, k, 12, 8); add(W * 0.8, H * 0.45, colors[(i + 2) % colors.length], 12, 8); }); },
    // move the playfield by the jolt; call inside save() and restore()
    shift(c) { if (jolt > 0.3) c.translate(Math.sin(jolt * 9) * jolt * 0.6, Math.cos(jolt * 7) * jolt * 0.6); },
    draw(c) {
      const n = tick();
      jolt = jolt > 0.3 ? jolt * 0.86 ** n : 0;
      for (let i = rings.length - 1; i >= 0; i--) {
        const o = rings[i]; o.t += n / 18; if (o.t >= 1) { rings.splice(i, 1); continue; }
        c.globalAlpha = (1 - o.t) * 0.7; c.strokeStyle = o.color; c.lineWidth = 3 * (1 - o.t) + 0.5; c.beginPath(); c.arc(o.x, o.y, 4 + o.r * ease(o.t), 0, 7); c.stroke();
      }
      for (let i = chips.length - 1; i >= 0; i--) {
        const p = chips[i]; p.t += n; if (p.t >= p.life) { chips.splice(i, 1); continue; }
        p.vy += 0.2 * n; p.vx *= 0.985 ** n; p.x += p.vx * n; p.y += p.vy * n; p.a += 0.12 * n;
        const k = Math.min(1, (p.life - p.t) / 12) * p.s;
        c.globalAlpha = 1; c.fillStyle = p.color; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillRect(-k / 2, -k / 2, k, k); c.restore();
      }
      c.globalAlpha = 1;
    },
  };
}
