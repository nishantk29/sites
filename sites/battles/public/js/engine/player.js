// The player: runs the clock, points the camera, and wires the page's buttons to a battle. It knows nothing about any
// one battle or style. A battle page calls mountPlayer({ battle, art, shots, whole }); NOTES.md has the full contract.
import { view, project } from './camera.js';
import { buildArmy, poseAt, chapterAt } from './timeline.js';

// closest and farthest bound how near the visitor may zoom; lowest and highest bound the tilt (radians from the ground).
// A battle whose own shots go nearer or lower than the defaults passes its own limits. `keen` is how quickly the camera closes
// on its shot; a battle that works out every frame of its own camera (glide.js) passes a high number. `wide` is for a battle
// seen from among the men: the view over the whole field that Farther draws back and up to. Closer comes down the same way.
// How far down a label must go to sit on none of those already placed. Highest first, so a step never lands on one already passed.
export function clearOf(placed, { x, y, w, h }) {
  for (const q of placed.toSorted((a, b) => a.y - b.y)) if (x < q.x + q.w && x + w > q.x && y < q.y + q.h && y + h > q.y) y = q.y + q.h + 2;
  return y;
}

/** Moves a camera to a new distance, in step with how much of the way to the wide view that is. */
export function drawBack(cam, dist, wide) {
  const part = (d) => { const u = Math.min(1, Math.max(0, Math.log(d / 8) / Math.log(wide.dist / 8))); return u * u * (3 - 2 * u) * 0.98; };
  const k = (1 - part(dist)) / (1 - part(cam.dist)), to = (name, end) => { cam[name] = end + (cam[name] - end) * k; };
  to('x', wide.x); to('z', wide.z); to('pitch', wide.pitch); if (cam.y !== undefined) to('y', wide.y ?? 0);
  cam.dist = dist;
}

