// The home picture: a run and a set laid on the table beside the stock. Drawn with three.js, saved as one still.
import * as THREE from 'three';

const W = 0.92, H = 1.3, R = 0.07;
const shape = () => { const s = new THREE.Shape(), x = -W / 2, y = -H / 2;
  s.moveTo(x + R, y); s.lineTo(x + W - R, y); s.quadraticCurveTo(x + W, y, x + W, y + R); s.lineTo(x + W, y + H - R); s.quadraticCurveTo(x + W, y + H, x + W - R, y + H);
  s.lineTo(x + R, y + H); s.quadraticCurveTo(x, y + H, x, y + H - R); s.lineTo(x, y + R); s.quadraticCurveTo(x, y, x + R, y); return s; };
function pip(c, suit, x, y, s, flip) {
  c.save(); c.translate(x, y); if (flip) c.rotate(Math.PI); c.scale(s, s); c.beginPath();
  if (suit === 'h') { c.moveTo(0, 46); c.bezierCurveTo(-70, -4, -46, -52, -18, -46); c.bezierCurveTo(-6, -44, 0, -32, 0, -24); c.bezierCurveTo(0, -32, 6, -44, 18, -46); c.bezierCurveTo(46, -52, 70, -4, 0, 46); }
  if (suit === 'd') { c.moveTo(0, -52); c.quadraticCurveTo(16, -18, 38, 0); c.quadraticCurveTo(16, 18, 0, 52); c.quadraticCurveTo(-16, 18, -38, 0); c.quadraticCurveTo(-16, -18, 0, -52); }
  if (suit === 's') { c.moveTo(0, -50); c.bezierCurveTo(10, -26, 50, -4, 40, 20); c.bezierCurveTo(32, 38, 10, 30, 5, 18); c.quadraticCurveTo(6, 40, 18, 50); c.lineTo(-18, 50); c.quadraticCurveTo(-6, 40, -5, 18); c.bezierCurveTo(-10, 30, -32, 38, -40, 20); c.bezierCurveTo(-50, -4, -10, -26, 0, -50); }
  if (suit === 'c') { for (const [a, b] of [[0, -24], [-24, 8], [24, 8]]) { c.moveTo(a + 21, b); c.arc(a, b, 21, 0, 7); } c.moveTo(-5, 0); c.quadraticCurveTo(-4, 36, -18, 50); c.lineTo(18, 50); c.quadraticCurveTo(4, 36, 5, 0); }
  c.fill(); c.restore();
}
const LAY = { 5: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.5], [0.3, 0.8], [0.7, 0.8]], 6: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.5], [0.7, 0.5], [0.3, 0.8], [0.7, 0.8]],
  7: [[0.3, 0.2], [0.7, 0.2], [0.5, 0.35], [0.3, 0.5], [0.7, 0.5], [0.3, 0.8], [0.7, 0.8]],
  9: [[0.3, 0.2], [0.7, 0.2], [0.3, 0.4], [0.7, 0.4], [0.5, 0.5], [0.3, 0.6], [0.7, 0.6], [0.3, 0.8], [0.7, 0.8]] };
const texture = (draw) => { const c = document.createElement('canvas'); c.width = 644; c.height = 910; draw(c.getContext('2d'), 644, 910); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const face = (rank, suit) => texture((c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = suit === 'h' || suit === 'd' ? '#b3161f' : '#1b1a17';
  for (const [x, y] of LAY[rank]) pip(c, suit, w * (0.14 + x * 0.72), y * h, 1.15, y > 0.5);
  for (const f of [0, 1]) { c.save(); if (f) { c.translate(w, h); c.rotate(Math.PI); } c.font = '700 112px Geist'; c.textAlign = 'center'; c.fillText(rank, 74, 118); pip(c, suit, 74, 176, 0.72); c.restore(); }
});
const back = () => texture((c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#12684e'; c.fillRect(34, 34, w - 68, h - 68);
  c.save(); c.beginPath(); c.rect(34, 34, w - 68, h - 68); c.clip(); c.strokeStyle = '#2dc08d'; c.lineWidth = 6;
  for (let i = -h; i < w + h; i += 58) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i, 0); c.lineTo(i - h, h); c.stroke(); } c.restore();
});

window.shoot = async () => {
  await document.fonts.load('700 100px Geist');
  const canvas = document.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(600, 500, false); renderer.setPixelRatio(1); renderer.setSize(1200, 1000, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.35); sun.position.set(-3, 7, 2); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 8; sun.shadow.blurSamples = 24; sun.shadow.bias = -0.0004; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.34 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const geo = new THREE.ShapeGeometry(shape(), 10), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  const rim = new THREE.MeshStandardMaterial({ color: '#c9d3ce' });
  const card = (map, x, y, z, turn, tip = 0) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(), { depth: 0.014, bevelEnabled: false }), rim); core.castShadow = true;
    const top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.8 })); top.position.z = 0.0155; top.receiveShadow = true;
    g.add(core, top); g.position.set(x, y, z); g.rotation.set(-Math.PI / 2 + tip, 0, turn, 'XYZ'); scene.add(g);
  };
  // the run, fanned
  [['5', 'h'], ['6', 'h'], ['7', 'h']].forEach(([r, s], i) => card(face(r, s), -1.55 + i * 0.52, 0.06 + i * 0.045, 0.62 - (i === 1 ? 0.07 : 0), 0.2 - i * 0.2));
  // the set
  [['9', 'c'], ['9', 'd'], ['9', 's']].forEach(([r, s], i) => card(face(r, s), 0.45 + i * 0.52, 0.06 + i * 0.045, 0.95 - (i === 1 ? 0.07 : 0), 0.16 - i * 0.18));
  // the stock and one card lifting off it
  const b = back();
  for (let i = 0; i < 16; i++) card(b, -0.1 + Math.sin(i * 7) * 0.008, 0.015 * i + 0.01, -0.95, 0.06 + Math.sin(i * 3) * 0.012);
  card(b, 0.72, 0.62, -1.05, -0.42, 0.2);
  const cam = new THREE.PerspectiveCamera(30, 1.2, 0.1, 100); cam.position.set(0, 6.4, 4.9); cam.lookAt(0, 0, -0.05);
  renderer.render(scene, cam);
  return canvas.toDataURL('image/webp', 0.88);
};

// The closing picture: a hand spread wide in an arc, flat, for the foot of every page.
window.shootSpread = async () => {
  await document.fonts.load('700 100px Geist');
  const c = document.createElement('canvas'); c.width = 1600; c.height = 440;
  const x = c.getContext('2d'), w = 190, h = 268, R = 1350, N = 19;
  const suits = ['s', 'h', 'c', 'd'], ranks = ['5', '6', '7', '9'];
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 26; x.shadowOffsetY = 10;
  for (let i = 0; i < N; i++) {
    x.save(); x.translate(800, R + 40); x.rotate((i / (N - 1) - 0.5) * 1.02);
    x.drawImage(face(ranks[(i >> 2) % 4], suits[i % 4]).image, -w / 2, -R, w, h); x.restore();
  }
  return c.toDataURL('image/webp', 0.86);
};
