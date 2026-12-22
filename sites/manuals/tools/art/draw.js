// Renders an object, then draws a line wherever the surface turns, steps or ends. Returns two masks: lines and accent.
import * as THREE from 'three';
import { OBJECTS } from './objects.js';

const W = 960, H = 720;
const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, alpha: true, antialias: false });
renderer.setSize(W, H);
const read = () => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d'); x.drawImage(renderer.domElement, 0, 0); return x.getImageData(0, 0, W, H).data; };

window.draw = (name) => {
  const { g, view } = OBJECTS[name]();
  const scene = new THREE.Scene(); scene.add(g);
  const box = new THREE.Box3().setFromObject(g), mid = box.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(18, W / H, 1, 100);
  const dir = new THREE.Vector3(...view).normalize();
  // Stand back until every corner of the object is inside the frame.
  let d = 8;
  for (;; d += 0.25) {
    cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld();
    const fits = [0, 1, 2, 3, 4, 5, 6, 7].every((i) => { const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam); return Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.96; });
    if (fits) break;
  }
  cam.near = d - 6; cam.far = d + 6; cam.updateProjectionMatrix();
  const paint = (material) => { g.traverse((m) => { if (m.isMesh) m.material = material(m); }); renderer.render(scene, cam); return read(); };
  const normals = paint(() => new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }));
  const depth = paint(() => new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }));
  const marks = paint((m) => new THREE.MeshBasicMaterial({ color: m.userData.mark ? 0xffffff : 0x000000, side: THREE.DoubleSide }));

  const lines = new Uint8Array(W * H);
  for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 2; x++) {
    const i = (y * W + x) * 4;
    for (const j of [i + 8, i + W * 8]) {
      const turn = Math.abs(normals[i] - normals[j]) + Math.abs(normals[i + 1] - normals[j + 1]) + Math.abs(normals[i + 2] - normals[j + 2]);
      if (Math.abs(normals[i + 3] - normals[j + 3]) > 100 || turn > 46 || Math.abs(depth[i] - depth[j]) > 5) lines[y * W + x] = 1;
    }
  }
  const out = (alpha) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), img = x.createImageData(W, H);
    for (let p = 0; p < W * H; p++) img.data[p * 4 + 3] = alpha(p);
    x.putImageData(img, 0, 0);
    const small = document.createElement('canvas'); small.width = 480; small.height = 360;
    const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(c, 0, 0, 480, 360);
    return small.toDataURL('image/webp', 0.9);
  };
  return { lines: out((p) => (lines[p] ? 255 : 0)), mark: out((p) => (marks[p * 4] > 128 ? 255 : 0)) };
};
