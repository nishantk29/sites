// Photographs one object with a gloss finish: soft studio light, a room to reflect and a soft shadow under it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBJECTS } from './objects.js';

const PAINT = { body: '#f4f4f0', ink: '#23262d', accent: '#e5432a' };
const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, alpha: true, antialias: true });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const mats = Object.fromEntries(Object.entries(PAINT).map(([k, c]) => [k, new THREE.MeshPhysicalMaterial({ color: c, roughness: k === 'body' ? 0.34 : 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide, shadowSide: THREE.FrontSide })]));

// w, h: the finished picture. It is drawn at twice that and scaled down, so edges stay smooth.
window.draw = (name, w, h) => {
  const W = w * 2, H = h * 2;
  renderer.setSize(W, H);
  const { g, view } = OBJECTS[name]();
  g.traverse((m) => { if (m.isMesh) { m.material = mats[m.userData.paint]; m.castShadow = m.receiveShadow = true; } });
  const scene = new THREE.Scene(); scene.add(g);
  scene.environment = env; scene.environmentIntensity = 0.55;
  const box = new THREE.Box3().setFromObject(g), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const key = new THREE.DirectionalLight('#ffffff', 1.7);
  key.position.set(mid.x - 2.5, box.max.y + 6, mid.z + 3.5); key.target.position.copy(mid);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 24; key.shadow.blurSamples = 25; key.shadow.bias = -0.0004;
  const r = Math.max(size.x, size.z) * 1.1 + 1;
  Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 30 });
  scene.add(key, key.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = box.min.y - 0.002; floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(18, W / H, 1, 200);
  const dir = new THREE.Vector3(...view).normalize();
  // Stand back until every corner of the object is inside the frame.
  let d = 8;
  for (;; d += 0.25) {
    cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld();
    const fits = [0, 1, 2, 3, 4, 5, 6, 7].every((i) => { const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam); return Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95; });
    if (fits) break;
  }
  renderer.render(scene, cam);
  const small = document.createElement('canvas'); small.width = w; small.height = h;
  const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(renderer.domElement, 0, 0, w, h);
  return small.toDataURL('image/webp', 0.88);
};
