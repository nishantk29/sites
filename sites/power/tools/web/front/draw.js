// Draws the picture with soft light: the average of many frames, each with the sun and the sky's light from a slightly
// different place and the camera nudged by part of a pixel. Run in a browser by render.mjs.
import { AmbientLight, Color, DirectionalLight, FloatType, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, NoToneMapping, PerspectiveCamera, PCFSoftShadowMap, PMREMGenerator, PlaneGeometry, PointLight, RGBAFormat, Scene, Vector3, WebGLRenderTarget, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAYOUT, build, glow, rotor } from './scene.js';
import { lights } from './machines.js';

const half = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const tone = (x) => { x *= 0.98; const y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); const c = Math.min(1, Math.max(0, x < 0.5 ? x * 0.4 + y * 0.6 : y)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };

const FOV = 0.36; // the angle the camera takes in from side to side: a long lens, so the buildings barely lean

export function draw({ kind, W, lit = false, only = null, frames = 48 }) {
  const L = LAYOUT[kind], H = Math.round(W * (only ? 1 : L.size[1] / L.size[0]));
  const canvas = document.createElement('canvas'), r = new WebGLRenderer({ canvas, alpha: true });
  r.toneMapping = NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = PCFSoftShadowMap; r.setClearColor(0, 0);
  const scene = new Scene(); scene.environment = new PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; // something for the metal to reflect
  const made = only ? null : build(kind);
  if (only) { const g = rotor(2); scene.add(g); } else scene.add(made.root);
  const e = L.eye, span = only ? 4.2 : e.span, away = span / 2 / Math.tan(FOV / 2), cam = new PerspectiveCamera(2 * Math.atan(Math.tan(FOV / 2) * H / W) * 180 / Math.PI, W / H, Math.max(1, away - 40), away + 60), t = only ? new Vector3() : new Vector3(...e.target), el = only ? 0 : e.el;
  cam.position.set(Math.sin(e.az) * Math.cos(el), Math.sin(el), Math.cos(e.az) * Math.cos(el)).multiplyScalar(away).add(t); cam.lookAt(t); cam.updateMatrixWorld();
  const floor = new Mesh(new PlaneGeometry(200, 200), new MeshLambertMaterial({ color: 0xffffff })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.12; floor.receiveShadow = true; if (!only) scene.add(floor);
  const lamp = (power, color) => { const l = new DirectionalLight(color, power); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const c = l.shadow.camera; c.left = c.bottom = -21; c.right = c.top = 21; c.near = 1; c.far = 140; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.target.position.copy(t); scene.add(l, l.target); return l; };
  const sun = lamp(2.5, 0xffd9ac), sky = lamp(1.9, 0xcfe4ff);
  scene.add(new AmbientLight(0xbfd8ff, 0.3));
  let warm = { visible: true }; // the light spilling from the house; it falls on the lawn but not on the page around it
  if (lit) { for (const m of lights()) { m.emissive = new Color(m.userData.lit); m.emissiveIntensity = m.userData.power; } glow.emissive = new Color(glow.userData.lit); glow.emissiveIntensity = 1.5; if (made) { const p = new PointLight(0xffa63d, 7, 7, 1.6); if (!made.home) p.intensity = 0; else p.position.copy(made.home).add(new Vector3(-0.2, 0.2, 1.1)); scene.add(p); warm = p; } } else { glow.emissiveIntensity = 0; }
  const target = new WebGLRenderTarget(W, H, { type: FloatType, format: RGBAFormat, samples: 0 }), buf = new Float32Array(W * H * 4), sums = [0, 1, 2].map(() => new Float32Array(W * H * 4));
  const black = new MeshBasicMaterial({ color: 0 }), white = new MeshBasicMaterial({ color: 0xffffff }), floorMat = floor.material;
  const swap = (m) => scene.traverse((o) => { if (o.isMesh && o !== floor) { if (m) { o.userData.m ??= o.material; o.material = m; } else if (o.userData.m) o.material = o.userData.m; } });
  const shot = (k) => { r.setRenderTarget(target); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(target, 0, 0, W, H, buf); const s = sums[k]; for (let i = 0; i < buf.length; i++) s[i] += buf[i]; };
  for (let f = 1; f <= frames; f++) {
    const a = half(f, 2) * Math.PI * 2, u = half(f, 3), j = [half(f, 5) - 0.5, half(f, 7) - 0.5];
    sun.position.set(-26 + 5 * (half(f, 5) - 0.5), 30, 24 + 5 * (half(f, 7) - 0.5)).add(t);
    const s = Math.sqrt(u) * 0.97; sky.position.set(Math.cos(a) * s, Math.sqrt(1 - s * s) + 0.05, Math.sin(a) * s).multiplyScalar(60).add(t);
    cam.setViewOffset(W, H, j[0], j[1], W, H); cam.updateProjectionMatrix();
    floor.material = black; swap(null); shot(0); r.shadowMap.autoUpdate = false;
    if (!only) { floor.material = floorMat; swap(black); warm.visible = false; shot(1); warm.visible = true; }
    floor.material = black; swap(white); shot(2); swap(null); r.shadowMap.autoUpdate = true;
  }
  // the ground is left clear except for the shadow that falls on it, so the page's own colour shows through
  let open = 0; const g = sums[1]; if (!only) { const seen = []; for (let i = 0; i < W * H; i += 97) if (sums[2][i * 4] < 0.01) seen.push(g[i * 4 + 1]); seen.sort((x, y) => x - y); open = seen[Math.floor(seen.length * 0.9)]; }
  const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d'), im = x.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) {
    const i = ((H - 1 - y) * W + q) * 4, o = (y * W + q) * 4, cov = Math.min(1, sums[2][i] / frames), shade = only || cov > 0.995 ? 0 : (1 - cov) * Math.max(0, Math.min(1, 1 - g[i + 1] / open / Math.max(0.005, 1 - cov)) - 0.05) * 0.65;
    const al = cov + shade;
    for (let k = 0; k < 3; k++) im.data[o + k] = al ? 255 * (cov ? tone(sums[0][i + k] / frames / cov) : 0) * cov / al : 0;
    im.data[o + 3] = 255 * al;
  }
  x.putImageData(im, 0, 0);
  cam.clearViewOffset(); cam.updateProjectionMatrix();
  const flat = (p) => { const v = p.clone().project(cam); return [+((v.x + 1) * 50).toFixed(2), +((1 - v.y) * 50).toFixed(2)]; };
  return { png: out.toDataURL('image/png'), W, H, span, points: made && !made.stops ? { hubs: made.hubs.map(flat) } : made && { line: made.line.map(flat), hubs: made.hubs.map(flat), field: flat(made.field), floods: made.floods.map(flat), home: flat(made.home), names: made.names.map(flat), lands: made.lands.map((l) => l.map(flat)), tops: made.tops.map(flat), lit: Object.fromEntries(Object.entries(made.lit).map(([k, l]) => { const q = l.map(flat), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return [k, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]]; })), stops: Object.fromEntries(Object.entries(made.stops).map(([k, p]) => [k, flat(p)])) } };
}
window.draw = draw;
