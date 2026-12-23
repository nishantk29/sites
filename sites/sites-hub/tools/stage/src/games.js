// Game Night: a hand of cards, two dice and some chips. The hand fans out and the dice drop as it arrives.
import * as THREE from 'three';
import { std, mesh, canvasTexture, roundedRect, out, smooth, clamp } from './kit.js';

const CW = 0.92, CH = 1.3;
function pip(c, suit, x, y, s, flip) {
  c.save(); c.translate(x, y); if (flip) c.rotate(Math.PI); c.scale(s, s); c.beginPath();
  if (suit === 'h') { c.moveTo(0, 46); c.bezierCurveTo(-70, -4, -46, -52, -18, -46); c.bezierCurveTo(-6, -44, 0, -32, 0, -24); c.bezierCurveTo(0, -32, 6, -44, 18, -46); c.bezierCurveTo(46, -52, 70, -4, 0, 46); }
  if (suit === 'd') { c.moveTo(0, -52); c.quadraticCurveTo(16, -18, 38, 0); c.quadraticCurveTo(16, 18, 0, 52); c.quadraticCurveTo(-16, 18, -38, 0); c.quadraticCurveTo(-16, -18, 0, -52); }
  if (suit === 's') { c.moveTo(0, -50); c.bezierCurveTo(10, -26, 50, -4, 40, 20); c.bezierCurveTo(32, 38, 10, 30, 5, 18); c.quadraticCurveTo(6, 40, 18, 50); c.lineTo(-18, 50); c.quadraticCurveTo(-6, 40, -5, 18); c.bezierCurveTo(-10, 30, -32, 38, -40, 20); c.bezierCurveTo(-50, -4, -10, -26, 0, -50); }
  if (suit === 'c') { for (const [a, b] of [[0, -24], [-24, 8], [24, 8]]) { c.moveTo(a + 21, b); c.arc(a, b, 21, 0, 7); } c.moveTo(-5, 0); c.quadraticCurveTo(-4, 36, -18, 50); c.lineTo(18, 50); c.quadraticCurveTo(4, 36, 5, 0); }
  c.fill(); c.restore();
}
const LAY = { A: [[0.5, 0.5]], 7: [[0.32, 0.22], [0.68, 0.22], [0.5, 0.36], [0.32, 0.5], [0.68, 0.5], [0.32, 0.78], [0.68, 0.78]], 8: [[0.32, 0.22], [0.68, 0.22], [0.5, 0.36], [0.32, 0.5], [0.68, 0.5], [0.5, 0.64], [0.32, 0.78], [0.68, 0.78]], 9: [[0.32, 0.2], [0.68, 0.2], [0.32, 0.4], [0.68, 0.4], [0.5, 0.5], [0.32, 0.6], [0.68, 0.6], [0.32, 0.8], [0.68, 0.8]], 5: [[0.32, 0.22], [0.68, 0.22], [0.5, 0.5], [0.32, 0.78], [0.68, 0.78]] };
const face = (rank, suit) => canvasTexture(720, Math.round(720 * CH / CW), (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = suit === 'h' || suit === 'd' ? '#c1121f' : '#17161a';
  for (const [x, y] of LAY[rank]) pip(c, suit, x * w, y * h, rank === 'A' ? 3.4 : 1.5, y > 0.5);
  for (const f of [0, 1]) { c.save(); if (f) { c.translate(w, h); c.rotate(Math.PI); } c.font = '400 118px "Young Serif", Georgia, serif'; c.textAlign = 'center'; c.fillText(rank, 78, 128); pip(c, suit, 78, 190, 0.82); c.restore(); }
});
export function games() {
  const g = new THREE.Group(), hand = new THREE.Group();
  const shape = new THREE.ShapeGeometry(roundedRect(CW, CH, 0.07), 10), uv = shape.attributes.uv, p = shape.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CH + 0.5);
  const back = canvasTexture(512, 724, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c2b6b'; c.fillRect(32, 32, w - 64, h - 64); c.strokeStyle = '#ffffff'; c.lineWidth = 3; for (let i = -h; i < w + h; i += 34) { c.beginPath(); c.moveTo(i, 32); c.lineTo(i + h, h + 32); c.moveTo(i, 32); c.lineTo(i - h, h + 32); c.stroke(); } c.lineWidth = 32; c.strokeStyle = '#ffffff'; c.strokeRect(16, 16, w - 32, h - 32); });
  const bm = new THREE.MeshPhysicalMaterial({ map: back, roughness: 0.4, clearcoat: 0.3, side: THREE.FrontSide }), rim = std('#e4e8ee');
  const cards = [['9', 'c'], ['7', 'd'], ['5', 's'], ['8', 'h'], ['A', 's']].map(([r, s], i) => {
    const pivot = new THREE.Group(), k = new THREE.Group();
    const core = mesh(new THREE.ExtrudeGeometry(roundedRect(CW, CH, 0.07), { depth: 0.012, bevelEnabled: false, curveSegments: 10 }), rim, 0, 0, -0.006);
    const f = mesh(shape, new THREE.MeshStandardMaterial({ map: face(r, s), color: '#e0e3e8', roughness: 0.75, envMapIntensity: 0.6 }), 0, 0, 0.0075), b = mesh(shape, bm, 0, 0, -0.0075); b.rotation.y = Math.PI; f.castShadow = b.castShadow = false;
    k.add(core, f, b); k.position.set(0, CH / 2 + 0.36, i * 0.03); pivot.add(k); hand.add(pivot); return pivot;
  });
  hand.position.set(0.05, 0.02, -0.25); hand.rotation.x = -0.16; g.add(hand);
  // dice
  const die = (size, color, dot) => {
    const d = new THREE.Group(), s = size, r = s * 0.16;
    const geo = new THREE.BoxGeometry(s, s, s, 14, 14, 14), q = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); c.copy(v).clampScalar(-s / 2 + r, s / 2 - r); v.sub(c).normalize().multiplyScalar(r).add(c); q.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); d.add(mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 })));
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
    const sides = [[1, [0, 0, 1]], [6, [0, 0, -1]], [5, [0, 1, 0]], [2, [0, -1, 0]], [3, [1, 0, 0]], [4, [-1, 0, 0]]], dg = new THREE.SphereGeometry(s * 0.088, 20, 12), dm = std(dot, { roughness: 0.35 });
    for (const [n, a] of sides) { const nrm = new THREE.Vector3(...a), qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm); for (const [x, y] of P[n]) { const m = mesh(dg, dm); m.scale.z = 0.28; m.position.set(x * s * 0.255, y * s * 0.255, s / 2).applyQuaternion(qn); m.quaternion.copy(qn); m.castShadow = false; d.add(m); } }
    return d;
  };
  const d1 = die(0.44, '#c1121f', '#ffffff'), d2 = die(0.44, '#eef1f5', '#17161a');
  g.add(d1, d2);
  // chips
  const chipTop = (c1) => canvasTexture(256, 256, (c, w) => { c.fillStyle = c1; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-14, 88, 28, 44); } c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 70, 0, 7); c.stroke(); });
  const edge = (c1) => canvasTexture(1024, 32, (c, w, h) => { c.fillStyle = c1; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) c.fillRect(i * 128 + 38, 0, 52, h); });
  const stack = (x, z, list) => list.forEach((col, i) => { const top = std('#fff', { map: chipTop(col), roughness: 0.45 }), m = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.062, 64), [std('#fff', { map: edge(col), roughness: 0.45 }), top, top], x + Math.sin(i * 2.4) * 0.012, 0.031 + i * 0.064, z); m.rotation.y = i * 1.3; g.add(m); });
  stack(-0.98, 0.55, ['#1c2b6b', '#1c2b6b', '#14603f', '#1c2b6b', '#14603f']); stack(-0.5, 0.86, ['#14603f', '#1c2b6b']);
  const act = (t) => {
    const e = out(t * 1.25); cards.forEach((c, i) => { c.rotation.z = (2 - i) * 0.27 * e; c.children[0].position.y = CH / 2 + 0.36 * 1; });
    const drop = (d, delay, x, z, rx, ry) => { const u = clamp((t - delay) / 0.6), y = Math.abs(Math.cos(u * Math.PI * 1.5)) * (1 - smooth(u)) * 1.7; d.position.set(x + (1 - u) * 0.5, 0.22 + y, z); d.rotation.set(rx * (1 - out(u)), ry + (1 - out(u)) * 2, 0); d.visible = t > delay; };
    drop(d1, 0.15, 0.62, 0.86, 9, 0.5); drop(d2, 0.25, 1.12, 0.5, -8, -0.35);
  };
  g.rotation.y = -0.2; g.scale.setScalar(1.16);
  return { group: g, height: 2.4, act };
}
