// NYC Trains: one stainless subway car on a length of track. It pulls in as it arrives.
import * as THREE from 'three';
import { std, metal, mesh, canvasTexture, roundedRect, out } from './kit.js';

export function train() {
  const g = new THREE.Group(), car = new THREE.Group();
  const LEN = 4.3, W = 1.12, H = 1.18;
  // side skin: fluted steel, windows, doors, painted once at high resolution
  const S = 2048, SH = Math.round(S * H / LEN);
  const DOORS = [0.2, 0.5, 0.8], dw = 0.105;
  const win = (f) => { for (const x of [0.055, 0.3, 0.6, 0.895]) f(x, x === 0.3 || x === 0.6 ? 0.1 : 0.07); };
  const side = canvasTexture(S, SH, (c, w, h) => {
    c.fillStyle = '#c9ced4'; c.fillRect(0, 0, w, h);
    for (let y = h * 0.62; y < h * 0.95; y += 11) { c.fillStyle = 'rgba(30,38,50,.33)'; c.fillRect(0, y, w, 3); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, y + 3, w, 3); }
    c.fillStyle = '#123f9e'; c.fillRect(0, h * 0.555, w, h * 0.04);
    c.strokeStyle = 'rgba(20,26,34,.6)'; c.lineWidth = 4;
    for (const d of DOORS) for (const s of [-1, 1]) {
      const x = (d + s * dw / 4) * w - dw / 4 * w; c.fillStyle = '#b9bfc6'; c.fillRect(x, h * 0.1, dw / 2 * w, h * 0.86); c.strokeRect(x, h * 0.1, dw / 2 * w, h * 0.86);
    }
    c.font = '700 56px "Familjen Grotesk", sans-serif'; c.fillStyle = '#26303c'; c.textAlign = 'center'; c.fillText('8314', w * 0.35, h * 0.72);
  });
  const glow = canvasTexture(S, SH, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const pane = (x, y, a, b) => {
      const gr = c.createLinearGradient(0, y, 0, y + b); gr.addColorStop(0, '#fff1cf'); gr.addColorStop(0.5, '#e9c98c'); gr.addColorStop(1, '#8a6a3d');
      c.fillStyle = gr; c.beginPath(); c.roundRect(x, y, a, b, 12); c.fill();
      c.fillStyle = 'rgba(40,26,14,.72)'; // people and poles
      for (let i = 0; i < a / 60; i++) { const px = x + 26 + i * 58 + (i * 37) % 17, r = 13; if (px > x + a - 20) break; c.beginPath(); c.arc(px, y + b * 0.52, r, 0, 7); c.fill(); c.fillRect(px - 19, y + b * 0.52 + r - 2, 38, b); }
      c.globalCompositeOperation = 'source-over';
    };
    win((x, a) => pane(x * w - a / 2 * w + 0.01 * w, h * 0.18, a * w - 0.02 * w, h * 0.32));
    for (const d of DOORS) for (const s of [-1, 1]) pane((d + s * dw / 4) * w - 0.016 * w, h * 0.17, 0.032 * w, h * 0.36);
    // clear anything that spilled under the glass
    c.fillStyle = '#000'; c.fillRect(0, h * 0.535, w, h); c.fillRect(0, 0, w, h * 0.165);
  });
  const skin = new THREE.MeshStandardMaterial({ map: side, metalness: 0.85, roughness: 0.36, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: 1.0 });
  const steel = metal('#c4c9cf', 0.38), dark = std('#1b1f25', { roughness: 0.7, metalness: 0.4 }), roofM = metal('#8f959c', 0.5);
  // body: a rounded section pushed along the track, with flat painted sides laid on it
  const sec = roundedRect(W, H, 0.17), body = mesh(new THREE.ExtrudeGeometry(sec, { depth: LEN, bevelEnabled: false, curveSegments: 12 }), steel);
  body.rotation.y = Math.PI / 2; body.position.set(-LEN / 2, 0, 0); car.add(body);
  for (const s of [-1, 1]) {
    const p = mesh(new THREE.PlaneGeometry(LEN - 0.02, H - 0.22), skin, 0, 0, s * (W / 2 + 0.004)); if (s < 0) p.rotation.y = Math.PI; p.castShadow = false; car.add(p);
  }
  // roof: a shallow vault and the air units
  const roof = mesh(new THREE.CylinderGeometry(0.75, 0.75, LEN - 0.08, 40, 1, false, Math.PI / 2 - 0.72, 1.44), roofM, 0, -0.09, 0);
  roof.rotation.z = Math.PI / 2; car.add(roof);
  for (const x of [-1.15, 1.15]) { const u = mesh(new THREE.ExtrudeGeometry(roundedRect(0.95, 0.55, 0.08), { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), roofM, x, H / 2 + 0.03, 0); u.rotation.x = -Math.PI / 2; car.add(u); for (let i = -3; i <= 3; i++) car.add(mesh(new THREE.BoxGeometry(0.02, 0.012, 0.42), dark, x + i * 0.11, H / 2 + 0.15, 0)); }
  // the cab end
  const F = 1024, face = canvasTexture(F, Math.round(F * H / W), (c, w, h) => {
    c.fillStyle = '#c3c8ce'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#10151c'; c.beginPath(); c.roundRect(w * 0.06, h * 0.08, w * 0.88, h * 0.47, 60); c.fill();
    c.fillStyle = '#b8bec5'; c.fillRect(w * 0.36, h * 0.13, w * 0.28, h * 0.87); c.strokeStyle = '#3a424c'; c.lineWidth = 7; c.strokeRect(w * 0.36, h * 0.13, w * 0.28, h * 0.87);
    c.fillStyle = '#18202a'; c.beginPath(); c.roundRect(w * 0.41, h * 0.19, w * 0.18, h * 0.32, 24); c.fill();
    c.fillStyle = '#123f9e'; c.fillRect(0, h * 0.6, w * 0.355, h * 0.045); c.fillRect(w * 0.645, h * 0.6, w * 0.355, h * 0.045);
    c.fillStyle = '#9a38a1'; c.beginPath(); c.arc(w * 0.215, h * 0.32, w * 0.105, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '700 160px "Familjen Grotesk", Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', w * 0.215, h * 0.33);
    c.fillStyle = '#f2b63c'; c.font = '700 62px "Familjen Grotesk", sans-serif'; c.fillText('Flushing', w * 0.79, h * 0.28); c.fillText('Main St', w * 0.79, h * 0.35);
  });
  const faceGlow = canvasTexture(F, Math.round(F * H / W), (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#c65fd0'; c.beginPath(); c.arc(w * 0.215, h * 0.32, w * 0.105, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 160px "Familjen Grotesk", Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', w * 0.215, h * 0.33);
    c.fillStyle = '#ffb52e'; c.font = '700 62px "Familjen Grotesk", sans-serif'; c.fillText('Flushing', w * 0.79, h * 0.28); c.fillText('Main St', w * 0.79, h * 0.35);
  });
  const shape = new THREE.ShapeGeometry(roundedRect(W, H, 0.17), 12), uv = shape.attributes.uv, ps = shape.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / W + 0.5, ps.getY(i) / H + 0.5);
  const cab = mesh(shape, new THREE.MeshStandardMaterial({ map: face, metalness: 0.7, roughness: 0.32, emissiveMap: faceGlow, emissive: '#fff', emissiveIntensity: 0.9 }), LEN / 2 + 0.004, 0, 0); cab.rotation.y = Math.PI / 2; car.add(cab);
  for (const z of [-0.41, 0.41]) { const l = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 24), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff3d6', emissiveIntensity: 2.4 }), LEN / 2 + 0.075, -0.3, z); l.rotation.z = Math.PI / 2; car.add(l); const rim = mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 28), steel, LEN / 2 + 0.085, -0.3, z); rim.rotation.y = Math.PI / 2; car.add(rim); }
  car.add(mesh(new THREE.BoxGeometry(0.16, 0.13, 0.34), dark, LEN / 2 + 0.12, -H / 2 - 0.02, 0));
  // trucks
  const wheels = [];
  for (const x of [-1.35, 1.35]) {
    car.add(mesh(new THREE.BoxGeometry(1.05, 0.13, 0.86), dark, x, -H / 2 - 0.1, 0));
    for (const dx of [-0.32, 0.32]) for (const z of [-0.37, 0.37]) { const w = mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 32), metal('#7d838a', 0.35), x + dx, -H / 2 - 0.185, z); w.rotation.x = Math.PI / 2; car.add(w); wheels.push(w); }
    for (const z of [-0.45, 0.45]) car.add(mesh(new THREE.BoxGeometry(0.95, 0.1, 0.05), std('#2a3038', { metalness: 0.5 }), x, -H / 2 - 0.17, z));
  }
  car.add(mesh(new THREE.BoxGeometry(1.1, 0.2, 0.7), dark, 0, -H / 2 - 0.13, 0));
  car.position.y = H / 2 + 0.34 + 0.12;
  g.add(car);
  // track: rails on ties
  const rail = new THREE.Shape(); rail.moveTo(-0.055, 0); rail.lineTo(0.055, 0); rail.lineTo(0.05, 0.015); rail.lineTo(0.012, 0.03); rail.lineTo(0.012, 0.08); rail.lineTo(0.032, 0.09); rail.lineTo(0.032, 0.115); rail.lineTo(-0.032, 0.115); rail.lineTo(-0.032, 0.09); rail.lineTo(-0.012, 0.08); rail.lineTo(-0.012, 0.03); rail.lineTo(-0.05, 0.015);
  const railG = new THREE.ExtrudeGeometry(rail, { depth: 5.4, bevelEnabled: false }), railM = metal('#a7a39c', 0.32), tie = std('#4a372a', { roughness: 0.95 });
  for (const z of [-0.37, 0.37]) { const r = mesh(railG, railM, -2.7, 0.06, z); r.rotation.y = Math.PI / 2; g.add(r); }
  for (let i = 0; i < 15; i++) g.add(mesh(new THREE.BoxGeometry(0.17, 0.07, 1.36), tie, -2.6 + i * 0.372, 0.035, 0));
  g.scale.setScalar(0.72);
  g.rotation.y = -0.72;
  return { group: g, height: 1.5, act: (t) => { const x = -3.4 * (1 - out(t)); car.position.x = x; for (const w of wheels) w.rotation.y = -x / 0.155; car.visible = t > 0.001; } };
}
