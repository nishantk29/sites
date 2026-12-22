// How a gas peaker works: the live 3D machine beside the story. Scrolling moves the camera and takes the machine
// apart, words in the text light up their part, dragging turns it. Built to public/how/gas-simple-cycle/scene.js.
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight,
  HemisphereLight, Mesh, MeshStandardMaterial, NormalBlending, PCFSoftShadowMap, PMREMGenerator, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, PointsMaterial, Scene, ShadowMaterial, Sprite, SpriteMaterial, Vector2, Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { M, NCAN, CAN, canTh, FLOOR } from '../../film/src/scene.js';
import { buildParts } from './parts.js';
import { makeFlow } from './flow.js';
import { SHOTS, APART_X, APART_Y, CAN_OUT } from './shots.js';

// colour, metalness, roughness
const LOOK = {
  [M.PAINT]: [0x8796a8, 0.6, 0.38], [M.CUT]: [0xd89237, 0.35, 0.45], [M.INNER]: [0x454d58, 0.75, 0.42], [M.CBLADE]: [0xd5dde6, 1, 0.24],
  [M.CVANE]: [0x8f9aa8, 1, 0.38], [M.DRUM]: [0x5d6673, 1, 0.34], [M.SHAFT]: [0xc3cad3, 1, 0.2], [M.TBLADE]: [0xe0a05e, 1, 0.3],
  [M.TVANE]: [0xa4744c, 1, 0.4], [M.LINER]: [0xb29170, 0.95, 0.32], [M.COPPER]: [0xe0854a, 1, 0.28], [M.GENPAINT]: [0x2f6b7a, 0.45, 0.4],
  [M.CORE]: [0x343a43, 0.85, 0.48], [M.STEEL]: [0x6f7884, 0.85, 0.42], [M.GALV]: [0xaab3bb, 0.9, 0.38], [M.FILTER]: [0x9b968a, 0, 0.9],
  [M.YELLOW]: [0xd8a829, 0.25, 0.48], [M.PORCELAIN]: [0x8c4a34, 0.1, 0.22], [M.CONCRETE]: [0x77746c, 0, 0.95], [M.CLAD]: [0xb4bbc2, 0.45, 0.5],
  [M.HOTMETAL]: [0x70503f, 0.75, 0.5], [M.BUS]: [0xcd7a3e, 1, 0.34], [M.TDISC]: [0x756963, 1, 0.34], [M.FUELPIPE]: [0xdcac2c, 0.45, 0.38],
};
const accent = new Color(0xffa63d);
const GROUND = { dark: 0x0c0f14, light: 0xeeebe3 };

const root = document.getElementById('gt');
const canvas = document.getElementById('gt-canvas');
const sections = [...document.querySelectorAll('[data-shot]')];
const labelLayer = document.getElementById('gt-labels');
const lines = document.getElementById('gt-lines');
const playBtn = document.getElementById('gt-play');
const speedIn = document.getElementById('gt-speed');
const resetBtn = document.getElementById('gt-reset');
const reducedQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const darkQ = window.matchMedia('(prefers-color-scheme: dark)');
const IDLE_AFTER = 30; // seconds without a scroll, tap or key before the machine comes to rest by itself

