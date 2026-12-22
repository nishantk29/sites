// The player: runs the clock, points the camera, and wires the buttons to the engine.
import { createRenderer } from '../engine/gl.js';
import { view, project } from '../engine/camera.js';
import { buildArmy, poseAt, chapterAt, smooth } from '../engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE } from './battle.js';
import { layFloor, buildFigures } from './mosaic.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), canvas = $('field'), labelBox = $('labels');
const play = $('play'), scrub = $('scrub'), speed = $('speed'), follow = $('follow'), names = $('names');
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Where the camera stands in each chapter.
const SHOTS = [
  { x: -2, z: 5, dist: 188, yaw: 0, pitch: 0.92 },
  { x: -28, z: -8, dist: 128, yaw: -0.3, pitch: 0.78 },
  { x: 0, z: 0, dist: 122, yaw: 0.06, pitch: 0.86 },
  { x: 0, z: 2, dist: 118, yaw: 0.24, pitch: 0.95 },
  { x: 0, z: -2, dist: 120, yaw: -0.12, pitch: 1.0 },
  { x: 0, z: 0, dist: 130, yaw: 0, pitch: 1.14 },
];
const WHOLE = { x: 0, z: 0, dist: 235, yaw: 0, pitch: 1.05 };

const army = buildArmy(UNITS);
let t = 0, playing = false, clock = 0, last = 0, chapter = -1, dirty = true, visible = true;
let cam = { ...(still.matches ? SHOTS[0] : WHOLE) };
let auto = true;

const renderer = createRenderer(canvas);
if (!renderer) {
  stage.classList.add('is-flat');
} else {
  start();
}

function start() {
  const floor = renderer.floor(layFloor());
  const figures = buildFigures(army);
  const troops = renderer.moving(figures.max);
  const tags = army.filter((u) => u.label).map((u) => {
    const el = document.createElement('div');
    el.className = `tag tag--${u.side}`;
    el.innerHTML = `<b></b><span></span>`;
    el.firstChild.textContent = u.label;
    el.lastChild.textContent = u.who || '';
    labelBox.append(el);
    return { u, el };
  });

  function resize() {
    const r = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(stage.clientWidth * r);
    canvas.height = Math.round(stage.clientHeight * r);
    dirty = true;
  }
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  resize();

  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!visible || document.hidden) return;
    const moving = !still.matches;
    if (moving) clock += dt;
    if (playing) {
      t = Math.min(DURATION, t + dt * Number(speed.value));
      if (t >= DURATION) setPlaying(false);
      sync();
    }
    if (auto) {
      const goal = SHOTS[chapterAt(CHAPTERS, t)];
      const k = moving ? 1 - Math.exp(-dt * 1.2) : 1;
      for (const key in goal) cam[key] += (goal[key] - cam[key]) * k;
    }
    if (still.matches && !playing && !dirty) return;
    dirty = false;
    const n = figures.frame(t, clock);
    renderer.update(troops, figures.data, n);
    const { viewProj, eye } = view(cam, canvas.width / canvas.height);
    renderer.draw([floor, troops], { viewProj, eye, time: clock, dusk: smooth(Math.min(1, Math.max(0, (t - 55) / 45))) });
    label(viewProj);
  }

  function label(m) {
    const w = stage.clientWidth, h = stage.clientHeight;
    const placed = [];
    for (const { u, el } of tags) {
      const pose = poseAt(u.keys, t);
      const left = u.figures.filter((f) => f.falls > t).length / u.figures.length;
      const p = names.checked && left > 0.3 && project(m, pose.x + u.tag[0], 3, pose.z + u.tag[1]);
      const shown = p && p[0] > 0.02 && p[0] < 0.98 && p[1] > 0.04 && p[1] < 0.97;
      el.hidden = !shown;
      if (!shown) continue;
      const bw = el.offsetWidth, bh = el.offsetHeight;
      const x = Math.min(w - bw - 4, Math.max(4, p[0] * w - bw / 2));
      let y = p[1] * h - bh;
      // Step a label down past any it would sit on.
      for (const q of placed) if (x < q.x + q.w && x + bw > q.x && y < q.y + q.h && y + bh > q.y) y = q.y + q.h + 2;
      placed.push({ x, y, w: bw, h: bh });
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }

  // Drag to look around, pinch or scroll with Ctrl to come closer. Taking the camera stops it following.
  const fingers = new Map();
  let spread = 0;
  const own = () => { auto = false; follow.setAttribute('aria-pressed', 'false'); dirty = true; };
  const zoom = (by) => { own(); cam.dist = Math.min(290, Math.max(45, cam.dist * by)); };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); spread = 0; });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { fingers.delete(e.pointerId); spread = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const dx = e.clientX - was[0], dy = e.clientY - was[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (spread) zoom(spread / d);
      spread = d;
    } else {
      own();
      cam.yaw -= dx * 0.006;
      cam.pitch = Math.min(1.5, Math.max(0.4, cam.pitch + dy * 0.005));
    }
  });
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.01)); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
    if (turn) { own(); cam.yaw += turn[0]; cam.pitch = Math.min(1.5, Math.max(0.4, cam.pitch + turn[1])); }
    else if (e.key === '+' || e.key === '=') zoom(0.88);
    else if (e.key === '-') zoom(1.14);
    else if (e.key === ' ') setPlaying(!playing);
    else return;
    e.preventDefault();
  });
  $('closer').addEventListener('click', () => zoom(0.82));
  $('farther').addEventListener('click', () => zoom(1.22));
  follow.addEventListener('click', () => { auto = !auto; follow.setAttribute('aria-pressed', String(auto)); dirty = true; });
  names.addEventListener('change', () => { dirty = true; });
  requestAnimationFrame(draw);
}

function setPlaying(on) {
  if (on && t >= DURATION) seek(0);
  playing = on;
  play.textContent = on ? 'Pause' : t >= DURATION ? 'Play again' : 'Play the battle';
}

function seek(to) {
  t = Math.min(DURATION, Math.max(0, to));
  dirty = true;
  sync();
  if (!playing) setPlaying(false);
}

function sync() {
  scrub.value = String(t);
  const i = chapterAt(CHAPTERS, t);
  scrub.setAttribute('aria-valuetext', CHAPTERS[i].title);
  if (i === chapter) return;
  chapter = i;
  $('phase').textContent = `${i + 1} of ${CHAPTERS.length}`;
  $('title').textContent = CHAPTERS[i].title;
  $('text').textContent = CHAPTERS[i].text;
  $('prev').disabled = i === 0;
  $('next').disabled = i === CHAPTERS.length - 1;
}

// Stepping to a chapter shows its moment a little way in, once the movement it describes has happened.
const moment = (i) => (i === 0 ? 0 : i === CHAPTERS.length - 1 ? DURATION : CHAPTERS[i + 1].t - 1);
const step = (by) => {
  setPlaying(false);
  seek(moment(Math.min(CHAPTERS.length - 1, Math.max(0, chapter + by))));
};
scrub.max = String(DURATION);
play.addEventListener('click', () => setPlaying(!playing));
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
scrub.addEventListener('input', () => { setPlaying(false); seek(Number(scrub.value)); });
$('scale').textContent = String(MEN_PER_FIGURE);
sync();
