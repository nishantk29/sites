// The stage every machine page shares: the live 3D picture behind the story. Scrolling moves the camera and takes the
// machine apart, words in the text light up their part, dragging turns it, and pointing at a part names it.
// A page hands run() its machine: the pieces, their looks and names, the camera shots and what moves through it.
import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  CircleGeometry, Color, DirectionalLight, Fog, HalfFloatType, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, PCFSoftShadowMap, PMREMGenerator, PerspectiveCamera,
  PointLight, Points, PointsMaterial, Raycaster, Scene, ShadowMaterial, SpotLight, Sprite, SpriteMaterial, Vector2, Vector3,
  WebGLRenderTarget, WebGLRenderer, Group } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeDust, makePlume, makeSky } from './air.js';
import { makeArrows, trace } from './arrows.js';

const accent = new Color(0xffa63d), hotMetal = new Color(0xff4a12);
const STAGE = {
  dark: { ground: 0x0b0e14, top: 0x020305, haze: 0x10151f, glow: 0x0a1424, floor: 0x08090b, dot: 0x4a5c7a },
  light: { ground: 0xeef1f5, top: 0xdfe4ec, haze: 0xf7f9fb, glow: 0x000000, floor: 0xe9edf2, dot: 0xa9b1bf },
};
// Real surfaces are never perfectly even. This gives each one slow, soft changes in sheen and shade, fixed to the part
// (so they turn with the rotor), which keeps wide flat faces from looking like plastic.
const UNEVEN = `
float gtHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gtNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gtHash(i), gtHash(i + vec3(1, 0, 0)), f.x), mix(gtHash(i + vec3(0, 1, 0)), gtHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(gtHash(i + vec3(0, 0, 1)), gtHash(i + vec3(1, 0, 1)), f.x), mix(gtHash(i + vec3(0, 1, 1)), gtHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
function uneven(mat, much = 1) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;' + UNEVEN)
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + ${(0.14 * much).toFixed(3)} * (gtNoise(vAt * 0.8) - 0.5);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (1.0 + ${(0.44 * much).toFixed(3)} * (gtNoise(vAt * 1.1) * 0.6 + gtNoise(vAt * 4.3) * 0.4 - 0.5)), 0.05, 1.0);`);
  };
  mat.customProgramCacheKey = () => 'uneven' + much;
  return mat;
}

// The room the metal reflects: a dark hall with a few long lamps, so shafts and blades pick up clean streaks of light.
function studio(wall) {
  const s = new Scene();
  s.add(new Mesh(new BoxGeometry(80, 50, 80), new MeshBasicMaterial({ color: wall, side: BackSide })));
  const lamp = (w, h, d, x, y, z, hex, power) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(power) }));
    m.position.set(x, y, z); s.add(m);
  };
  lamp(34, 0.5, 12, -2, 24, 6, 0xe6eeff, 8); // overhead
  lamp(0.5, 12, 34, -39, 6, 2, 0xffd3a1, 7); // warm, from the generator end
  lamp(40, 6, 0.5, 6, 2, -39, 0x6c9bff, 6); // cool, from behind
  lamp(0.5, 4, 22, 39, 1, 8, 0xffffff, 2.5);
  lamp(26, 3, 0.5, -4, -6, 39, 0xfff0dd, 1.6); // low, from the front
  return s;
}

const root = document.getElementById('gt');
const canvas = document.getElementById('gt-canvas');
const sections = [...document.querySelectorAll('[data-shot]')];
const labelLayer = document.getElementById('gt-labels');
const lines = document.getElementById('gt-lines');
const story = document.querySelector('.gt-story');
const playBtn = document.getElementById('gt-play');
const backBtn = document.getElementById('gt-back');
const nextBtn = document.getElementById('gt-next');
const reducedQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const darkQ = window.matchMedia('(prefers-color-scheme: dark)');
// the same test as the wide layout in anim.css: a laptop, or a phone on its side
const wideQ = window.matchMedia('(min-width: 900px), (orientation: landscape) and (min-width: 640px) and (max-height: 560px)');
const steady = new URLSearchParams(location.search).get('quality') === 'high'; // for screenshots: never lower the quality
// ?plate=<shot> is for tools/web/plates.mjs only: one view of the machine on a clear background, with its shadow
const plate = new URLSearchParams(location.search).get('plate');
const plateFar = +new URLSearchParams(location.search).get('far') || 1.4;
const PACE = 0.6; // slow enough to follow one blade or one dot with your eye
const IDLE_AFTER = 30; // seconds without a scroll, tap or key before the machine comes to rest by itself

