// How hydropower works: water held high falls through a penstock and spins a turbine; pumped storage runs it backwards at night.
const STEPS = [
  { ms: 4000 },
  { ms: 5000 },
  { ms: 5500 },
  { ms: 5000 },
  { ms: 7000, pose: 0.6 },
];
const GEO = {"Y0":-95,"Y1":60,"UP":{"x0":-195,"x1":-62},"LOW":{"x0":70,"x1":195}};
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
// Hydro page: lake levels drawn live, streams and the runner reverse in the pumped storage step.
const lakeUp = svg.querySelector('[data-lake="up"]').children, lakeLow = svg.querySelector('[data-lake="low"]').children;
const night = svg.querySelector('[data-night]'), moon = svg.querySelector('[data-moon]');
const rUp = root.querySelector('[data-r-up]'), rMode = root.querySelector('[data-r-mode]'), rFlow = root.querySelector('[data-r-flow]');
const poly = (list) => 'M' + list.map((q) => isoPt(q).map(f1).join(' ')).join('L') + 'Z';
function lakes(up, low) {
  const { Y0, Y1, UP, LOW } = GEO;
  lakeUp[0].setAttribute('d', poly([[UP.x0, Y1, 0], [UP.x1, Y1, 0], [UP.x1, Y1, up], [UP.x0, Y1, up]]));
  lakeUp[1].setAttribute('d', poly([[UP.x0, Y0, up], [UP.x1, Y0, up], [UP.x1, Y1, up], [UP.x0, Y1, up]]));
  lakeLow[0].setAttribute('d', poly([[LOW.x0, Y1, 0], [LOW.x1, Y1, 0], [LOW.x1, Y1, low], [LOW.x0, Y1, low]]));
  lakeLow[1].setAttribute('d', poly([[LOW.x1, Y0, 0], [LOW.x1, Y1, 0], [LOW.x1, Y1, low], [LOW.x1, Y0, low]]));
  lakeLow[2].setAttribute('d', poly([[LOW.x0, Y0, low], [LOW.x1, Y0, low], [LOW.x1, Y1, low], [LOW.x0, Y1, low]]));
}
let drained = 0;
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
  const s = time / 1000;
  tickClock(s);
  // how far the upper lake has run down: 0 full, 1 at its low point
  const d = i === 0 ? 0 : i <= 3 ? (i - 1 + p) / 3 : 1 - ease(p);
  lakes(92 - d * 14, 12 + d * 14);
  const back = i === 4;
  setFlow('pen', i >= 1, s * 0.5, back);
  setFlow('tail', i >= 3 || back, s * 0.4, back);
  setFlow('grid', i >= 2, s * 0.4, back);
  spinAt('runner', i >= 2 ? (back ? -6 : 6) : 0, 1.6);
  night.style.opacity = back ? Math.min(0.5, p * 2).toFixed(2) : '0';
  moon.style.opacity = back ? Math.min(1, p * 4).toFixed(2) : '0';
  rUp.textContent = d < 0.02 ? 'full' : back ? 'refilling' : 'falling';
  rMode.textContent = back ? 'pumping' : i >= 2 ? 'generating' : 'idle';
  rFlow.textContent = back ? 'from the grid' : i >= 2 ? 'to the grid' : 'none';
}
