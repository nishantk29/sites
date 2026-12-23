// Small helpers the six objects share: materials, canvas textures, rounded shapes and bent sheets of paper.
import * as THREE from 'three';

export const rgb = (hex) => new THREE.Color(hex);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
export const metal = (color, roughness = 0.3, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1, ...o });

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// A picture drawn once on a canvas. draw(ctx, w, h) works in canvas pixels.
export function canvasTexture(w, h, draw, { srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

// A sheet of paper with a front, a back and a thin edge, bent by at(u, v) -> [x, y, z]. bend(at) moves the same sheet again.
export function sheet(nu, nv, front, back, thick = 0.006) {
  const g = new THREE.BufferGeometry(), n = (nu + 1) * (nv + 1);
  const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [], a = (i, j, s) => s * n + j * (nu + 1) + i;
  for (let s = 0; s < 2; s++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = a(i, j, s); uv[k * 2] = s ? 1 - i / nu : i / nu; uv[k * 2 + 1] = j / nv;
  }
  const quad = (p, q, r, t) => idx.push(p, q, r, q, t, r);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) quad(a(i, j, 0), a(i + 1, j, 0), a(i, j + 1, 0), a(i + 1, j + 1, 0));
  const half = idx.length;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) quad(a(i + 1, j, 1), a(i, j, 1), a(i + 1, j + 1, 1), a(i, j + 1, 1));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.addGroup(0, half, 0); g.addGroup(half, idx.length - half, 1);
  const m = new THREE.Mesh(g, [front, back]);
  m.castShadow = m.receiveShadow = true;
  const P = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3();
  m.bend = (at) => {
    const e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      P.fromArray(at(u, v));
      U.fromArray(at(Math.min(1, u + e), v)).sub(P.clone().fromArray(at(Math.max(0, u - e), v)));
      V.fromArray(at(u, Math.min(1, v + e))).sub(new THREE.Vector3().fromArray(at(u, Math.max(0, v - e))));
      N.crossVectors(U, V).normalize().multiplyScalar(thick / 2);
      const k = a(i, j, 0) * 3, q = a(i, j, 1) * 3;
      pos[k] = P.x + N.x; pos[k + 1] = P.y + N.y; pos[k + 2] = P.z + N.z;
      pos[q] = P.x - N.x; pos[q + 1] = P.y - N.y; pos[q + 2] = P.z - N.z;
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };
  return m;
}

// Points along a line made of straight runs and arcs, by distance. Used for the receipt's curl.
export function ribbonPath(segments) {
  const pts = [[0, 0]]; let dir = 0;
  for (const { len, turn = 0 } of segments) {
    const n = Math.max(2, Math.ceil(Math.abs(turn) * 14) + 2);
    for (let i = 0; i < n; i++) {
      dir += turn / n / 2;
      const [x, y] = pts.at(-1);
      pts.push([x + Math.cos(dir) * len / n, y + Math.sin(dir) * len / n]);
      dir += turn / n / 2;
    }
  }
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { total: d.at(-1), at(s) {
    s = Math.min(Math.max(s, 0), d.at(-1));
    let i = 1; while (i < d.length - 1 && d[i] < s) i++;
    const t = (s - d[i - 1]) / (d[i] - d[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  } };
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const out = (x) => 1 - (1 - clamp(x)) ** 3;