export function mountPlayer({ battle, art, shots, whole = shots[0], wide = null, seed, closest = 45, farthest = wide ? wide.dist : 290, lowest = 0.4, highest = 1.5, keen = 1.2 }) {
  const { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE, PACE = [] } = battle;
  const SHOTS = shots, WHOLE = whole;
  // How fast battle time runs: 1, or slower inside a battle's slow moments ({ t0, t1, rate }), eased in and out so it never lurches.
  const paceAt = (at) => {
    let r = 1;
    for (const p of PACE) { const k = Math.min(1, Math.max(0, Math.min(at - p.t0, p.t1 - at) / (p.ease ?? 0.8))); r = Math.min(r, 1 + (p.rate - 1) * k * k * (3 - 2 * k)); }
    return r;
  };
  // A shot that has a `to` glides towards it over its chapter, so the camera can move through a moment instead of waiting for it.
  const shotAt = (i) => {
    const s = SHOTS[i];
    if (!s.to) return s;
    const a = CHAPTERS[i].t, b = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].t : DURATION, p = Math.min(1, Math.max(0, (t - a) / (b - a))), e = p * p * (3 - 2 * p);
    const g = { ...s }; delete g.to;
    for (const key in s.to) g[key] = s[key] + (s.to[key] - s[key]) * e;
    return g;
  };
  // A battle told as a story (story.js) has no slider, speed or camera buttons: each one missing is a spare nobody sees.
  const $ = (id) => document.getElementById(id) ?? (spare[id] ??= document.createElement(id === 'scrub' || id === 'names' ? 'input' : 'button')), spare = {};
  const stage = $('stage'), canvas = $('field'), labelBox = $('labels');
  const play = $('play'), scrub = $('scrub'), speed = $('speed'), follow = $('follow'), names = $('names');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const army = buildArmy(UNITS, seed);
  let t = 0, playing = false, clock = 0, last = 0, chapter = -1, dirty = true, again = false, visible = true, scrolled = -1e9, blank = true, drawn = false, stop = DURATION, rate = 0;
  let cam = { ...(still.matches ? SHOTS[0] : WHOLE) };
  let auto = true, shift = 0, lift = 0, covered = () => false;

  // The art draws the picture. No scene means this browser cannot draw it; the words below still tell the battle.
  const scene = art.create(canvas, army);
  // Art that finishes loading something after the first frame (a font, a picture) calls scene.onchange to be redrawn.
  if (scene) scene.onchange = () => { dirty = true; };
  if (!scene) {
    stage.classList.add('is-flat');
  } else {
    start();
  }

  function start() {
    const tags = army.filter((u) => u.label).map((u) => {
      const el = document.createElement('div');
      el.className = `tag tag--${u.side}`;
      el.innerHTML = `<b></b><span></span>`;
      el.firstChild.textContent = u.label;
      el.lastChild.textContent = u.who || '';
      labelBox.append(el);
      // Everyone who falls, in order, so that counting who is left does not go through the whole army in every frame.
      return { u, el, lost: u.figures.map((f) => f.falls).filter(Number.isFinite).sort((a, b) => a - b), size: null, push: null };
    });
    // Sizes are asked of the page once and kept: asking in every frame makes it lay itself out in every frame.
    let stageW = 0, stageH = 0;
    const forget = () => { for (const tag of tags) tag.size = null; dirty = true; };
    document.fonts?.ready.then(forget); document.fonts?.addEventListener?.('loadingdone', forget);

    function resize() {
      // Heavier art asks for fewer points to draw, so that it keeps moving smoothly on a phone.
      const r = Math.min(scene.maxRatio || 2, devicePixelRatio || 1);
      stageW = stage.clientWidth; stageH = stage.clientHeight; forget();
      canvas.width = Math.round(stageW * r);
      canvas.height = Math.round(stageH * r);
      shift = Number(getComputedStyle(stage).getPropertyValue('--picture-shift')) || 0;
      lift = Number(getComputedStyle(stage).getPropertyValue('--picture-lift')) || 0;
      dirty = blank = true; // a canvas given a new size is wiped
    }
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
    resize();

    addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
    function draw(now) {
      requestAnimationFrame(draw);
      // Battle time follows the real clock even on a slow device; the cap only covers a tab that was away.
      const gap = now - last || 0, dt = Math.min(0.25, gap / 1000);
      last = now;
      if (!visible || document.hidden) return;
      // While the page scrolls, a battle that is not playing holds still, so that the scroll has the whole phone to itself.
      if (!playing && !blank && now - scrolled < 150) return;
      const moving = !still.matches;
      const pace = moving ? paceAt(t) : 1;
      if (moving) clock += dt * pace;
      if (playing) {
        t = Math.min(stop, t + dt * pace * (rate || Number(speed.value) || 1)); // "Read along" plays at normal speed; the lessons helper holds it at each step
        if (t >= stop) setPlaying(false);
        sync();
      }
      if (auto) {
        const goal = shotAt(chapterAt(CHAPTERS, t));
        const k = moving ? 1 - Math.exp(-dt * keen) : 1;
        for (const key in goal) cam[key] += (goal[key] - cam[key]) * k;
      }
      // A page that lays another picture over the whole stage can say so, and the stage skips drawing what is hidden. With
      // motion turned off it keeps asking, so that the picture underneath is right when the other one lifts.
      // Such a picture is drawn twice: WebKit may keep a single drawing back until the next one, and show the step before.
      if (covered() || (still.matches && !playing && !dirty && !again)) return;
      again = dirty; dirty = false; blank = false;
      // While the camera follows the action it also drifts a little from side to side, so the picture is never quite still.
      const drift = auto ? Math.sin(clock * 0.17) * 0.035 : 0;
      const { viewProj, eye } = view(drift ? { ...cam, yaw: cam.yaw + drift } : cam, canvas.width / canvas.height);
      // A page that lays words over one side of the picture sets --picture-shift, and the view slides out from under them.
      if (shift) for (let i = 0; i < 16; i += 4) viewProj[i] += shift * viewProj[i + 3];
      // --picture-lift moves the view down, so that a low camera shows the sky.
      if (lift) for (let i = 0; i < 16; i += 4) viewProj[i + 1] -= lift * viewProj[i + 3];
      scene.draw({ t, clock, viewProj, eye, cam, gap, duration: DURATION });
      label(viewProj);
      // The first frame is on the screen by the next one: the still that stood in its place goes, and the names come.
      if (!drawn && scene.ready !== false) { drawn = true; requestAnimationFrame(() => stage.classList.add('is-drawn')); }
    }

    function label(m) {
      const w = stageW, h = stageH, placed = [], focus = CHAPTERS[chapterAt(CHAPTERS, t)].focus;
      for (const tag of tags) {
        const { u, el, lost } = tag;
        let gone = 0; while (gone < lost.length && lost[gone] <= t) gone++;
        const left = 1 - gone / u.figures.length, named = names.checked && left > (scene.nameAt ? 0 : 0.3) && (!focus || focus.includes(u.id));
        // A scene whose places are not those of the map says itself where a name goes, or null for a unit out of the picture.
        const spot = named && scene.nameAt ? scene.nameAt(u, t) : null, pose = named && !spot ? poseAt(u.keys, t) : null, x0 = spot ? spot[0] : named ? pose.x + u.tag[0] : 0, z0 = spot ? spot[2] : named ? pose.z + u.tag[1] : 0;
        const high = !named || (scene.nameAt && !spot) ? null : spot ? spot[1] : scene.nameHeight ? scene.nameHeight(u, x0, z0) : 3;   // null: a scene may leave a unit unnamed
        const p = high !== null && project(m, x0, high, z0);
        const shown = Boolean(p && p[0] > 0.02 && p[0] < 0.98 && p[1] > 0.04 && p[1] < 0.97);
        if (el.hidden === shown) el.hidden = !shown;
        if (!shown) { tag.push = null; continue; }
        const [bw, bh] = tag.size ??= [el.offsetWidth, el.offsetHeight];
        const x = Math.min(w - bw - 4, Math.max(4, p[0] * w - bw / 2)), own = p[1] * h - bh, y = clearOf(placed, { x, y: own, w: bw, h: bh });
        placed.push({ x, y, w: bw, h: bh });
        // A name that has to step out of another's way slides there while the battle runs.
        tag.push = tag.push === null || !playing ? y - own : tag.push + (y - own - tag.push) * 0.15;
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(own + tag.push)}px)`;
      }
    }

    // Drag to look around, pinch or scroll with Ctrl to come closer. Taking the camera stops it following.
    // A finger that sets off up or down the screen scrolls the page (touch-action: pan-y in site.css), so the picture
    // never traps a phone's scroll; one that sets off sideways turns the view, and may then tip it too.
    const fingers = new Map();
    let spread = 0, turning = false, from = [0, 0];
    const own = () => { auto = false; follow.setAttribute('aria-pressed', 'false'); dirty = true; };
    const zoom = (by) => { own(); const dist = Math.min(farthest, Math.max(closest, cam.dist * by)); if (wide) drawBack(cam, dist, wide); else cam.dist = dist; };
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      spread = 0; turning = e.pointerType !== 'touch'; from = [e.clientX, e.clientY];
    });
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
        if (!turning) {
          const across = Math.abs(e.clientX - from[0]);
          if (across < 8 || across < Math.abs(e.clientY - from[1])) return;
          turning = true;
        }
        own();
        cam.yaw -= dx * 0.006;
        cam.pitch = Math.min(highest, Math.max(lowest, cam.pitch + dy * 0.005));
      }
    });
    canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.01)); }, { passive: false });
    canvas.addEventListener('keydown', (e) => {
      const turn = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
      if (turn) { own(); cam.yaw += turn[0]; cam.pitch = Math.min(highest, Math.max(lowest, cam.pitch + turn[1])); }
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
    scrub.style.setProperty('--at', `${(t / DURATION) * 100}%`);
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
  /** Runs on from here to a moment and stops there (a story's line, story.js), at a pace of its own. */
  const playTo = (to, pace = 1) => { stop = to; rate = pace; setPlaying(t < to); };
  /** Hands the camera back to the action. */
  const follow_ = () => { auto = true; follow.setAttribute('aria-pressed', 'true'); dirty = true; };
  return { seek, setPlaying, playTo, follow: follow_, get t() { return t; }, get playing() { return playing; }, get cam() { return cam; }, set covered(fn) { covered = fn; }, army };
}