function start(m) {
  const { look: LOOK, names: NAMES, stepOf: STEP_OF, shots: SHOTS } = m;
  const lit0 = m.light || {};
  const small = window.matchMedia('(max-width: 759px)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: !!plate, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only while parts are moving; see frame()

  const scene = new Scene();
  const ground = new Color(STAGE.dark.ground);
  const sky = makeSky();
  scene.add(sky.mesh);
  scene.fog = new Fog(STAGE.dark.haze, 60, 220);
  const pmrem = new PMREMGenerator(renderer);
  const rooms = { dark: pmrem.fromScene(studio(0x05070a), 0.03).texture, light: pmrem.fromScene(studio(0x8b8e93), 0.03).texture };
  scene.environment = rooms.dark;

  const camera = new PerspectiveCamera(30, 1, 0.5, 900);
  const hemi = new HemisphereLight(0xcdd9f0, 0x1a1410, 0.5);
  // the key lamp: a wide soft spot from above the generator end, so the floor falls away into the dark round the machine
  const key = new SpotLight(0xfff0dc, 3, 0, lit0.angle || 0.66, 0.9, 0);
  key.position.set(...(lit0.at || [-17, 31, 23]));
  key.target.position.set(...(lit0.to || [-2.5, 0, 0]));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 8; key.shadow.camera.far = lit0.far || 95;
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.035;
  const rim = new DirectionalLight(0x8db4ff, 2.2);
  rim.position.set(18, 9, -20);
  scene.add(hemi, key, key.target, rim);

  const floor = new Mesh(new CircleGeometry(420, 96), new MeshStandardMaterial({ color: STAGE.dark.floor, roughness: 0.8, metalness: 0, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  if (!small) uneven(floor.material, 0.3);
  scene.add(floor);
  const dots = [];
  const [gx0, gx1] = m.span || [-60, 52];
  for (let x = gx0; x <= gx1; x += 2) for (let z = -40; z <= 34; z += 2) dots.push(x, 0.02, z);
  const dotGeom = new BufferGeometry();
  dotGeom.setAttribute('position', new BufferAttribute(new Float32Array(dots), 3));
  const dotMat = new PointsMaterial({ size: 0.09, color: STAGE.dark.dot, transparent: true, opacity: 0.6 });
  const dotGrid = new Points(dotGeom, dotMat);
  scene.add(dotGrid);

  // the machine
  const pieces = m.pieces().map((c) => {
    const g = new BufferGeometry(), mats = [], chunks = [];
    let total = 0;
    for (const a of c.groups.values()) total += a.length / 6;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    let at = 0;
    for (const [id, a] of c.groups) {
      const n = a.length / 6;
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[(at + i) * 3 + k] = a[i * 6 + k]; nor[(at + i) * 3 + k] = a[i * 6 + 3 + k]; }
      g.addGroup(at, n, mats.length);
      const [hex, metalness, roughness] = LOOK[id] || [0x6f7884, 0.85, 0.42];
      const mat = !small && m.coated.has(id)
        ? new MeshPhysicalMaterial({ color: hex, metalness, roughness, clearcoat: 0.7, clearcoatRoughness: 0.22 })
        : new MeshStandardMaterial({ color: hex, metalness, roughness });
      if (c.layer === 'cover') mat.transparent = true;
      if (m.clear && m.clear[id] !== undefined) { mat.transparent = true; mat.opacity = m.clear[id]; mat.depthWrite = false; }
      if (!small) uneven(mat);
      mats.push(mat); chunks.push({ id, mat, base: new Color(hex), heat: m.heat[id] || 0, glow: m.glow && m.glow[id] !== undefined ? new Color(m.glow[id]) : null, always: !!(m.glows && m.glows.has(id)) });
      at += n;
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    const mesh = new Mesh(g, mats);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.part = c.part;
    scene.add(mesh);
    return { ...c, groups: null, mesh, chunks, dim: 0, at: c.at || [0, 0, 0], move: m.move(c) };
  });

  // flames: soft glowing discs the machine places where something burns
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  })();
  // a machine with a sun moves it through its day: the key lamp and the panels follow (m.sun(t) → { at, lamp, tilt })
  let sunDisc = null, sunTilt = 9;
  if (m.sun) {
    const ball = (color, size) => { const s = new Sprite(new SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })); s.scale.setScalar(size); return s; };
    sunDisc = new Group(); // a hot middle in a wide warm halo
    sunDisc.add(ball(0xffa63d, 20), ball(0xffe7b0, 7), ball(0xffffff, 4));
    // same spot, so draw order must be fixed: big halo first, hot middle last
    sunDisc.children.forEach((c, i) => { c.renderOrder = i; });
    scene.add(sunDisc);
  }
  const flames = (m.flames || []).map((f) => {
    const s = new Sprite(new SpriteMaterial({ map: glowTex, color: f.hex, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
    s.position.set(...f.at);
    s.userData = { size: f.size, phase: f.phase };
    scene.add(s);
    return s;
  });
  const lamps = (m.lamps || []).map((l) => {
    const p = new PointLight(l.hex, 0, l.reach, 1.6);
    p.position.set(...l.at); p.userData = l;
    scene.add(p);
    return p;
  });

  const flows = m.flows ? m.flows(small) : [];
  const dust = makeDust(small ? 110 : 280, m.span || [-27, 19], m.floor), plume = m.plume ? makePlume(small ? 36 : 80, m.plume) : null;
  for (const f of flows) { scene.add(f.mesh, f.heads.mesh); if (f.trail) scene.add(f.trail.mesh); }
  scene.add(dust.mesh);
  if (plume) scene.add(plume.mesh);

  // the picture is drawn into a smoothed buffer, then given its glow, its tone, and a soft vignette with a little grain
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  composer.setPixelRatio(ratio);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vignette: { value: 0.3 }, grain: { value: 0.03 }, shade: { value: 0 }, paper: { value: new Color() }, cut: { value: plate ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float vignette; uniform float grain; uniform float shade; uniform vec3 paper; uniform float cut;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        // the machine is drawn on nothing, then laid over the page's colour (a still keeps it clear instead)
        c.rgb += paper * (1.0 - clamp(c.a, 0.0, 1.0)) * (1.0 - cut);
        // where the story lies over the picture, the picture sinks into the stage so the words stay easy to read
        c.rgb = mix(c.rgb, paper, 0.9 * (1.0 - smoothstep(shade * 0.78, shade * 1.25, vUv.x)) * step(0.001, shade));
        float edge = smoothstep(0.35, 0.95, length((vUv - 0.5) * vec2(1.25, 1.5)));
        c.rgb *= 1.0 - vignette * edge;
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor = vec4(c.rgb + n * grain, mix(1.0, c.a, cut));
      }`,
  });
  composer.addPass(finish);

  // ---- state
  const now = { target: new Vector3(), az: 0, el: 0, hw: 1, hh: 1, cover: 0, apart: 0, flow: 0, plume: 0, fill: 0, city: 0, day: 0, charge: 0, send: 0 };
  let shot = null, name = '', hover = null, pointed = null, dark = true, playing = !reducedQ.matches, angle = 0, flowT = 3.2;
  let yaw = 0, pitch = 0, yawG = 0, pitchG = 0, vYaw = 0, vPitch = 0, track = [], last = 0, lastInput = performance.now(), visible = true, raf = 0, w = 1, h = 1;
  let first = true, lightUp = reducedQ.matches ? 1 : 0, leftInset = 0, bottomInset = 0;
  let exposure = 1, burnGain = 1;

  function theme() {
    const t = document.documentElement.getAttribute('data-theme');
    dark = t ? t === 'dark' : darkQ.matches;
    const c = dark ? STAGE.dark : STAGE.light;
    // the page gives each machine its colour; the picture is laid over exactly that colour, so the two never differ
    const tint = getComputedStyle(root).getPropertyValue('--tint').trim() || c.ground;
    ground.set(tint);
    finish.uniforms.paper.value.set(tint).convertLinearToSRGB();
    scene.fog.color.set(tint);
    // no sky, floor or dots: only the shadow the machine casts on the colour
    sky.mesh.visible = dotGrid.visible = false;
    if (!floor.material.isShadowMaterial) floor.material = new ShadowMaterial();
    floor.material.opacity = dark ? 0.55 : 0.28;
    scene.environment = dark ? rooms.dark : rooms.light;
    scene.environmentIntensity = dark ? 0.85 : 0.9;
    hemi.intensity = dark ? 0.32 : 1.25;
    key.intensity = dark ? 2.45 : 2.4;
    rim.intensity = dark ? 1.5 : 0.6;
    exposure = dark ? 1.05 : 1;
    burnGain = dark ? 1 : 0.55;
    finish.uniforms.vignette.value = 0;
    finish.uniforms.grain.value = 0;
    for (const f of flows) { f.material.blending = dark ? AdditiveBlending : NormalBlending; f.material.needsUpdate = true; f.heads.glow(dark); if (f.trail) f.trail.glow(dark); }
    dust.glow(dark);
    if (plume) plume.glow(dark);
    for (const f of flames) { f.material.blending = dark ? AdditiveBlending : NormalBlending; f.material.needsUpdate = true; }
    // light added to a pale sky does not show, so by day the sun is painted on instead
    if (sunDisc) for (const [i, s] of sunDisc.children.entries()) { s.material.blending = dark ? AdditiveBlending : NormalBlending; s.material.color.set((dark ? [0xffa63d, 0xffe7b0, 0xffffff] : [0xf8c35c, 0xffd98a, 0xfffbe8])[i]); if (!dark) s.material.color.multiplyScalar([1, 1.5, 2.6][i]); /* over 1 so the output curve still leaves it bright */ s.scale.setScalar((dark ? [20, 7, 4] : [18, 9, 6])[i]); s.material.needsUpdate = true; }
    renderer.shadowMap.needsUpdate = true;
    wake();
  }

  function pick() {
    let best = sections[0];
    if (wideQ.matches) {
      // the step nearest the middle of the screen
      let far = Infinity;
      for (const s of sections) {
        const r = s.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - window.innerHeight / 2);
        if (d < far) { far = d; best = s; }
      }
    } else {
      // the step whose top has come up to the bottom of the picture
      const lineY = window.innerHeight * 0.82;
      for (const s of sections) if (s.getBoundingClientRect().top < lineY) best = s;
    }
    if (best.dataset.shot === name) return;
    name = plate || best.dataset.shot; shot = SHOTS[name];
    for (const s of sections) s.classList.toggle('is-on', s === best);
    yawG = 0; pitchG = 0; vYaw = 0; vPitch = 0;
    const i = sections.indexOf(best);
    backBtn.disabled = i === 0;
    nextBtn.textContent = i === sections.length - 1 ? 'Start over' : 'Next';
    arrows.set(plate ? [] : todo());
    buildLabels();
  }

  // the arrows for the step on screen; an arrow with a word beside it is named like a part
  const todo = () => (m.arrows && m.arrows[name]) || [];
  const arrows = makeArrows(lines, flows);
  let labels = [];
  function buildLabels() {
    labelLayer.textContent = ''; lines.textContent = '';
    const said = todo().filter((a) => a.say).map((a) => { const t = trace(a, flows); return [a.say, null, t[Math.round((a.sayAt ?? 0.5) * (t.length - 1))]]; });
    // a phone has room for the arrows' words and two parts
    const parts = said.length && w < 520 ? shot.label.slice(0, 2) : shot.label;
    labels = [...said, ...parts].map(([words, part, p]) => {
      const el = document.createElement('span'); el.className = 'gt-label'; el.textContent = words; labelLayer.appendChild(el);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); lines.appendChild(path);
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '2.5'); lines.appendChild(dot);
      return { el, path, dot, part, p, move: part ? m.move({ part, layer: 'core' }) : [0, 0, 0] };
    });
    labelLayer.appendChild(tip);
  }
  const tip = document.createElement('span');
  tip.className = 'gt-label gt-tip';
  const v = new Vector3();
  const toScreen = (p) => { v.fromArray(p).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  // Each label tries the places round its part and takes the best: never over another label, off the arrows if it can,
  // and near its part. It keeps its place unless a clearly better one turns up, so labels do not hop about.
  const SPOTS = [];
  for (const dy of [-34, -8, -60, 20, -88, 48, 78, -116, 108]) for (const side of [0, 1, 2]) SPOTS.push([side, dy]);
  function placeLabels() {
    const narrow = w < 520, x0 = leftInset + 6, lit = hover || pointed, mid = (leftInset + w) / 2, reach = narrow ? 16 : 40, busy = arrows.points(), placed = [];
    for (const l of labels) {
      v.set(l.p[0] + l.move[0] * now.apart, l.p[1] + l.move[1] * now.apart, l.p[2] + l.move[2] * now.apart).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      const on = v.z < 1 && x > x0 && x < w - 6 && y > 6 && y < h - bottomInset - 6 && (!lit || lit === l.part);
      for (const e of [l.el, l.path, l.dot]) e.classList.toggle('is-on', on);
      if (!on) continue;
      const lw = l.el.offsetWidth, lh = l.el.offsetHeight;
      let best = null;
      SPOTS.forEach(([side, dy], i) => {
        const left = side === 1 ? x >= mid : x < mid, tx = clamp(side === 2 ? x - lw / 2 : left ? x - reach - lw : x + reach, x0, w - lw - 6), ty = clamp(y + dy, 6, h - bottomInset - lh - 6);
        let cost = i * 1.2 + (l.spot === i ? -14 : 0) + Math.hypot(Math.max(tx - x, 0, x - tx - lw), Math.max(ty - y, 0, y - ty - lh)) * 0.5;
        for (const r of placed) if (tx < r.x + r.w + 5 && tx + lw + 5 > r.x && ty < r.y + r.h + 5 && ty + lh + 5 > r.y) cost += 400;
        for (const [px, py] of busy) if (px > tx - 9 && px < tx + lw + 9 && py > ty - 9 && py < ty + lh + 9) cost += 30;
        if (!best || cost < best.cost) best = { cost, i, tx, ty };
      });
      const { tx, ty } = best;
      l.spot = best.i; placed.push({ x: tx, y: ty, w: lw, h: lh });
      l.el.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
      const ex = clamp(x, tx, tx + lw), ey = clamp(y, ty, ty + lh);
      l.path.setAttribute('d', `M${ex.toFixed(1)} ${ey.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`);
      l.dot.setAttribute('cx', x.toFixed(1)); l.dot.setAttribute('cy', y.toFixed(1));
    }
  }

  // Pointing at the machine: which part is under the pointer. Checked at most once a frame, and only after the pointer moves.
  const ray = new Raycaster(), ndc = new Vector2();
  let pointAt = null;
  function point() {
    if (!pointAt) return;
    const [x, y] = pointAt; pointAt = null;
    ndc.set(x / w * 2 - 1, 1 - y / h * 2);
    ray.setFromCamera(ndc, camera);
    const solid = pieces.filter((p) => p.mesh.visible && !(p.layer === 'cover' && now.cover > 0.4) && NAMES[p.part]).map((p) => p.mesh);
    const hit = ray.intersectObjects(solid, false)[0];
    pointed = hit ? hit.object.userData.part : null;
    canvas.classList.toggle('is-over', !!pointed);
    tip.classList.toggle('is-on', !!pointed);
    if (pointed) {
      tip.textContent = NAMES[pointed];
      tip.style.transform = `translate(${Math.min(w - tip.offsetWidth - 6, x + 16).toFixed(1)}px,${Math.max(6, y - 34).toFixed(1)}px)`;
    }
  }
  const jump = (part) => goTo(sections.find((x) => x.dataset.shot === STEP_OF[part]));
  function goTo(s) {
    if (!s) return;
    const r = s.getBoundingClientRect();
    const top = wideQ.matches ? r.top + window.scrollY - (window.innerHeight - r.height) / 2 : r.top + window.scrollY - canvas.closest('.gt-stage').getBoundingClientRect().height - parseFloat(getComputedStyle(root).getPropertyValue('--top') || 57);
    window.scrollTo({ top: s === sections[0] ? 0 : top, behavior: reducedQ.matches ? 'auto' : 'smooth' });
  }

  // If the frames come slowly, draw less: fewer pixels first, then fewer streaks and no dust.
  const lean = { air: false };
  let slowT = 0, slowN = 0;
  function pace(sec) {
    if (steady || sec > 0.25) return;
    slowT += sec; slowN++;
    if (slowN < 40) return;
    const avg = slowT / slowN; slowT = 0; slowN = 0;
    if (avg < 0.034) return;
    if (ratio > 1) { ratio = Math.max(1, ratio - 0.3); renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); }
    else if (!lean.air) { lean.air = true; dust.mesh.visible = false; for (const f of flows) { const half = Math.floor(f.heads.n / 2); f.mesh.geometry.setDrawRange(0, half * 2); f.heads.mesh.geometry.setDrawRange(0, half); if (f.trail) f.trail.mesh.geometry.setDrawRange(0, half * (f.trail.n / f.heads.n)); } }
  }

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tint = new Color();
  function frame(ms) {
    raf = 0;
    const raw = (ms - last) / 1000, dt = clamp(raw, 0, 0.05); last = ms;
    pick();
    const still = reducedQ.matches;
    const moving = playing && ms - lastInput < IDLE_AFTER * 1000;
    label(moving);
    if (moving) pace(raw);
    const k = still ? 1 : 1 - Math.exp(-dt * 2.6);
    // hovering a word for a part inside the closed machine opens it
    const inside = hover && m.opens(hover);
    // a shot may frame itself differently for an upright picture
    const view = shot.tall && w < h * 1.15 ? shot.tall : shot;
    const goal = { cover: inside ? Math.max(1, shot.cover) : shot.cover, apart: shot.apart, flow: shot.flow, plume: shot.plume || 0, fill: shot.fill || 0, city: shot.city || 0, day: shot.day || 0, charge: shot.charge || 0, send: shot.send || 0, az: view.az, el: view.el, hw: view.box[0], hh: view.box[1] };
    v.fromArray(view.target);
    if (first) {
      // the first frame: everything in place, except that the camera starts a little wide and to one side and settles
      first = false;
      Object.assign(now, goal); now.target.copy(v);
      if (!still) { now.az -= 0.3; now.hw *= 1.22; now.hh *= 1.22; }
    }
    let delta = 0;
    for (const key2 in goal) { delta += Math.abs(goal[key2] - now[key2]); now[key2] += (goal[key2] - now[key2]) * k; }
    delta += now.target.distanceTo(v); now.target.lerp(v, k);
    if (lightUp < 1) { lightUp = Math.min(1, lightUp + dt / 1.6); delta += 1; }
    renderer.toneMappingExposure = exposure * (1 + 0.12 * now.apart) * lightUp * lightUp * (3 - 2 * lightUp);
    // parts are moving, so their shadows need drawing again
    if (Math.abs(goal.apart - now.apart) + Math.abs(goal.cover - now.cover) > 0.002 || lightUp < 1) renderer.shadowMap.needsUpdate = true;

    if (moving) { const way = shot.back ? -1 : 1; angle += dt * 1.15 * PACE * way; flowT += dt * PACE * way; }

    const lit = hover || pointed;
    const focus = hover ? new Set((m.together && m.together[hover]) || [hover]) : shot.focus && new Set(shot.focus);
    const burning = now.cover * (1 - now.apart);
    const heat = m.heatOf(focus), running = 1 - now.apart;
    if (sunDisc) {
      const s = m.sun(flowT, now.day);
      if (s.power !== undefined) key.intensity = 2.45 * s.power;
      sunDisc.position.set(...s.at);
      key.position.set(...s.lamp);
      if (Math.abs(s.tilt - sunTilt) > 0.008) { sunTilt = s.tilt; renderer.shadowMap.needsUpdate = true; }
    }
    for (const p of pieces) {
      let want = !focus || focus.has(p.part) ? 0 : p.part === 'shaft' ? 0.5 : 0.9;
      if (pointed && !hover && p.part !== pointed) want = Math.max(want, 0.3);
      delta += Math.abs(want - p.dim); p.dim += (want - p.dim) * k;
      const mark = lit && p.part === lit ? 0.13 : 0;
      for (const c of p.chunks) {
        c.mat.color.copy(c.base).lerp(ground, p.dim);
        c.mat.envMapIntensity = 1 - p.dim * 0.85;
        c.mat.emissive.copy(accent).multiplyScalar(mark);
        if (m.lit && m.lit[c.id] && c.glow) c.mat.emissive.add(tint.copy(c.glow).multiplyScalar(m.lit[c.id](now) * (1 - p.dim * 0.6)));
        if (c.heat) c.mat.emissive.add(tint.copy(c.glow || hotMetal).multiplyScalar(c.heat * (c.always ? running * 0.8 : burning * heat) * burnGain * (1 - p.dim * 0.6)));
      }
      const e = now.apart;
      p.mesh.position.set(p.at[0] + p.move[0] * e, p.at[1] + p.move[1] * e, p.at[2] + p.move[2] * e);
      if (p.layer === 'cover') {
        if (!p.fades) p.mesh.position.y += m.lift * now.cover; // a front that only fades away, such as a tower's
        const o = clamp(1 - now.cover * (p.fades ? 1 : 1 - e) * 1.25, 0, 1);
        for (const c of p.chunks) { c.mat.opacity = o; c.mat.depthWrite = o > 0.98; }
        p.mesh.visible = o > 0.02; p.mesh.castShadow = o > 0.6;
      } else if (p.tracks) p.mesh.rotation.z = sunTilt > 8 ? 0 : sunTilt;
      else if (p.lean) p.mesh.rotation.x = p.lean;
      else if (p.layer === 'rotor') p.mesh.rotation[p.axis || 'x'] = angle * (p.spin || 1);
      // on a wide screen, a part that would stand behind the opening words stays away until its own step
      if (shot.away) p.mesh.visible = !(leftInset && shot.away === p.part) && p.mesh.visible;
      else if (!p.mesh.visible && p.layer !== 'cover') p.mesh.visible = true;
    }
    // the floor goes down with the base when the machine comes apart
    floor.position.y = m.floor - 0.01 + m.floorDrop * now.apart;
    dotGrid.position.y = floor.position.y;

    const flicker = moving ? 1 + Math.sin(flowT * 17) * 0.05 + Math.sin(flowT * 31) * 0.04 : 1;
    for (const f of flames) {
      const own = moving ? 1 + Math.sin(flowT * 23 + f.userData.phase) * 0.12 : 1;
      f.material.opacity = burning * heat * (dark ? 0.34 : 0.45) * own;
      f.scale.setScalar(f.userData.size * flicker * own);
      f.visible = f.material.opacity > 0.02;
    }
    for (const l of lamps) l.intensity = (l.userData.always ? running : burning * heat) * l.userData.power * flicker * burnGain;

    // camera: far enough back that the box fits in the part of the picture the text leaves free, turned by the shot,
    // the reader's drag and (a little) by where the pointer is
    const fov = camera.fov * Math.PI / 180, tanV = Math.tan(fov / 2);
    const freeW = (w - leftInset) / w, freeH = (h - bottomInset) / h;
    const dist = (Math.max(now.hh / (tanV * freeH), now.hw / (tanV * camera.aspect * freeW)) * 1.02 + 2.5) * (plate ? plateFar : 1); // a still needs the whole plant in frame
    // the view follows the finger a touch behind it, and keeps turning a little after a flick, slowing to a stop
    if (!drag && (vYaw || vPitch)) {
      yawG += vYaw * dt; pitchG = clamp(pitchG + vPitch * dt, -0.6, 0.9);
      const slow = Math.exp(-dt * 3.2); vYaw *= slow; vPitch *= slow;
      if (Math.abs(vYaw) < 0.02) vYaw = 0;
      if (Math.abs(vPitch) < 0.02) vPitch = 0;
      if (pitchG <= -0.6 || pitchG >= 0.9) vPitch = 0;
      delta += Math.abs(vYaw) + Math.abs(vPitch);
    }
    const kd = still ? 1 : 1 - Math.exp(-dt * 16);
    delta += Math.abs(yawG - yaw) + Math.abs(pitchG - pitch);
    yaw += (yawG - yaw) * kd; pitch += (pitchG - pitch) * kd;
    const az = now.az + yaw, el = clamp(now.el + pitch, -0.05, 1.2);
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(now.target);
    camera.lookAt(now.target);
    camera.setViewOffset(w, h, -leftInset / 2, bottomInset / 2, w, h);
    camera.updateMatrixWorld();
    sky.mesh.position.copy(camera.position);
    scene.fog.near = dist + 22; scene.fog.far = dist + 150;
    point();

    const scale = h * ratio / (2 * tanV);
    const flowOn = now.flow * (1 - now.apart);
    for (const f of flows) {
      const on = f.when ? flowOn * now[f.when] : flowOn;
      f.material.opacity = on * (dark ? 0.9 : 0.85);
      f.heads.material.uniforms.opacity.value = on * (dark || m.solid ? 1 : 0.6); // thin streaks need their full strength on a pale sky
      f.mesh.visible = f.heads.mesh.visible = on > 0.02;
      if (f.trail) { f.trail.mesh.visible = f.mesh.visible; f.trail.material.uniforms.opacity.value = f.heads.material.uniforms.opacity.value; f.trail.material.uniforms.scale.value = scale; }
      if (f.mesh.visible) { f.update(flowT, ground, focus, dark ? 1.35 : 1, dark); f.heads.material.uniforms.scale.value = scale; }
    }
    if (plume) {
      const plumeOn = Math.max(now.plume, flowOn * (!focus || focus.has(m.plume.part) ? 1 : 0.2));
      plume.mesh.visible = plumeOn > 0.02;
      if (plume.mesh.visible) { plume.update(flowT, dark, plumeOn); plume.material.uniforms.scale.value = scale; }
    }
    if (dust.mesh.visible) { dust.update(flowT, dark); dust.material.uniforms.scale.value = scale; }

    if (plate) {
      // nothing behind or around the machine: no sky, floor, dots, fog, glow or moving air, only the shadow it casts
      dust.mesh.visible = false; scene.fog.near = 1e5; scene.fog.far = 2e5;
      finish.uniforms.shade.value = 0;
      for (const f of flows) { f.mesh.visible = f.heads.mesh.visible = false; if (f.trail) f.trail.mesh.visible = false; }
      if (plume) plume.mesh.visible = false;
      if (sunDisc) sunDisc.visible = false;
    }
    composer.render();
    arrows.draw(toScreen, flowT, w >= 700);
    placeLabels();
    root.dataset.moving = moving ? 'yes' : 'no';
    if (visible && (moving || delta > 0.002 || drag || vYaw || vPitch)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame((ms) => { last = ms - 16; frame(ms); }); }
  function touched() { lastInput = performance.now(); wake(); }

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h;
    // on a wide screen the story lies over the left of the picture and the controls over its foot
    const over = wideQ.matches && story && !plate;
    leftInset = over ? clamp(sections[1].getBoundingClientRect().right - r.left + 24, 0, w * 0.5) : 0;
    finish.uniforms.shade.value = leftInset / w;
    bottomInset = over ? 76 : 0;
    for (const s of [lines, arrows.svg]) s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    wake();
  }

  // ---- input
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: yawG, pitch: pitchG, far: 0 }; vYaw = vPitch = 0; track = [[e.timeStamp, e.clientX, e.clientY]]; canvas.setPointerCapture(e.pointerId); touched(); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (!drag) {
      if (e.pointerType !== 'mouse') return;
      pointAt = [e.clientX - r.left, e.clientY - r.top];
      wake();
      return;
    }
    drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    yawG = drag.yaw - (e.clientX - drag.x) * 0.0045;
    pitchG = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -0.6, 0.9);
    track.push([e.timeStamp, e.clientX, e.clientY]); if (track.length > 8) track.shift();
    touched();
  });
  canvas.addEventListener('pointerup', (e) => {
    // a press that did not turn the machine is a pick: go to the step for the part under it
    if (drag && drag.far < 6) {
      const r = canvas.getBoundingClientRect();
      pointAt = [e.clientX - r.left, e.clientY - r.top]; point();
      if (pointed) jump(pointed);
      if (e.pointerType !== 'mouse') { pointed = null; tip.classList.remove('is-on'); }
    }
    // a flick carries on a little: speed over the last 90 ms of the drag
    if (drag && drag.far >= 6 && !reducedQ.matches && track.length > 1) {
      const t1 = e.timeStamp, end = track[track.length - 1][0], recent = track.filter((t) => end - t[0] < 90);
      // a slow phone sends few moves: always use at least the last two
      if (recent.length < 2) recent.splice(0, recent.length, ...track.slice(-2));
      // a finger that stopped before it lifted leaves the picture where it is
      if (recent.length > 1 && t1 - end < 150) {
        const a = recent[0], b = recent[recent.length - 1], dtm = Math.max(16, b[0] - a[0]) / 1000;
        vYaw = clamp(-((b[1] - a[1]) / dtm) * 0.0045, -3, 3); vPitch = clamp(((b[2] - a[2]) / dtm) * 0.004, -1.5, 1.5);
      }
    }
    drag = null; wake();
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { pointAt = null; pointed = null; tip.classList.remove('is-on'); canvas.classList.remove('is-over'); wake(); });
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (!turn) return;
    e.preventDefault(); yawG += turn[0]; pitchG = clamp(pitchG + turn[1], -0.6, 0.9); touched();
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
  const step = (by) => { const i = sections.findIndex((s) => s.dataset.shot === name); goTo(sections[(i + by + sections.length) % sections.length]); touched(); };
  backBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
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
  wideQ.addEventListener('change', () => { resize(); buildLabels(); });
  reducedQ.addEventListener('change', () => { playing = !reducedQ.matches; wake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) touched(); });

  root.classList.add('is-live');
  pick(); theme(); resize();
  // Safari can run this before the stylesheets are in, when the page's colour is not known yet: take it again once they are
  if (document.readyState !== 'complete') addEventListener('load', () => { theme(); resize(); }, { once: true });
  // for the browser checks
  root.gt = { shot: () => name, hover: () => hover, pointed: () => pointed, yaw: () => yaw, coast: () => [vYaw, vPitch], quality: () => ({ ratio, ...lean }), shots: SHOTS, wake };
}

export function run(machine) {
  if (!root || !canvas) return;
  try { start(machine); } catch (err) { root.classList.add('is-flat'); console.warn('3D view unavailable', err); }
}
