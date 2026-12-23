// What hangs in the air round the machine: soft round specks drawn as points (the heads of the flow streaks, dust
// in the light, the heat above the stack), and the sky the stage fades into.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, Mesh, NormalBlending, Points, ShaderMaterial,
  SphereGeometry,
} from 'three';

const SPECK_VERT = `
attribute vec3 tint; attribute float size; attribute float alpha;
uniform float scale; uniform float maxPx;
varying vec3 vTint; varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = size * scale / max(0.1, -mv.z);
  gl_PointSize = clamp(px, 1.0, maxPx);
  gl_Position = projectionMatrix * mv;
  vTint = tint;
  vAlpha = alpha * min(1.0, px); // a speck smaller than a pixel fades instead of flickering
}`;
const SPECK_FRAG = `
uniform float opacity;
varying vec3 vTint; varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, d);
  gl_FragColor = vec4(vTint, a * a * vAlpha * opacity);
}`;

// n soft points. Fill pos, tint, size and alpha, then call changed().
export function specks(n, maxPx) {
  const g = new BufferGeometry();
  const pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('tint', new BufferAttribute(tint, 3));
  g.setAttribute('size', new BufferAttribute(size, 1));
  g.setAttribute('alpha', new BufferAttribute(alpha, 1));
  const material = new ShaderMaterial({
    uniforms: { scale: { value: 1000 }, maxPx: { value: maxPx }, opacity: { value: 1 } },
    vertexShader: SPECK_VERT, fragmentShader: SPECK_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const mesh = new Points(g, material);
  mesh.frustumCulled = false;
  const changed = () => { for (const k of ['position', 'tint', 'size', 'alpha']) g.attributes[k].needsUpdate = true; };
  const glow = (on) => { material.blending = on ? AdditiveBlending : NormalBlending; material.needsUpdate = true; };
  return { mesh, material, pos, tint, size, alpha, changed, glow, n };
}

function seeded(seed) {
  let h = seed;
  return () => (h = (h * 16807) % 2147483647) / 2147483647;
}

// Dust drifting slowly through the light.
// span: the machine's reach along x; floor: its floor height
export function makeDust(n, span, floor) {
  const s = specks(n, 22), rnd = seeded(11), home = [];
  for (let i = 0; i < n; i++) {
    home.push([span[0] + rnd() * (span[1] - span[0]), floor + 0.4 + rnd() * 15, -9 + rnd() * 22, rnd() * 6.28, 0.5 + rnd()]);
    s.size[i] = 0.05 + rnd() * 0.09;
  }
  const c = new Color(), mid = (span[0] + span[1]) / 2 + 1, reach = (span[1] - span[0]) / 2 + 1;
  function update(t, dark) {
    c.set(dark ? 0xaec4e6 : 0x8f8674);
    for (let i = 0; i < n; i++) {
      const [x, y, z, ph, v] = home[i], o = i * 3;
      s.pos[o] = x + Math.sin(t * 0.11 * v + ph) * 0.9;
      s.pos[o + 1] = y + Math.sin(t * 0.07 * v + ph * 2) * 0.6;
      s.pos[o + 2] = z + Math.cos(t * 0.09 * v + ph) * 0.9;
      s.tint[o] = c.r; s.tint[o + 1] = c.g; s.tint[o + 2] = c.b;
      // brighter near the middle of the lamp's pool, and each one glints slowly
      const pool = Math.max(0, 1 - Math.hypot(x - mid, z) / reach);
      s.alpha[i] = (dark ? 0.5 : 0.28) * pool * (0.55 + 0.45 * Math.sin(t * 0.5 * v + ph * 3));
    }
    s.changed();
  }
  return { ...s, update };
}

// The heat leaving the stack: wide, faint puffs that rise, spread and lean with the wind.
// top: { at: [x, y, z] of the stack's mouth, wide: how broad it starts, pale: true for cooler, wetter exhaust }
export function makePlume(n, top) {
  const s = specks(n, 420), rnd = seeded(23), seeds = [];
  for (let i = 0; i < n; i++) seeds.push({ u: (i + rnd()) / n, a: rnd(), f: rnd(), v: 0.8 + rnd() * 0.4, ph: rnd() * 6.28 });
  const hot = new Color(), cool = new Color(), c = new Color();
  const [cx, cy, cz] = top.at, wide = top.wide || 1;
  function update(t, dark, strength) {
    hot.set(top.pale ? (dark ? 0x9aa9bd : 0xb9b6ad) : dark ? 0xffa868 : 0xb98a66); cool.set(dark ? 0x4d5f7c : 0xa9a394);
    for (let i = 0; i < n; i++) {
      const q = seeds[i], u = (q.u + t * 0.05 * q.v) % 1, o = i * 3;
      s.pos[o] = cx + (q.a - 0.5) * 1.5 * wide + u * u * 6 + Math.sin(u * 5 + q.ph) * u * 0.9;
      s.pos[o + 1] = cy - 0.4 + u * 15;
      s.pos[o + 2] = cz + (q.f - 0.5) * 2.2 * wide * (1 + u * 2.2) + Math.cos(u * 4 + q.ph) * u * 0.8;
      s.size[i] = 2.4 + u * 7;
      c.copy(hot).lerp(cool, Math.min(1, u * 2.6));
      s.tint[o] = c.r; s.tint[o + 1] = c.g; s.tint[o + 2] = c.b;
      s.alpha[i] = Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.5 * (dark ? 0.06 : 0.16) * strength;
    }
    s.changed();
  }
  return { ...s, update };
}

// The sky: darker overhead, a band of haze where it meets the floor.
export function makeSky() {
  const material = new ShaderMaterial({
    uniforms: { top: { value: new Color() }, haze: { value: new Color() }, glow: { value: new Color() } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 top; uniform vec3 haze; uniform vec3 glow;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = mix(haze, top, smoothstep(-0.02, 0.5, d.y));
        c += glow * pow(max(0.0, 1.0 - abs(d.y - 0.02) * 5.0), 3.0); // a thin brighter line at the horizon
        gl_FragColor = vec4(c, 1.0);
      }`,
    side: BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const mesh = new Mesh(new SphereGeometry(300, 32, 16), material);
  mesh.renderOrder = -10; mesh.frustumCulled = false;
  return { mesh, material };
}
