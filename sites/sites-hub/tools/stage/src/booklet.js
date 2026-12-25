// Manuals: an instruction booklet, open at an exploded drawing. The page turns as it arrives.
import * as THREE from 'three';
import { std, metal, mesh, canvasTexture, sheet, smooth } from './kit.js';

const PW = 1.3, PH = 1.86;
function drawing(c, w, h) {
  // a loudspeaker taken apart along its axis, in line, the way a manual shows it
  c.save(); c.translate(w * 0.5, h * 0.45); c.rotate(-0.42);
  c.lineJoin = 'round'; c.strokeStyle = '#161616';
  const ring = (x, r, k = 0.42, fill = '#fff', lw = 5) => { c.lineWidth = lw * 1.9; c.fillStyle = fill; c.beginPath(); c.ellipse(x, 0, r * k, r, 0, 0, 7); c.fill(); c.stroke(); };
  c.setLineDash([16, 12]); c.lineWidth = 6; c.beginPath(); c.moveTo(-w * 0.47, 0); c.lineTo(w * 0.47, 0); c.stroke(); c.setLineDash([]);
  const barrel = (x, len, r, fill = '#fff') => { c.lineWidth = 9; c.fillStyle = fill; c.beginPath(); c.ellipse(x, 0, r * 0.42, r, 0, Math.PI / 2, Math.PI * 1.5); c.lineTo(x + len, -r); c.ellipse(x + len, 0, r * 0.42, r, 0, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); c.stroke(); ring(x + len, r, 0.42, fill); };
  barrel(-w * 0.4, 70, 95); ring(-w * 0.4 + 70, 60);
  barrel(-w * 0.2, 26, 190, '#ffdf3d'); ring(-w * 0.2 + 26, 160); ring(-w * 0.2 + 26, 80); ring(-w * 0.2 + 30, 34, 0.42, '#161616');
  ring(w * 0.03, 200); ring(w * 0.03, 165);
  barrel(w * 0.17, 30, 205); for (let i = 1; i < 6; i++) ring(w * 0.17 + 30, 205 - i * 33, 0.42, '#fff', 3.5);
  c.restore();
}
function page(right, art) {
  return canvasTexture(1024, Math.round(1024 * PH / PW), (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#161616'; c.textBaseline = 'alphabetic';
    if (right && art) {
      // the drawing from the Manuals site itself
      const aw = w - 120, ah = aw * art.height / art.width;
      for (const [dx, dy] of [[0, 0], [2.5, 0], [0, 2.5], [2.5, 2.5]]) c.drawImage(art, 60 + dx, h * 0.45 - ah / 2 + dy, aw, ah); // its fine lines, heavy enough to read on a turned page
      c.fillStyle = '#5d5c58'; [0.82, 0.86, 0.9].forEach((y, i) => c.fillRect(90, y * h, w * (0.8 - i * 0.14), 13));
    } else if (right) {
      c.font = '700 74px "Familjen Grotesk", sans-serif'; c.fillText('Parts', 90, 150);
      drawing(c, w, h);
      c.font = '700 44px "Familjen Grotesk", sans-serif'; [[0.15, 0.72, '1'], [0.33, 0.74, '2'], [0.62, 0.66, '3'], [0.86, 0.53, '4']].forEach(([x, y, n]) => { c.lineWidth = 4; c.beginPath(); c.arc(x * w, y * h, 38, 0, 7); c.stroke(); c.textAlign = 'center'; c.fillText(n, x * w, y * h + 15); });
      c.textAlign = 'left'; c.fillStyle = '#5d5c58'; [0.82, 0.86, 0.9].forEach((y, i) => c.fillRect(90, y * h, w * (0.8 - i * 0.14), 13));
      c.fillStyle = '#161616'; c.fillText('7', w - 120, h - 66);
    } else {
      c.font = '700 74px "Familjen Grotesk", sans-serif'; c.fillText('Before you start', 90, 150);
      c.fillStyle = '#ffdf3d'; c.fillRect(90, 210, w - 180, 210); c.fillStyle = '#161616'; c.beginPath(); c.moveTo(190, 250); c.lineTo(260, 375); c.lineTo(120, 375); c.fill(); c.fillStyle = '#ffdf3d'; c.fillRect(184, 290, 12, 45); c.fillRect(184, 345, 12, 12);
      c.fillStyle = '#161616'; c.fillRect(310, 272, w - 480, 15); c.fillRect(310, 312, w - 520, 15); c.fillRect(310, 352, w - 600, 15);
      c.fillStyle = '#5d5c58'; for (let i = 0; i < 17; i++) c.fillRect(90, 500 + i * 46, (w - 180) * (i % 5 === 4 ? 0.55 : 0.9 + (i * 13 % 10) / 100), 13);
      c.fillStyle = '#161616'; c.font = '700 44px "Familjen Grotesk", sans-serif'; c.fillText('6', 90, h - 66);
    }
  });
}
export function booklet({ art } = {}) {
  const g = new THREE.Group(), book = new THREE.Group();
  const paper = (map) => new THREE.MeshStandardMaterial({ map, color: '#e6e9ec', roughness: 0.85 }), L = paper(page(false)), Rr = paper(page(true, art));
  const cover = std('#16171a', { roughness: 0.55 });
  // each half is a stack of leaves that swells near the fold; edges stay flat
  const lift = (u) => 0.13 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.06)) ** 0.8 * (1 - u * 0.55);
  const half = (sx, mat, lower = 0, m2 = std('#eef1f4')) => {
    const s = sheet(26, 2, sx > 0 ? mat : mat, m2, 0.004);
    s.bend((u, v) => { const d = sx > 0 ? u : 1 - u; return [sx * d * PW, lift(d) - lower * (1 - d * 0.2), (0.5 - v) * PH]; });
    return s;
  };
  for (let i = 5; i >= 0; i--) for (const sx of [-1, 1]) { const s = half(sx, i ? std('#f6f8fa') : sx < 0 ? L : Rr, i * 0.013); s.scale.set(1 + i * 0.003, 1, 1); book.add(s); }
  const cv = sheet(40, 2, cover, cover, 0.012); cv.bend((u, v) => { const x = (u - 0.5) * 2 * (PW + 0.03); return [x, lift(Math.abs(x) / (PW + 0.03)) - 0.09, (0.5 - v) * (PH + 0.05)]; }); book.add(cv);
  const st = metal('#c9ced4', 0.25); for (const z of [-0.5, 0.5]) { const s = mesh(new THREE.CapsuleGeometry(0.011, 0.16, 4, 10), st, 0, 0.055, z); s.rotation.x = Math.PI / 2; book.add(s); }
  // the leaf in the air
  const leaf = sheet(30, 2, L, Rr, 0.004); book.add(leaf);
  const fly = (t) => {
    const a = Math.PI * (0.02 + 0.98 * smooth(t)), rest = 0.16;
    const stop = Math.PI * (1 - rest), th = Math.min(a, stop) ;
    leaf.bend((u, v) => {
      // from the right page over to the left, bending as it goes, and left standing a little open
      const d = 1 - u, b = th - Math.sin(th) * 0.9 * (1 - d) * 0.6, r = d * PW;
      const x = Math.cos(b) * r, y = 0.05 + Math.sin(b) * r + 0.05 * Math.sin(d * Math.PI);
      return [x, y, (0.5 - v) * PH];
    });
  };
  book.rotation.x = 0.62; book.position.set(0, 0.86, 0); g.add(book);
  // a plain steel reading stand behind it
  const rod = metal('#2b2e33', 0.4), bar = (w, h, d, x, y, z, rx = 0) => { const b = mesh(new THREE.BoxGeometry(w, h, d), rod, x, y, z); b.rotation.x = rx; g.add(b); };
  bar(1.7, 0.03, 1.5, 0, 0.7, -0.03, 0.62); bar(1.7, 0.12, 0.03, 0, 0.3, 0.62, 0.62); bar(0.06, 1.02, 0.06, 0, 0.52, -0.5, -0.12); bar(1.1, 0.04, 0.8, 0, 0.02, -0.2);
  g.rotation.y = -0.28; g.scale.setScalar(1.08);
  return { group: g, height: 2.1, act: fly };
}
