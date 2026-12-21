// How a nuclear plant works: fission heats water, steam spins a turbine, the generator feeds the grid, the condenser and tower shed the rest.
const STEPS = [
  { ms: 5000 },
  { ms: 5000 },
  { ms: 5000 },
  { ms: 5000 },
  { ms: 6000, pose: 0.7 },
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
// Nuclear page: rods lift and the core heats, then each loop starts in turn and keeps running.
const rodsG = svg.querySelector('[data-rods]');
const core = svg.querySelector('[data-core]');
const upBy = (dz) => { const a = isoPt([0, 0, 0]), b = isoPt([0, 0, dz]); return `translate(${f1(b[0] - a[0])} ${f1(b[1] - a[1])})`; };
const rTemp = root.querySelector('[data-r-heat]'), rOut = root.querySelector('[data-r-elec]'), rLost = root.querySelector('[data-r-lost]');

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
  const lift = i === 0 ? ease(p) : 1;
  rodsG.setAttribute('transform', upBy(lift * 14));
  core.style.opacity = (0.35 + 0.65 * lift).toFixed(2);
  core.classList.toggle('is-hot', lift > 0.5);
  setFlow('primary', i >= 1, s * 0.4);
  setFlow('steam', i >= 2, s * 0.35);
  spinAt('rotor', i >= 2 ? 7 : 0, 1.4);
  setFlow('grid', i >= 3, s * 0.4);
  setFlow('feed', i >= 4, s * 0.3);
  setFlow('cool', i >= 4, s * 0.35);
  setFlow('cool2', i >= 4, s * 0.35);
  for (const name of Object.keys(spins)) if (name.startsWith('fan')) spinAt(name, i >= 4 ? 5 : 0);
  setPuffs(i >= 4 ? Math.min(1, (i === 4 ? p * 3 : 1)) : 0, s * 0.45);
  const heat = Math.round(lift * 100);
  rTemp.textContent = `${heat}`;
  rOut.textContent = i >= 3 ? '33' : '0';
  rLost.textContent = i >= 4 ? '67' : i >= 3 ? '67' : '0';
}
