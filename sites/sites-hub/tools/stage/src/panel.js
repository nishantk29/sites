// A site's own art, standing on the floor as a thick picture. For a site that has no thing of its own on the stage: its
// card.json gives the picture, and a moving version of it if there is one. It swings round to face you as it arrives.
import * as THREE from 'three';
import { std, mesh, roundedRect, smooth } from './kit.js';

const TALL = 2, DEEP = 0.16, FACE = 1024;
export function panel({ art, artDark, motion, mark = '#1b1c1f' }) {
  const g = new THREE.Group(), slab = new THREE.Group();
  const ratio = art ? Math.min(1.9, Math.max(0.7, art.width / art.height)) : 1.5, W = TALL * ratio;
  const wide = Math.round(ratio >= 1 ? FACE : FACE * ratio), high = Math.round(wide / ratio);
  const picture = (source) => { const t = new THREE.CanvasTexture(source); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const print = (img) => {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.width = wide; canvas.height = high;
    c.fillStyle = mark; c.fillRect(0, 0, wide, high);
    if (img) { const k = Math.max(wide / img.width, high / img.height); c.drawImage(img, (wide - img.width * k) / 2, (high - img.height * k) / 2, img.width * k, img.height * k); }
    return picture(canvas);
  };
  const day = print(art), night = artDark ? print(artDark) : day;

  const shape = roundedRect(W, TALL, 0.09);
  const body = mesh(new THREE.ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }), std(mark, { roughness: 0.45 }));
  body.position.z = -DEEP;
  const flat = new THREE.ShapeGeometry(shape, 10), at = flat.attributes.position, uv = flat.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / W + 0.5, at.getY(i) / TALL + 0.5);
  // half lit by the room and half its own light, so its colours stay the site's colours
  const paint = new THREE.MeshStandardMaterial({ map: day, emissiveMap: day, emissive: '#ffffff', emissiveIntensity: 0.45, color: '#a8a8a8', roughness: 0.7 });
  const face = mesh(flat, paint, 0, 0, 0.024);
  face.castShadow = false;
  slab.add(body, face); slab.position.y = TALL / 2 + 0.03; slab.rotation.x = -0.05;
  g.add(slab);

  // The moving picture draws on a canvas of its own. Only the thing in front of you plays; the rest hold still.
  let show = null, moving = null, rested = false;
  const wear = (t) => { paint.map = paint.emissiveMap = t; paint.needsUpdate = true; };
  const load = (dark) => {
    show?.destroy(); moving?.dispose(); show = moving = null; wear(dark ? night : day);
    if (!motion) return;
    const own = document.createElement('canvas');
    try { show = motion.mount(own, { dark }) ?? null; } catch { show = null; }
    if (!show) return;
    show.size(wide, high, 1);
    moving = picture(own);
  };
  return {
    group: g, height: TALL,
    act(t) { g.rotation.y = -1.25 + 1.0 * smooth(t); },
    theme: load,
    // The still stays up until start() has a picture to show. A start() that returns false keeps the still.
    async play(on) {
      if (!show) return;
      if (!on) { show.stop(); return; }
      const mine = show;
      rested = false;
      if (await mine.start() !== false && mine === show) wear(moving);
    },
    // called before a frame is drawn: true while there is a new picture to show. One that has played out says so with "done".
    live() { if (!show || rested || paint.map !== moving) return false; rested = !!show.done; moving.needsUpdate = true; return true; },
  };
}
