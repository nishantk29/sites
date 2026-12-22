// Policy Receipts: a till roll standing on the floor with the scorecard printed on it. It prints as it arrives.
import * as THREE from 'three';
import { std, mesh, canvasTexture, sheet, ribbonPath, out } from './kit.js';

const W = 1.5;
export function receipt({ rows = [], total = '', who = '' }) {
  const g = new THREE.Group();
  const path = ribbonPath([
    { len: 0.5, turn: 0.35 }, { len: 0.55, turn: 1.0 }, { len: 1.25, turn: 0.32 }, { len: 0.75, turn: 0.5 }, { len: 0.75, turn: 1.75 }, { len: 0.5, turn: 1.9 }, { len: 0.22, turn: 1.3 },
  ]);
  const L = path.total;
  const print = canvasTexture(1024, Math.round(1024 * L / W), (c, w, h) => {
    c.fillStyle = '#fffdf7'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d1b1a'; c.textBaseline = 'alphabetic';
    const line = (y, dash = true) => { c.fillStyle = '#1d1b1a'; if (dash) for (let x = 90; x < w - 90; x += 26) c.fillRect(x, y, 15, 4); else c.fillRect(90, y, w - 180, 5); };
    // the sheet starts at the top of the curl, so the print starts a third of the way down
    let y = h * 0.36;
    c.textAlign = 'center';
    c.font = '400 118px "Young Serif", Georgia, serif'; c.fillText('Policy', w / 2, y); c.fillText('Receipts', w / 2, y + 118);
    y += 200; c.font = '500 44px "Familjen Grotesk", sans-serif'; c.fillText(who, w / 2, y);
    y += 52; line(y); y += 92;
    c.font = '600 58px "Familjen Grotesk", sans-serif';
    for (const [name, n] of rows) { c.textAlign = 'left'; c.fillText(name, 90, y); c.textAlign = 'right'; c.fillText(String(n), w - 90, y); y += 88; }
    y -= 30; line(y, false); y += 92;
    c.font = '700 70px "Familjen Grotesk", sans-serif'; c.textAlign = 'left'; c.fillText('Promises', 90, y); c.textAlign = 'right'; c.fillText(total, w - 90, y);
    y += 70;
    let x = 150, k = 7; while (x < w - 150) { const b = 4 + (k = (k * 16807) % 2147483647) % 4 * 4; c.fillRect(x, y, b, 170); x += b + 6 + (k >> 3) % 3 * 4; }
    y += 250; for (let i = 0; i < 12; i++) { line(y); y += 120; }
  });
  const paper = new THREE.MeshStandardMaterial({ map: print, roughness: 0.82, side: THREE.FrontSide });
  const back = std('#f3eee2', { roughness: 0.9 });
  const strip = sheet(6, 150, paper, back, 0.012);
  g.add(strip);
  // the roll it came from
  const R = 0.36, roll = new THREE.Group();
  const end = canvasTexture(256, 256, (c, w) => {
    c.fillStyle = '#f6f1e6'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(80,60,40,.22)'; c.lineWidth = 1.2;
    for (let r = 40; r < 128; r += 3.4) { c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.stroke(); }
    c.fillStyle = '#b99a72'; c.beginPath(); c.arc(w / 2, w / 2, 40, 0, 7); c.fill(); c.fillStyle = '#2b1d12'; c.beginPath(); c.arc(w / 2, w / 2, 30, 0, 7); c.fill();
  });
  const cyl = mesh(new THREE.CylinderGeometry(R, R, W, 72), [std('#fbf7ec', { roughness: 0.9 }), std('#fff', { map: end }), std('#fff', { map: end })]);
  cyl.rotation.z = Math.PI / 2; roll.add(cyl); roll.position.set(0, R, -0.62); g.add(roll);

  const place = (t) => {
    const shown = 0.35 + 0.65 * out(t);
    strip.bend((u, v) => {
      const s = v * L * shown;
      const [d, y] = path.at(s);
      return [(u - 0.5) * W, y + 0.012, -0.62 + d * 1 - 0];
    });
    cyl.rotation.x = t * 5;
    print.offset.y = 0;
    print.repeat.y = shown; print.offset.y = 1 - shown;
  };
  place(1);
  g.rotation.y = -0.42;
  return { group: g, act: place, height: 2.6 };
}
