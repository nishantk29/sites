// How a grid battery works: one day on a battery site, from cheap midday power to the evening peak.
// The price curve is illustrative (shape only). The 82 percent round trip is the EIA 2019 fleet average.
const STEPS = [
  { ms: 4500, h: [0, 10] },
  { ms: 6500, h: [10, 14] },
  { ms: 3500, h: [14, 17] },
  { ms: 6500, h: [17, 21] },
  { ms: 5500, h: [21, 24], pose: 0.9 },
];
// Timeline player: one finite timeline, played once on load (unless reduced motion), with play, pause, step and replay.
// Nothing loops: when the timeline reaches its end it stops on the last step, and Replay starts it again.
const root = document.querySelector('[data-how]');
const svg = root.querySelector('svg');
const stepBtns = [...root.querySelectorAll('[data-step]')];
const capTitle = root.querySelector('[data-cap-title]');
const capText = root.querySelector('[data-cap-text]');
const count = root.querySelector('[data-count]');
const playBtn = root.querySelector('[data-play]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const labels = [...svg.querySelectorAll('.lbl')];

const starts = [];
let total = 0;
for (const s of STEPS) { starts.push(total); total += s.ms; }
let t = 0, playing = false, last = 0, raf = 0, shown = -1;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const stepAt = (time) => { let i = 0; while (i < STEPS.length - 1 && time >= starts[i + 1]) i++; return i; };

// Fit each label's box to its text once the font has loaded.
function fitLabels() {
  for (const g of labels) {
    const tx = g.querySelector('text'), r = g.querySelector('rect');
    const b = tx.getBBox();
    r.setAttribute('x', b.x - 10); r.setAttribute('y', b.y - 4);
    r.setAttribute('width', b.width + 20); r.setAttribute('height', b.height + 8);
    r.setAttribute('rx', 4);
  }
}

function render() {
  const i = stepAt(t);
  const p = clamp((t - starts[i]) / STEPS[i].ms, 0, 1);
  if (i !== shown) {
    shown = i;
    stepBtns.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    capTitle.textContent = stepBtns[i].textContent;
    capText.textContent = stepBtns[i].dataset.cap;
    count.textContent = `Step ${i + 1} of ${STEPS.length}`;
    for (const g of labels) g.classList.toggle('is-on', (g.dataset.on || '').split(' ').includes(String(i)));
    svg.dataset.step = i;
  }
  draw(t, i, p);
}

function frame(now) {
  if (!playing) return;
  t = Math.min(total, t + Math.min(64, now - last));
  last = now;
  render();
  if (t >= total) { setPlaying(false); return; }
  raf = requestAnimationFrame(frame);
}

function setPlaying(on) {
  playing = on && !reduce.matches;
  playBtn.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
  playBtn.querySelector('[data-label]').textContent = playing ? 'Pause' : 'Play';
  playBtn.querySelector('[data-i-play]').style.display = playing ? 'none' : '';
  playBtn.querySelector('[data-i-pause]').style.display = playing ? '' : 'none';
  cancelAnimationFrame(raf);
  if (playing) {
    if (t >= total) t = 0;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

// Paused or reduced motion: show each step at a moment that tells its story. Playing: run on from the start of the step.
function go(i) {
  i = clamp(i, 0, STEPS.length - 1);
  t = playing ? starts[i] : starts[i] + STEPS[i].ms * (STEPS[i].pose ?? 0.6);
  shown = -1;
  render();
}

root.querySelector('[data-prev]').addEventListener('click', () => go(stepAt(t) - 1));
root.querySelector('[data-next]').addEventListener('click', () => go(stepAt(t) + 1));
root.querySelector('[data-replay]').addEventListener('click', () => { t = 0; shown = -1; render(); setPlaying(true); });
playBtn.addEventListener('click', () => setPlaying(!playing));
stepBtns.forEach((b, k) => b.addEventListener('click', () => go(k)));
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });

function applyMotion() {
  root.classList.toggle('is-reduced', reduce.matches);
  if (reduce.matches) { setPlaying(false); go(stepAt(t)); }
}
reduce.addEventListener('change', applyMotion);

function start() {
  fitLabels();
  root.classList.add('is-ready');
  if (reduce.matches) { root.classList.add('is-reduced'); setPlaying(false); go(0); }
  else {
    t = 0; render();
    // Play once when the drawing first comes into view; after that only the buttons start it.
    const io = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { io.disconnect(); setPlaying(true); } }, { threshold: 0.35 });
    io.observe(svg);
  }
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
// Isometric runtime: the same camera as the static drawing, for the parts that move.
const PJ = JSON.parse(svg.dataset.p);
const RAD = Math.PI / 180, UNIT = Math.sqrt(1.6);
function isoPt([x, y, z]) {
  const a = PJ.a * RAD, e = PJ.e * RAD, kk = PJ.s * UNIT;
  return [PJ.o[0] + (x * Math.sin(a) - y * Math.cos(a)) * kk, PJ.o[1] + ((x * Math.cos(a) + y * Math.sin(a)) * Math.sin(e) - z * Math.cos(e)) * kk];
}
const f1 = (v) => v.toFixed(1);
const flows = {};
svg.querySelectorAll('[data-flow]').forEach((g) => {
  const p = g.querySelector('.flow-path');
  flows[g.dataset.flow] = { g, p, len: p.getTotalLength(), beads: [...g.querySelectorAll('.bead')] };
});
// Beads slide along a stream; phase is a time in seconds times a speed, reverse runs them backwards.
function setFlow(name, on, phase, reverse = false) {
  const f = flows[name];
  if (!f) return;
  f.g.style.opacity = on ? 1 : 0;
  if (!on) return;
  const n = f.beads.length;
  f.beads.forEach((b, i) => {
    let q = (((phase + i / n) % 1) + 1) % 1;
    if (reverse) q = 1 - q;
    const pt = f.p.getPointAtLength(q * f.len);
    b.setAttribute('cx', f1(pt.x)); b.setAttribute('cy', f1(pt.y));
  });
}
const spins = {};
svg.querySelectorAll('[data-spin]').forEach((g) => {
  spins[g.dataset.spin] = { g, c: g.dataset.c.split(',').map(Number), r: +g.dataset.r, axis: g.dataset.axis, n: +g.dataset.n };
  g.innerHTML = '<path class="blade"/>';
});
// Blades of a rotor seen in its own plane (axis z: lying flat; x or y: standing on that face).
function setSpin(name, angle) {
  const s = spins[name];
  if (!s) return;
  const [cx, cy, cz] = s.c, r = s.r;
  const on = (th, rr) => (s.axis === 'z' ? [cx + rr * Math.cos(th), cy + rr * Math.sin(th), cz] : s.axis === 'x' ? [cx, cy + rr * Math.cos(th), cz + rr * Math.sin(th)] : [cx + rr * Math.cos(th), cy, cz + rr * Math.sin(th)]);
  let d = '';
  for (let i = 0; i < s.n; i++) {
    const th = angle + (i * 2 * Math.PI) / s.n;
    const a = isoPt(on(th - 0.12, r * 0.2)), b = isoPt(on(th - 0.05, r)), c = isoPt(on(th + 0.3, r)), e = isoPt(on(th + 0.2, r * 0.2));
    d += `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}L${f1(c[0])} ${f1(c[1])}L${f1(e[0])} ${f1(e[1])}Z`;
  }
  s.g.firstChild.setAttribute('d', d);
}
const puffSets = [...svg.querySelectorAll('[data-puffs]')].map((g) => ({ g, o: g.dataset.puffs.split(',').map(Number), c: [...g.querySelectorAll('circle')], rise: +(g.dataset.rise || 60) }));
// Rising puffs (heat or vapour) that grow and fade; strength 0 hides them.
function setPuffs(strength, phase) {
  for (const s of puffSets) s.c.forEach((c, i) => {
    const q = (((phase + i / s.c.length) % 1) + 1) % 1;
    c.setAttribute('cx', f1(s.o[0] + Math.sin(q * 5 + i) * 6));
    c.setAttribute('cy', f1(s.o[1] - q * s.rise));
    c.setAttribute('r', f1(4 + q * 9));
    c.style.opacity = (strength * (1 - q) * 0.8).toFixed(2);
  });
}
// Battery page: the day clock, the rack window, the streams, the cooling fan and the price chart.
const RTE = 0.82;
const mods = [...svg.querySelectorAll('.mod')];
const chart = root.querySelector('[data-chart]');
const V = [0.35, 0.32, 0.3, 0.3, 0.32, 0.4, 0.55, 0.62, 0.52, 0.38, 0.25, 0.17, 0.13, 0.12, 0.15, 0.24, 0.42, 0.68, 0.92, 1, 0.86, 0.66, 0.5, 0.4, 0.35];
const CX = (h) => 40 + (h * 560) / 24, CY = (v) => 170 - v * 130;
chart.querySelector('[data-curve]').setAttribute('d', V.map((v, h) => (h ? 'L' : 'M') + f1(CX(h)) + ' ' + f1(CY(v))).join(''));
const cursor = chart.querySelector('[data-cursor]'), dot = chart.querySelector('[data-dot]');
const winIn = chart.querySelector('[data-win-in]'), winOut = chart.querySelector('[data-win-out]');
const rTime = root.querySelector('[data-r-time]'), rSoc = root.querySelector('[data-r-soc]'), rIn = root.querySelector('[data-r-in]'), rOut = root.querySelector('[data-r-out]');
const priceAt = (h) => { const a = Math.min(23, Math.floor(h)); return lerp(V[a], V[a + 1], h - a); };
const clockName = (h) => { const x = Math.floor(h) % 24; return x === 0 ? 'midnight' : x === 12 ? 'noon' : `${x % 12} ${x < 12 ? 'am' : 'pm'}`; };