function start() {
  const small = window.matchMedia('(max-width: 759px)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const ground = new Color(GROUND.dark);
  scene.background = ground;
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;

  const camera = new PerspectiveCamera(30, 1, 0.5, 500);
  const hemi = new HemisphereLight(0xbcd2ff, 0x1a1410, 0.5);
  const key = new DirectionalLight(0xfff1df, 2.6);
  key.position.set(-14, 26, 18);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 22, bottom: -14, near: 5, far: 80 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  const rim = new DirectionalLight(0x6fa8ff, 2.2);
  rim.position.set(18, 9, -20);
  scene.add(hemi, key, rim);

  const floor = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR - 0.01; floor.receiveShadow = true;
  scene.add(floor);
  const dots = [];
  for (let x = -48; x <= 40; x += 2) for (let z = -30; z <= 24; z += 2) dots.push(x, FLOOR, z);
  const dotGeom = new BufferGeometry();
  dotGeom.setAttribute('position', new BufferAttribute(new Float32Array(dots), 3));
  const dotMat = new PointsMaterial({ size: 0.09, color: 0x55657c, transparent: true, opacity: 0.7 });
  scene.add(new Points(dotGeom, dotMat));

  // the machine
  const pieces = buildParts().map((c) => {
    const g = new BufferGeometry(), mats = [], chunks = [];
    let total = 0;
    for (const a of c.groups.values()) total += a.length / 6;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    let at = 0;
    for (const [m, a] of c.groups) {
      const n = a.length / 6;
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[(at + i) * 3 + k] = a[i * 6 + k]; nor[(at + i) * 3 + k] = a[i * 6 + 3 + k]; }
      g.addGroup(at, n, mats.length);
      const [hex, metalness, roughness] = LOOK[m] || LOOK[M.STEEL];
      const mat = new MeshStandardMaterial({ color: hex, metalness, roughness });
      if (c.layer === 'cover') mat.transparent = true;
      mats.push(mat); chunks.push({ mat, base: new Color(hex) });
      at += n;
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    const mesh = new Mesh(g, mats);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...c, groups: null, mesh, chunks, dim: 0 };
  });

  // flame: a soft glow in each combustor can, and two warm lamps
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.3, 'rgba(255,150,50,.75)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  })();
  const flames = [];
  for (let i = 0; i < NCAN; i++) {
    const th = canTh(i), s = new Sprite(new SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    s.position.set((CAN.ax + CAN.bx) / 2, (CAN.ar + CAN.br) / 2 * Math.cos(th), (CAN.ar + CAN.br) / 2 * Math.sin(th));
    s.userData = { th, home: s.position.clone() };
    scene.add(s); flames.push(s);
  }
  const lamps = [new PointLight(0xff7a2a, 0, 9, 1.6), new PointLight(0xff9a40, 0, 8, 1.6)];
  lamps[0].position.set(2.4, 1.6, 2.2); lamps[1].position.set(5.2, 0.4, 2.4);
  scene.add(...lamps);

  const flow = makeFlow(small ? 1600 : 4200);
  scene.add(flow.mesh);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.34, 0.45, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- state
  const now = { target: new Vector3(), az: 0, el: 0, hw: 1, hh: 1, cover: 0, apart: 0, flow: 0, lit: 0 };
  let shot = null, name = '', hover = null, dark = true, playing = !reducedQ.matches, angle = 0, flowT = 3.2;
  let speed = 1, yaw = 0, pitch = 0, last = 0, lastInput = performance.now(), visible = true, raf = 0, w = 1, h = 1, first = true;

  function theme() {
    const t = document.documentElement.getAttribute('data-theme');
    dark = t ? t === 'dark' : darkQ.matches;
    ground.set(dark ? GROUND.dark : GROUND.light);
    hemi.intensity = dark ? 0.45 : 1.1;
    key.intensity = dark ? 2.6 : 2.2;
    rim.intensity = dark ? 1.5 : 0.7;
    floor.material.opacity = dark ? 0.45 : 0.16;
    dotMat.color.set(dark ? 0x41516b : 0xb9b4a6);
    scene.environmentIntensity = dark ? 0.55 : 0.95;
    flow.material.blending = dark ? AdditiveBlending : NormalBlending;
    flow.material.needsUpdate = true;
    for (const f of flames) { f.material.blending = dark ? AdditiveBlending : NormalBlending; f.material.needsUpdate = true; }
    wake();
  }

  function pick() {
    // the section whose top has passed the reading line
    const lineY = window.innerHeight * (window.matchMedia('(max-width: 759px)').matches ? 0.82 : 0.6);
    let best = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top < lineY) best = s;
    if (best.dataset.shot === name) return;
    name = best.dataset.shot; shot = SHOTS[name];
    for (const s of sections) s.classList.toggle('is-on', s === best);
    yaw = 0; pitch = 0;
    buildLabels();
  }

  let labels = [];
  function buildLabels() {
    labelLayer.textContent = ''; lines.textContent = '';
    labels = shot.label.map(([words, part, p]) => {
      const el = document.createElement('span'); el.className = 'gt-label'; el.textContent = words; labelLayer.appendChild(el);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); lines.appendChild(path);
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '2.5'); lines.appendChild(dot);
      return { el, path, dot, part, p };
    });
  }
  const v = new Vector3();
  function placeLabels() {
    const narrow = w < 520, items = [];
    for (const l of labels) {
      const y = l.p[1] + (APART_Y.core[l.part] || 0) * now.apart;
      v.set(l.p[0] + APART_X[l.part] * now.apart, y, l.p[2]).project(camera);
      const x = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h;
      const on = v.z < 1 && x > 8 && x < w - 8 && py > 8 && py < h - 8 && (!hover || hover === l.part);
      l.el.classList.toggle('is-on', on); l.path.classList.toggle('is-on', on); l.dot.classList.toggle('is-on', on);
      if (on) items.push({ l, x, y: py, left: x < w / 2 });
    }
    for (const side of [true, false]) {
      let floorY = 6;
      for (const it of items.filter((i) => i.left === side).sort((a, b) => a.y - b.y)) {
        const lw = it.l.el.offsetWidth, lh = it.l.el.offsetHeight, reach = narrow ? 18 : 46;
        const ty = Math.min(h - lh - 6, Math.max(floorY, it.y - lh - (narrow ? 8 : 22)));
        const tx = Math.min(w - lw - 6, Math.max(6, side ? it.x - reach - lw : it.x + reach));
        floorY = ty + lh + 4;
        it.l.el.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
        const ex = side ? tx + lw + 2 : tx - 2, ey = ty + lh / 2;
        it.l.path.setAttribute('d', `M${ex.toFixed(1)} ${ey.toFixed(1)}L${it.x.toFixed(1)} ${it.y.toFixed(1)}`);
        it.l.dot.setAttribute('cx', it.x.toFixed(1)); it.l.dot.setAttribute('cy', it.y.toFixed(1));
      }
    }
  }

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function frame(ms) {
    raf = 0;
    const dt = clamp((ms - last) / 1000, 0, 0.05); last = ms;
    pick();
    const still = reducedQ.matches;
    const moving = playing && ms - lastInput < IDLE_AFTER * 1000;
    label(moving);
    const k = still || first ? 1 : 1 - Math.exp(-dt * 3.2);
    first = false;
    // hovering a part inside the closed machine opens it
    const inside = hover && hover !== 'exhaust' && hover !== 'grid' && hover !== 'inlet';
    const goal = { cover: inside ? Math.max(1, shot.cover) : shot.cover, apart: shot.apart, flow: shot.flow, az: shot.az, el: shot.el, hw: shot.box[0], hh: shot.box[1] };
    let delta = 0;
    for (const key2 in goal) { delta += Math.abs(goal[key2] - now[key2]); now[key2] += (goal[key2] - now[key2]) * k; }
    v.fromArray(shot.target); delta += now.target.distanceTo(v); now.target.lerp(v, k);

    if (moving) { angle += dt * 1.15 * speed; flowT += dt * speed; }

    const focus = hover ? new Set(hover === 'comb' ? ['comb', 'fuel'] : [hover]) : shot.focus && new Set(shot.focus);
    for (const p of pieces) {
      const want = !focus || focus.has(p.part) ? 0 : p.part === 'shaft' ? 0.35 : hover ? 0.86 : 0.72;
      delta += Math.abs(want - p.dim); p.dim += (want - p.dim) * k;
      const lit = hover && p.part === hover ? 0.2 : 0;
      for (const c of p.chunks) {
        c.mat.color.copy(c.base).lerp(ground, p.dim);
        c.mat.envMapIntensity = 1 - p.dim * 0.85;
        c.mat.emissive.copy(accent).multiplyScalar(lit);
      }
      const e = now.apart;
      p.mesh.position.set((APART_X[p.part] || 0) * e, 0, 0);
      if (p.layer === 'core') p.mesh.position.y = (APART_Y.core[p.part] || 0) * e;
      else if (p.layer === 'case') p.mesh.position.y = APART_Y.case * e;
      else if (p.layer === 'cover') {
        p.mesh.position.y = APART_Y.cover * now.cover;
        const o = clamp(1 - now.cover * (1 - e) * 1.25, 0, 1);
        for (const c of p.chunks) { c.mat.opacity = o; c.mat.depthWrite = o > 0.98; }
        p.mesh.visible = o > 0.02; p.mesh.castShadow = o > 0.6;
      } else if (p.layer === 'can') {
        const th = canTh(p.sector);
        p.mesh.position.y = Math.cos(th) * CAN_OUT * e; p.mesh.position.z = Math.sin(th) * CAN_OUT * e;
      } else if (p.layer === 'rotor') p.mesh.rotation.x = angle;
    }

    const burning = now.cover * (1 - now.apart);
    const flicker = moving ? 1 + Math.sin(flowT * 17) * 0.05 + Math.sin(flowT * 31) * 0.04 : 1;
    const heat = focus ? (focus.has('comb') ? 1 : 0.25) : 0.8;
    for (const f of flames) {
      f.material.opacity = burning * heat * (dark ? 0.5 : 0.55);
      f.scale.setScalar(0.95 * flicker);
      f.visible = f.material.opacity > 0.02;
    }
    lamps[0].intensity = burning * heat * 11 * flicker; lamps[1].intensity = burning * heat * 6 * flicker;
    flow.material.opacity = now.flow * (1 - now.apart) * (dark ? 0.95 : 0.9);
    flow.mesh.visible = flow.material.opacity > 0.02;
    if (flow.mesh.visible) flow.update(flowT, ground, focus, dark ? 1.35 : 1);

    // camera: far enough back that the box fits, turned by the shot plus the reader's drag
    const fov = camera.fov * Math.PI / 180, tanV = Math.tan(fov / 2);
    const dist = Math.max(now.hh / tanV, now.hw / (tanV * camera.aspect)) * 1.02 + 2.5;
    const az = now.az + yaw, el = clamp(now.el + pitch, -0.05, 1.2);
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(now.target);
    camera.lookAt(now.target);

    if (dark) composer.render(); else renderer.render(scene, camera);
    placeLabels();
    root.dataset.moving = moving ? 'yes' : 'no';
    if (visible && (moving || delta > 0.002 || drag)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame((ms) => { last = ms - 16; frame(ms); }); }
  function touched() { lastInput = performance.now(); wake(); }

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    lines.setAttribute('viewBox', `0 0 ${w} ${h}`);
    wake();
  }

  // ---- input
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; canvas.setPointerCapture(e.pointerId); touched(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    yaw = drag.yaw - (e.clientX - drag.x) * 0.006;
    pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -0.6, 0.9);
    touched();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (!turn) return;
    e.preventDefault(); yaw += turn[0]; pitch = clamp(pitch + turn[1], -0.6, 0.9); touched();
  });
  // the button says what pressing it will do, including after the machine has come to rest by itself
  let shown = null;
  function label(running) {
    if (running === shown) return;
    shown = running;
    playBtn.textContent = running ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', running ? 'Pause the machine' : 'Run the machine');
  }
  playBtn.addEventListener('click', () => {
    playing = !shown;
    label(playing); touched();
  });
  speedIn.addEventListener('input', () => { speed = Number(speedIn.value) / 100; touched(); });
  resetBtn.addEventListener('click', () => { yaw = 0; pitch = 0; touched(); });
  for (const t of document.querySelectorAll('.gt-term')) {
    const on = () => { hover = t.dataset.part; touched(); }, off = () => { hover = null; touched(); };
    t.addEventListener('pointerenter', on); t.addEventListener('pointerleave', off);
    t.addEventListener('focus', on); t.addEventListener('blur', off);
    t.addEventListener('click', on);
  }
  addEventListener('scroll', touched, { passive: true });
  const elsewhere = (e) => { if (e.target !== playBtn) touched(); };
  addEventListener('pointerdown', elsewhere, { passive: true });
  addEventListener('keydown', elsewhere);
  new ResizeObserver(resize).observe(canvas.parentElement);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(root);
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  darkQ.addEventListener('change', theme);
  reducedQ.addEventListener('change', () => { playing = !reducedQ.matches; wake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) touched(); });

  root.classList.add('is-live');
  pick(); theme(); resize();
  // for the browser checks
  root.gt = { shot: () => name, hover: () => hover, yaw: () => yaw };
}

if (root && canvas) {
  try { start(); } catch (err) { root.classList.add('is-flat'); console.warn('3D view unavailable', err); }
}
