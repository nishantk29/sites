// The hub's stage: one thing for each site, standing on one floor. Scrolling walks from one to the next; dragging turns it.
// Built into public/stage.js (tools/stage/build.mjs). The page is complete without it: each section has a still picture.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gates } from './gates.js';
import { booklet } from './booklet.js';
import { games } from './games.js';
import { panel } from './panel.js';
import { clamp, smooth } from './kit.js';

// data/sites.json names the thing for each site; a site without one gets a panel with its own art.
const MAKE = { gates, booklet, games, panel };
const GAP = 14;
const BAND = 0.92; // how much of its band's height a picture may fill on a phone

// Hands the page back between two pieces of setup, so a tap or a scroll is never stuck behind all of it at once.
const pause = () => new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(() => done(), { timeout: 100 }) : setTimeout(done, 0)));

// show() puts the canvas on the page; it is called only when there is something ready to draw on it.
export async function mount(canvas, sections, { still = false, only = null, show = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: still });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // shadows are the dearest part of a frame, so they are redrawn only when they would change
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const sun = new THREE.DirectionalLight('#ffffff', 2.6), rim = new THREE.DirectionalLight('#bcd4ff', 1.1), sky = new THREE.HemisphereLight('#ffffff', '#4a5160', 0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(512, 512); sun.shadow.radius = 3.5; sun.shadow.blurSamples = 8; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 40 }); // at 20 the light ended in view, as a dotted line on the floor
  scene.add(sun, sun.target, rim, sky);
  // as long as the row of sites, so each one has a shadow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GAP * (sections.length + 4), 30), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.x = GAP * (sections.length - 1) / 2; floor.receiveShadow = true; scene.add(floor);

  // the canvas faces the sites' own type, so wait for it before drawing on canvases
  await Promise.allSettled([document.fonts.load('400 40px "Shrikhand"'), document.fonts.load('600 40px "Gabarito"'), document.fonts.load('700 40px "Gabarito"')]);

  const fetched = (src) => new Promise((done) => { const img = new Image(); img.onload = () => img.decode().then(() => done(img), () => done(img)); img.onerror = () => done(null); img.src = src; });
  // the moving pictures' own code is small, and all of it is asked for at once
  const moving = sections.map((el) => (!still && el.dataset.art?.includes('moves') ? import(el.querySelector('.site__art').getAttribute('src').replace(/\.\w+$/, '/card.js')).catch(() => null) : null));
  const items = [];
  for (const [i, el] of sections.entries()) {
    if (!still) await pause();
    const data = JSON.parse(el.dataset.print || '{}');
    // a site's own art (its card.json), for the things that show it; without it the thing draws its own
    const { thing: kind = 'panel', art } = el.dataset, pic = el.querySelector('.site__art'), src = pic?.getAttribute('src');
    if (art !== undefined && src) {
      const [day, night] = [src, art.includes('dark') ? src.replace('.', '-dark.') : src], got = {};
      if (kind === 'panel') {
        Object.assign(data, { width: +pic.getAttribute('width') || 3, height: +pic.getAttribute('height') || 2, art: (dark) => (got[dark ? night : day] ??= fetched(dark ? night : day)) });
        if (art.includes('moves') && !still) data.motion = await moving[i];
      } else data.art = await fetched(src);
    }
    data.mark = getComputedStyle(el).getPropertyValue('--mark').trim() || undefined;
    const thing = MAKE[kind](data);
    const turn = new THREE.Group(); turn.add(thing.group); turn.position.x = i * GAP; scene.add(turn);
    turn.visible = !only || only === el.id;
    items.push({ el, thing, turn, spin: 0, age: still ? 1 : 0, size: new THREE.Box3().setFromObject(thing.group).getSize(new THREE.Vector3()), box: new THREE.Box3().setFromObject(thing.group) });
  }
  for (const it of items) { it.thing.act(1); it.box.setFromObject(it.thing.group); it.box.getSize(it.size); }

  // The light follows the ground of the site on show: bright on a pale one, lower on a deep one, easing from one to the next.
  const night = matchMedia('(prefers-color-scheme: dark)');
  let mood = null, wanted = 0, after = null, dirty = true;
  const shine = () => {
    const m = (a, b) => a + (b - a) * mood;
    renderer.toneMappingExposure = m(1.02, 0.92);
    scene.environmentIntensity = m(0.62, 0.5);
    sun.intensity = m(1.7, 1.8); sky.intensity = m(0.35, 0.2); rim.intensity = m(0.9, 2.2);
    floor.material.opacity = m(0.17, 0.55);
  };
  const theme = () => {
    const { theme: chosen } = document.documentElement.dataset;
    wanted = still ? +(chosen === 'dark') : +(getComputedStyle(canvas).getPropertyValue('--stage-dark').trim() === '1');
    if (mood === null) { mood = wanted; shine(); }
    const dark = chosen ? chosen === 'dark' : !still && night.matches;
    if (dark !== after) { const first = after === null; after = dark; for (const it of items) it.thing.theme?.(dark); if (!first) hang(); }
  };
  // The stills, the nearest screen's first, one after another: together they weigh more than the rest of the page.
  const nearest = (to) => items.map((_, n) => n).sort((a, b) => Math.abs(a - to) - Math.abs(b - to));
  const hang = async (list = nearest(where())) => { const dark = after; for (const n of list) { if (dark !== after) return; await items[n].thing.hang?.(dark); dirty = true; } };

  let lit = null; // where the light last stood
  let W = 0, H = 0, edge = 16, wide = false, foot = 0, sharp = 1, quick = 1; // pixels per CSS pixel: at rest, and while moving
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; wide = matchMedia('(min-width:60rem),(orientation:landscape)').matches; // the same test as site.css: words beside the picture, or under it
    // on a wide screen the last site shares its screen with the foot, which pushes the top of the canvas out of view by this much
    const top = (it) => parseFloat(getComputedStyle(it.el).paddingTop) || 0;
    foot = still ? 0 : Math.max(0, wide ? H - items.at(-1).el.offsetHeight : top(items[0]) - top(items.at(-1))) / H; // on a phone the band itself gives way (site.css, --up)
    // sharp on a phone's 3x screen, but a budget of pixels so a big laptop canvas stays smooth
    sharp = still ? 2 : Math.min(devicePixelRatio || 1, 3, Math.sqrt(5.4e6 / Math.max(1, W * H)));
    quick = sharp;
    renderer.setPixelRatio(sharp);
    renderer.setSize(W, H, false);
    camera.aspect = W / H; edge = margin();
    // on a phone a flat picture takes the text's own width and as much of its band's height as it can draw to
    items.forEach((it, i) => { if (it.thing.shape) it.size.x = it.thing.shape(wide || still ? 9 : (W - 2 * edge) / (H * BAND * (i === items.length - 1 ? 1 - foot : 1))); });
    // on a phone they stand one screen apart, so one leaves as the next comes in and there is never an empty stretch between
    const half = (i) => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * frame(i).dist * camera.aspect;
    items.forEach((it, i) => { it.turn.position.x = wide || still ? i * GAP : i && items[i - 1].turn.position.x + half(i - 1) + half(i); });
    lit = null;
    // a flat picture is drawn in exactly the pixels it will fill
    items.forEach((it, i) => it.thing.fit?.(it.size.x / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * (frame(i).dist - it.size.z / 2)) * H * sharp, sharp));
  };

  // the page's side margin, so a picture on a phone starts and ends where the text does
  const margin = () => parseFloat(getComputedStyle(items[0].el).paddingLeft) || 16;

  // Where the camera stands for item i: far enough that the whole thing fits the part of the canvas left for it.
  const frame = (i) => {
    const it = items[i], c = it.box.getCenter(new THREE.Vector3()), gone = i === items.length - 1 ? foot : 0;
    // wide screens: the words are on the left, so the thing stands to the right; phones: the picture has its own band above the words, so it fills that
    // wide screens: the words keep a 24rem column on the left (site.css), so the thing is drawn in what is left to its right
    const side = Math.max(24, (W - 1184) / 2), colEnd = side + 24 * 16 + 64, free = Math.max(120, W - colEnd - side); // 1184: --maxw
    const room = still ? 0.94 : wide ? Math.min(0.6, Math.max(0.3, free * (it.thing.flat ? 1 : 0.86) / W)) : 1 - 2 * edge / W, tall = still ? 0.9 : wide ? (it.thing.flat ? 0.8 : 0.66) * (1 - gone) : (it.thing.flat ? BAND : 0.8) * (1 - gone);
    const fov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const w = Math.hypot(it.size.x, it.size.z * (it.thing.depth ?? 0.55));
    const dist = Math.max(w / (2 * Math.tan(fov) * camera.aspect * room), it.size.y / (2 * Math.tan(fov) * tall)) + it.size.z / 2;
    const half = Math.tan(fov) * dist;
    const shift = wide && !still ? -half * camera.aspect * ((colEnd + free / 2) - W / 2) / (W / 2) : 0;
    // on a phone a picture that leaves room to spare stands nearer its name than the top of the screen
    const spare = Math.max(0, 1 - gone - it.size.y / (2 * half));
    const lift = still ? 0.04 : wide ? gone - 0.07 : gone + spare * 0.36;
    // x: on a phone it is centred on the text, a real thing together with the shadow to its right
    return { tilt: it.thing.flat ? 0 : 0.2, x: (wide || still ? c.x * 0.3 : c.x + (it.thing.flat ? 0 : half * camera.aspect * 0.07)) + it.turn.position.x + shift, y: c.y + half * lift, z: c.z, dist };
  };
  const look = new THREE.Vector3();
  let stale = true, fresh = false; // stale: the shadows are out of date; fresh: the last frame redrew them
  const relight = () => { stale = true; fresh = false; };
  const aim = (at) => {
    const i = Math.floor(clamp(at, 0, items.length - 1)), j = Math.min(items.length - 1, i + 1), k = wide ? smooth((at - i - 0.12) / 0.76) : at - i; // under a finger the pictures move exactly as far as it does
    const a = frame(i), b = frame(j), m = (p) => a[p] + (b[p] - a[p]) * k;
    const d = m('dist') + Math.sin(Math.PI * k) * (wide ? 3.4 : 0);
    look.set(m('x'), m('y'), m('z'));
    camera.position.set(look.x, look.y + d * m('tilt'), look.z + d * Math.sqrt(1 - m('tilt') ** 2));
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    // the light stands over whichever thing is nearer, so its shadows stay put while the camera walks
    const near = items[k < 0.5 ? i : j].turn.position.x;
    if (near !== lit) { lit = near; stale = true; }
    sun.target.position.set(near, 0, 0); sun.position.set(near - 3.5, 7, 4.5); rim.position.set(4, 3, -5);
  };

  const draw = (at) => {
    aim(at);
    // while something is moving, every other frame is enough for its shadow
    const now = stale && !fresh;
    renderer.shadowMap.needsUpdate = now; fresh = now; if (now) stale = false;
    renderer.render(scene, camera);
  };

  // used by tools/stage/stills.mjs to photograph one object for the fallback pictures and the other sites
  if (still) {
    resize(); theme();
    await Promise.all(items.map((it) => it.thing.hang?.(after)));
    return { shoot(name, t = 1) { const i = items.findIndex((x) => x.el.id === name); items.forEach((x, n) => { x.turn.visible = n === i; }); items[i].thing.act(t); theme(); relight(); draw(i); return canvas.toDataURL('image/png'); } };
  }

  // how far along the page we are, in sections: 0 is the first, 1.5 is half way from the second to the third
  const where = () => {
    const mid = wide ? innerHeight * 0.5 : 0; // upright, a site is in place when its top is at the top of the screen
    const tops = items.map((it) => it.el.getBoundingClientRect());
    const c = tops.map((r) => (wide ? r.top + r.height / 2 : Math.abs(r.top) < 1 ? 0 : r.top));
    if (mid <= c[0]) return 0;
    for (let i = 0; i < c.length - 1; i++) if (mid < c[i + 1]) return i + (mid - c[i]) / (c[i + 1] - c[i]);
    return c.length - 1;
  };

  // On a phone each picture brings its own ground with it: the band is one site's colour up to the line between them, the next's after.
  const tint = (n) => getComputedStyle(items[n].el).getPropertyValue('--tint').trim();
  const band = canvas.parentElement;
  const ground = (at) => {
    const i = Math.floor(at), over = `${(1 - at + i) * 100}%`;
    band.style.background = wide || i === at ? '' : `linear-gradient(90deg,${tint(i)} ${over},${tint(i + 1)} ${over})`;
  };

  // Only what can be seen is drawn: at rest one thing, on the way two. Its neighbour's shadow would otherwise reach in at the edge.
  const cast = () => items.forEach((o, n) => { const on = Math.abs(n - at) < 0.98; if (o.turn.visible !== on) { o.turn.visible = on; if (!o.thing.flat) relight(); } });

  let playing = null; // the thing whose own picture is moving
  let at = 0, shown = -1, last = performance.now(), seen = true, lost = false;
  let drag = null, vel = 0, calm = 0, slow = 0, moved = 0;
  // A machine that cannot keep up draws fewer pixels while things move, and goes sharp again once they stop.
  const pace = (gap, moving, now) => {
    if (!moving) {
      slow = 0;
      if (renderer.getPixelRatio() !== sharp && now - moved > 250) { renderer.setPixelRatio(sharp); draw(at); }
      return;
    }
    slow = gap > 25 && gap < 1000 && now - moved < gap + 50 ? slow + 1 : 0; // only a run of late frames counts, not the first one after a rest
    moved = now;
    if (slow >= 6) { slow = 0; quick = Math.max(Math.min(1, sharp), quick * 0.75); }
    if (renderer.getPixelRatio() !== quick) renderer.setPixelRatio(quick);
  };
  const tick = (now) => {
    const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
    if (seen && !lost && !document.hidden) {
      const target = where();
      let moving = dirty;
      if (Math.abs(target - at) > 0.0005) { at += (target - at) * (wide ? Math.min(1, dt * 7) : 1); moving = true; } else at = target;
      const i = Math.round(at), it = items[i];
      if (it.age < 1) { it.age = Math.min(1, it.age + dt / 2.1); it.thing.act(it.age); moving = stale = true; }
      // a flat picture leans a little when dragged, then comes back to face you: it has no other side to show
      if (it.thing.flat && !drag && it.turn.rotation.y) { const y = it.turn.rotation.y * (1 - Math.min(1, dt * 6)); it.turn.rotation.y = Math.abs(y) < 0.002 ? 0 : y; vel = 0; moving = true; }
      if (!drag && Math.abs(vel) > 0.0004) { it.turn.rotation.y += vel; vel *= 0.92; moving = stale = true; }
      // things left behind settle back to their good side and replay when you return
      items.forEach((o, n) => { if (Math.abs(n - at) > 0.9) { if (o.turn.rotation.y) stale = true; o.turn.rotation.y = 0; o.age = 0; } });
      if (stale) moving = true;
      if (mood !== wanted) { mood = Math.abs(wanted - mood) < 0.02 ? wanted : mood + (wanted - mood) * Math.min(1, dt * 6); shine(); moving = true; }
      ground(at); cast();
      const front = Math.abs(at - i) < 0.3 ? it : null;
      if (front !== playing) { playing?.thing.play?.(false); playing = front; playing?.thing.play?.(true); moving = true; }
      const held = !moving; // only the picture itself moves, which costs the same at any size
      if (playing?.thing.live?.()) moving = true;
      pace(gap, moving && !held, now);
      // at rest, the pictures on either side are built, so that arriving at one does not stop the page
      calm = target === at && Math.abs(at - i) < 0.01 && !drag ? calm + dt : 0;
      if (calm > 0.5) { calm = 0; for (const n of [i + 1, i - 1]) if (items[n]?.thing.ready?.()) break; }
      if (moving) { dirty = false; draw(at); if (shown !== i) { shown = i; document.documentElement.dataset.showing = it.el.id; theme(); dirty = true; } }
    } else if (playing) { playing.thing.play?.(false); playing = null; }
    requestAnimationFrame(tick);
  };

  // the slow parts of a first drawing, done ahead: pictures sent to the graphics chip one at a time, then the shaders
  theme();
  const order = nearest(where());
  await hang(order.slice(0, 2));
  const pictures = new Set();
  scene.traverse((o) => { for (const m of [o.material].flat()) for (const k of ['map', 'bumpMap', 'alphaMap', 'emissiveMap']) if (m?.[k]) pictures.add(m[k]); if (o.material?.uniforms?.map) pictures.add(o.material.uniforms.map.value); });
  for (const picture of pictures) { await pause(); renderer.initTexture(picture); }
  for (const it of items) { await pause(); await renderer.compileAsync(it.turn, camera, scene); } // one thing at a time, for browsers that cannot compile in the background
  await pause();
  show();

  resize(); at = where();
  hang(order.slice(2));
  addEventListener('resize', () => { resize(); dirty = true; });
  new MutationObserver(() => { theme(); dirty = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  night.addEventListener('change', () => { theme(); dirty = true; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; dirty = true; }).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; document.documentElement.classList.remove('has-stage'); });
  // drag sideways to turn the thing in front of you; up and down still scrolls the page
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX }; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; vel = (e.clientX - drag.x) * 0.008; drag.x = e.clientX; const { turn, thing } = items[Math.round(at)]; turn.rotation.y += vel; if (thing.flat) turn.rotation.y = clamp(turn.rotation.y, -0.5, 0.5); dirty = stale = true; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; });
  draw(at);
  requestAnimationFrame(tick);
  document.documentElement.dataset.showing = items[Math.round(at)].el.id; theme();

  // Draw each of the others once, into a single pixel, so none of them stops the page the first time it is scrolled to.
  // The real view is drawn again in the same task, so the pixel is never seen.
  const warm = (k) => {
    items.forEach((o, n) => { o.turn.visible = n === k; });
    renderer.setViewport(0, 0, 1, 1); relight(); draw(k);
    cast();
    renderer.setViewport(0, 0, W, H); relight(); draw(at);
  };
  const near = nearest(at).filter((n) => n !== Math.round(at));
  (async () => { for (const k of near) { await pause(); if (lost) return; warm(k); } })();
  return { draw: () => draw(at) };
}
