// Phone Help: a finger comes in, the red pen rings the thing to press, and it is fixed. Drawn with the site's own brush.
import { brush } from '../../../../phone-help/public/js/pen.js';
import { DRAWINGS } from '../../../../phone-help/public/js/drawings.js';
import { phone, hand, W, H } from '../../../../phone-help/public/js/draw.js';
import { card, dress } from './kit.js';

// The site's colours by day and by night (public/site.css), as the drawings name them.
const DAY = { pen: '#10161c', paper: '#fff', shell: '#10161c', mark: '#d8261c', good: '#0b7a3b', gold: '#e0a526', pop: '#ffd21f' };
const NIGHT = { pen: '#8fd2fb', paper: '#1c2c39', shell: '#8fd2fb', mark: '#ff5a48', good: '#4fc47a', gold: '#c98a1c', pop: '#7a5f08' };

// The brush answers in SVG. A canvas needs the same shapes as paths, so each drawing is read once and kept.
const read = (svg) => [...svg.replace(/<defs>.*?<\/defs>/gs, '').matchAll(/<(path|circle|rect) ([^>]*)>/g)].map(([, tag, rest]) => {
  const a = Object.fromEntries([...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])), p = tag === 'path' ? new Path2D(a.d) : new Path2D();
  if (tag === 'circle') p.arc(+a.cx, +a.cy, +a.r, 0, 7);
  if (tag === 'rect') p.roundRect(+a.x, +a.y, +a.width, +a.height, +a.rx || 0);
  return { p, fill: a.fill, line: a.stroke, wide: +a['stroke-width'] || 1 };
});
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);
const between = (t, a, b) => ease(clamp((t - a) / (b - a)));

const SIZE = 96, ACROSS = [30, 150], DOWN = [104, 250, 396];
const spot = (i) => [ACROSS[i % 2], DOWN[Math.floor(i / 2)]];
// What is on the screen, and which of them each visit asks about.
const SCREEN = ['mail', 'camera', 'wifi', 'bell', 'battery', 'lock'], VISITS = [3, 2, 4], TURN = 5.6;

/** The red pen: once round and a little past where it began, never a perfect circle. */
function ring(c, x, y, r, share, colour) {
  if (share <= 0) return;
  c.beginPath();
  for (let i = 0; i <= 60 * share; i++) { const a = -2.3 + (i / 60) * 6.9, k = 0.95 + (i / 60) * 0.12; c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k + Math.sin(a * 2) * 2); }
  Object.assign(c, { strokeStyle: colour, lineWidth: 11, lineCap: 'round', lineJoin: 'round' }); c.stroke();
}
/** The tick, drawn stroke by stroke in green over the whole screen. */
function tick(c, share, ink) {
  if (share <= 0) return;
  const at = [[54, 318], [118, 392], [228, 204]], first = clamp(share / 0.35), then = clamp((share - 0.35) / 0.65), on = (a, b, v) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v];
  c.beginPath(); c.moveTo(...at[0]); c.lineTo(...on(at[0], at[1], first)); if (then) c.lineTo(...on(at[1], at[2], then));
  Object.assign(c, { strokeStyle: ink.good, lineWidth: 40, lineCap: 'round', lineJoin: 'round' }); c.stroke();
}

export function mount(canvas, { dark = false } = {}) {
  return card((wide, high) => {
    dress(canvas, wide, high); canvas.width = wide; canvas.height = high;
    const c = canvas.getContext('2d'), ink = dark ? NIGHT : DAY;
    const colour = (v) => v?.replace(/^var\(--([\w-]+)\)$/, (_, name) => ink[name]);
    const lay = (parts) => { for (const { p, fill, line, wide: w } of parts) { if (fill && fill !== 'none') { c.fillStyle = colour(fill); c.fill(p); } if (line) { c.strokeStyle = colour(line); c.lineWidth = w; c.lineJoin = 'round'; c.stroke(p); } } };
    const body = read(phone({ os: 'google' }, '')), finger = read(hand(0));
    const signs = Object.fromEntries(SCREEN.map((n) => [n, read(brush(DRAWINGS[n]))]));
    const glass = new Path2D(); glass.roundRect(0, 0, W, H, 36);
    const drawSign = (name, [x, y], turn = 0) => { c.save(); c.translate(x + SIZE / 2, y + SIZE / 2); c.rotate(turn); c.scale(SIZE / 100, SIZE / 100); c.translate(-50, -50); lay(signs[name]); c.restore(); };

    const draw = (time) => {
      const t = time % TURN, visit = VISITS[Math.floor(time / TURN) % VISITS.length], [x, y] = spot(visit), at = [x + SIZE / 2, y + SIZE / 2];
      const come = between(t, 0.3, 1.2), go = between(t, 2.1, 3), press = between(t, 1.55, 1.7) - between(t, 1.85, 2), done = between(t, 2.5, 3.1) * (1 - between(t, 5, 5.4)), k = high / 676;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, wide, high);
      // It makes room for the hand, then stands in the middle.
      c.translate(wide * (0.5 - 0.17 * between(t, 0.1, 1.2) * (1 - between(t, 2.2, 3.2))), high / 2);
      c.scale(k, k); c.rotate(-0.07); c.translate(-W / 2, -H / 2);
      lay(body.slice(0, -1)); c.fillStyle = ink.paper; c.fill(glass); lay(body.slice(-1));
      SCREEN.forEach((name, i) => { const mine = i === visit; drawSign(name, spot(i), mine && t > 1.8 && t < 2.8 ? Math.sin((t - 1.8) * 22) * 0.14 * (2.8 - t) : 0); });
      if (done) { c.globalAlpha = Math.min(1, done * 2) * 0.86; c.fillStyle = ink.paper; c.fill(glass); c.globalAlpha = 1 - between(t, 5, 5.4); tick(c, clamp((t - 2.8) / 0.55), ink); c.globalAlpha = 1; }
      ring(c, ...at, 62, between(t, 0.8, 1.5) * (t < 2.5 ? 1 : 0), ink.mark);
      const away = (1 - come) + go;
      if (away < 1) { c.globalAlpha = clamp((1 - away) * 5); c.translate(at[0] + away * 420, at[1] + 14 + away * 90); c.rotate(-1.15); c.scale(1 - press * 0.05, 1 - press * 0.05); lay(finger); c.globalAlpha = 1; }
    };
    return { draw, destroy() { canvas.width = canvas.height = 1; } };
  });
}
