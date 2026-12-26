// The front page's picture, brought to life: one light leaves the plant, runs along the wire and ends at the lamp in the
// house. One thing moves at a time, each part's name is marked as the light reaches it, and one line of words above the
// picture says what is going on. It plays once and stops. The buildings are pictures (tools/web/front draws them); this
// draws only what changes: the wire, the windows and the wind turbines.
import POINTS from './town-points.js';

/** When each part has the stage, in seconds, and what is said meanwhile. */
export const STEPS = [
  { part: 'make', from: 0, say: 'Plants turn fuel, wind or sun into electricity.' },
  { part: 'move', from: 3.6, say: 'High wires carry it a long way, fast.' },
  { part: 'keep', from: 8.2, say: 'Operators match supply to use, every second.' },
  { part: 'pay', from: 11.8, say: 'It reaches your home. The meter counts it.' },
  { part: 'run', from: 16, say: 'Regulators and lawmakers set the rules.' },
];
export const END = 19.6, LAST = 'Tap a part to see how it works.';
const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

/** Everything the picture shows t seconds in: how far along the wire the light is, and how bright each part's windows are. */
export function at(t) {
  const now = t >= END ? null : STEPS.findLast((s) => t >= s.from);
  return {
    part: now?.part ?? null, say: now?.say ?? LAST,
    toKeep: ease((t - 3.6) / 4.4), toHome: ease((t - 11.8) / 2),
    lit: { make: ease((t - 0.3) / 0.9), keep: ease((t - 8.1) / 0.7), pay: ease((t - 13.7) / 0.7), run: ease((t - 16.3) / 0.8) },
  };
}

/** The wire as a list of { x, y, along }, along running from 0 at the plant to 1 at the meter. */
export function wire({ line, size }) {
  let far = 0;
  const pts = line.map(([x, y], i) => { if (i) far += Math.hypot((x - line[i - 1][0]) * size[0], (y - line[i - 1][1]) * size[1]); return { x, y, along: far }; });
  return pts.map((p) => ({ ...p, along: p.along / far }));
}
export const alongAt = (pts, [x, y]) => pts.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)).along;

const load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };

export async function start(box) {
  const pic = box.querySelector('.town__pic'), still = pic.querySelector('img'), say = box.querySelector('.dash__lede'), press = box.querySelector('.town__play'), ground = box.querySelector('.town__ground');
  const names = Object.fromEntries([...box.querySelectorAll('.town__names a')].map((a) => [a.dataset.part, a]));
  const wide = matchMedia('(min-width: 640px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = pic.appendChild(document.createElement('canvas')), g = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true');
  let L, pts, stop, lit, rotor, t = calm.matches ? END : 0, spin = 0.5, floods = 0, playing = false, seen = false, last = 0;

  const draw = () => {
    if (!lit) return;
    const W = canvas.width, H = canvas.height, s = at(t), X = (x) => x * W / 100, Y = (y) => y * H / 100, u = W / L.span;
    g.clearRect(0, 0, W, H);
    for (const [k, [a, b, c, d]] of Object.entries(L.lit)) {
      const pad = k === 'pay' ? 12 : 1.5, x = X(Math.max(0, a - pad)), y = Y(Math.max(0, b - pad)), w = X(Math.min(100, c + pad)) - x, h = Y(Math.min(100, d + pad)) - y, f = lit.naturalWidth / W;
      g.globalAlpha = s.lit[k]; if (s.lit[k]) g.drawImage(lit, x * f, y * f, w * f, h * f, x, y, w, h);
    }
    g.globalAlpha = 1;
    const r = u * 1.75; // blades as long as in the pictures further down
    L.hubs.forEach(([x, y], i) => { g.save(); g.translate(X(x), Y(y)); g.rotate(spin + i); g.drawImage(rotor, -r * 1.05, -r * 1.05, r * 2.1, r * 2.1); g.restore(); });
    const head = s.toKeep * stop + s.toHome * (1 - stop), run = pts.filter((p) => p.along <= head), next = pts[run.length];
    if (next && run.length) { const p = run.at(-1), k = (head - p.along) / (next.along - p.along); run.push({ x: p.x + (next.x - p.x) * k, y: p.y + (next.y - p.y) * k }); }
    const thick = Math.max(W / 420, 2.6 * (W / canvas.clientWidth));
    if (s.lit.make) {
      g.lineCap = g.lineJoin = 'round'; g.beginPath(); run.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.y)));
      for (const [w, c] of [[4, 'rgba(255,176,58,.22)'], [1, '#ffc65c']]) { g.lineWidth = thick * w; g.strokeStyle = c; g.stroke(); }
      const p = run.at(-1), big = thick * 6, glow = g.createRadialGradient(X(p.x), Y(p.y), 0, X(p.x), Y(p.y), big);
      glow.addColorStop(0, '#fffbe8'); glow.addColorStop(0.28, '#ffe08a'); glow.addColorStop(0.36, 'rgba(255,190,80,.5)'); glow.addColorStop(1, 'rgba(255,170,50,0)');
      g.globalAlpha = t >= END ? 0 : s.lit.make; g.fillStyle = glow; g.fillRect(X(p.x) - big, Y(p.y) - big, big * 2, big * 2); g.globalAlpha = 1;
    }
    if (floods > 0) for (const [x, y] of L.floods) {
      const big = u * 1.1, glow = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), big); glow.addColorStop(0, '#fff'); glow.addColorStop(0.2, 'rgba(255,255,255,.75)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow; g.fillRect(X(x) - big, Y(y) - big, big * 2, big * 2);
    }
  };
  const tell = () => {
    const s = at(t), words = floods > 0 ? '49 league games unbeaten. Arsenal, 2003 to 2004.' : s.say;
    if ((t > 0 || floods > 0) && say.textContent !== words) say.textContent = words;
    for (const [k, a] of Object.entries(names)) a.classList.toggle('is-now', t > 0 && k === s.part);
    press.textContent = playing ? 'Pause' : t >= END ? 'Replay' : 'Play';
  };
  const tick = (ms) => {
    const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
    if (floods > 0) floods -= dt;
    if (playing && seen) { t = Math.min(END, t + dt); spin += dt * 1.6 * Math.min(1, t, Math.max(0.05, (END - t) / 2)); if (t >= END) playing = false; }
    draw(); tell();
    if (seen && (playing || floods > 0)) requestAnimationFrame(tick);
  };
  const go = () => { last = performance.now(); requestAnimationFrame(tick); };
  const lay = async () => {
    const kind = wide.matches ? 'wide' : 'tall';
    L = POINTS[kind]; pts = wire(L); stop = alongAt(pts, L.stops.storage); lit = null;
    [lit, rotor] = await Promise.all([load(`/img/town/${kind}-lit.webp`), load('/img/town/rotor.webp'), still.decode().catch(() => {})]);
    size();
  };
  const size = () => { const k = Math.min(devicePixelRatio || 1, 2.5); canvas.width = Math.round(pic.clientWidth * k); canvas.height = Math.round(pic.clientHeight * k); draw(); };

  await lay();
  wide.addEventListener('change', lay);
  new ResizeObserver(size).observe(pic);
  press.addEventListener('click', () => { if (!playing && t >= END) t = 0; playing = !playing; tell(); if (playing) go(); });
  ground.addEventListener('click', () => { const idle = !(playing && seen) && floods <= 0; floods = 5; if (idle) go(); });
  press.hidden = ground.hidden = false; tell();
  if (!calm.matches) setTimeout(() => { if (t === 0 && !playing) { playing = true; go(); } }, 2200); // time to read the opening line
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) go(); }, { threshold: 0.15 }).observe(pic);
}

if (globalThis.document) start(document.querySelector('.town'));
