// The home picture: a sand timer, three stacks of score counters and an arrow that has stopped on one of them.
import * as THREE from 'three';

window.shoot = async () => {
  const canvas = document.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(1200, 1000, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a3a30, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-4, 7, 4); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.blurSamples = 24; sun.shadow.bias = -0.0004; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.36 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, ...extra });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96);
  // a counter: a thick disc with rounded shoulders
  const disc = (r, h) => { const b = Math.min(0.07, h / 2.2); return lathe([[0, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r, h - b], [r - b * 0.3, h - b * 0.3], [r - b, h], [0, h]]); };

  // the sand timer
  const timer = new THREE.Group(); timer.position.set(-0.55, 0, -0.35); scene.add(timer);
  const cap = mat('#f0654a');
  add(disc(0.92, 0.2), cap, 0, 0, 0, timer); add(disc(0.92, 0.2), cap, 0, 2.62, 0, timer);
  for (const a of [0.5, 2.6, 4.7]) add(new THREE.CylinderGeometry(0.055, 0.055, 2.45, 24), mat('#fbf8f1'), Math.cos(a) * 0.78, 1.41, Math.sin(a) * 0.78, timer);
  const bulb = [[0.02, 0.2], [0.5, 0.22], [0.63, 0.45], [0.6, 0.78], [0.38, 1.12], [0.1, 1.34], [0.085, 1.41], [0.1, 1.48], [0.38, 1.7], [0.6, 2.04], [0.63, 2.37], [0.5, 2.6], [0.02, 2.62]];
  const sand = mat('#ffc933', { roughness: 0.9 });
  add(lathe([[0, 0.23], [0.55, 0.25], [0.57, 0.36], [0.34, 0.55], [0.06, 0.78], [0, 0.79]]), sand, 0, 0, 0, timer);
  add(lathe([[0, 1.42], [0.07, 1.47], [0.3, 1.66], [0.46, 1.9], [0.3, 1.97], [0, 1.9]]), sand, 0, 0, 0, timer);
  add(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 12), sand, 0, 1.08, 0, timer);
  const glass = add(lathe(bulb), new THREE.MeshPhysicalMaterial({ color: '#dff1ff', transparent: true, opacity: 0.24, roughness: 0.04, clearcoat: 1, depthWrite: false }), 0, 0, 0, timer);
  glass.castShadow = false;

  // score counters, stacked unevenly
  const stack = (x, z, color, count) => { for (let i = 0; i < count; i++) add(disc(0.46, 0.17), mat(color), x + Math.sin(i * 5 + x) * 0.025, i * 0.175, z + Math.cos(i * 3) * 0.025); };
  stack(0.95, -0.55, '#2f6bea', 8); stack(1.72, 0.3, '#22a35a', 5); stack(0.72, 0.62, '#f2b705', 3);

  // the arrow that picks who starts
  const dial = new THREE.Group(); dial.position.set(-1.05, 0, 1.2); scene.add(dial);
  add(disc(0.62, 0.12), mat('#fbf8f1'), 0, 0, 0, dial);
  const s = new THREE.Shape(); s.moveTo(-0.46, -0.08); s.lineTo(0.12, -0.08); s.lineTo(0.12, -0.24); s.lineTo(0.56, 0); s.lineTo(0.12, 0.24); s.lineTo(0.12, 0.08); s.lineTo(-0.46, 0.08); s.closePath();
  const arrow = add(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4 }), mat('#1b1a17'), 0, 0.16, 0, dial);
  arrow.rotation.x = -Math.PI / 2; arrow.rotation.z = 0.35;
  add(disc(0.11, 0.1), mat('#f0654a'), 0, 0.2, 0, dial);

  const cam = new THREE.PerspectiveCamera(30, 1.2, 0.1, 100); cam.position.set(0.3, 4.9, 8); cam.lookAt(0.15, 0.95, 0);
  renderer.render(scene, cam);
  return canvas.toDataURL('image/webp', 0.9);
};