// Rotors keep their own angle and speed, so they ease up and wind down instead of jumping between steps.
const turning = {};
let lastS = 0, stepDt = 0;
function tickClock(s) { stepDt = Math.min(0.05, Math.abs(s - lastS)); lastS = s; }
function spinAt(name, want, k = 2.2) {
  const o = turning[name] || (turning[name] = { a: 0, v: 0 });
  o.v += (want - o.v) * Math.min(1, stepDt * k);
  o.a += o.v * stepDt;
  setSpin(name, o.a);
}
function draw(time, i, p) {
  const h = lerp(STEPS[i].h[0], STEPS[i].h[1], p);
  const soc = [0, ease(p), 1, 1 - ease(p), 0][i];
  const into = i === 0 ? 0 : i === 1 ? 100 * ease(p) : 100;
  const outOf = i < 3 ? 0 : i === 3 ? 100 * RTE * ease(p) : 100 * RTE;
  const lit = Math.round(soc * mods.length);
  mods.forEach((m, k) => m.classList.toggle('on', k < lit));
  const s = time / 1000;
  tickClock(s);
  setFlow('solar', i === 1, s * 0.5);
  setFlow('out', i === 3, s * 0.45);
  spinAt('fan', i === 1 || i === 3 ? 5 : 0.5);
  setPuffs(i === 1 || i === 3 ? 1 : i === 4 ? 0.5 : 0, s * 0.6);
  const x = CX(h);
  cursor.setAttribute('x1', f1(x)); cursor.setAttribute('x2', f1(x));
  dot.setAttribute('cx', f1(x)); dot.setAttribute('cy', f1(CY(priceAt(h))));
  winIn.style.opacity = i >= 1 ? 1 : 0;
  winOut.style.opacity = i >= 3 ? 1 : 0;
  rTime.textContent = clockName(h);
  rSoc.textContent = `${Math.round(soc * 100)}%`;
  rIn.textContent = `${Math.round(into)} MWh`;
  rOut.textContent = i === 4 ? `${Math.round(outOf)} MWh, ${Math.round(100 - outOf)} lost as heat` : `${Math.round(outOf)} MWh`;
}
