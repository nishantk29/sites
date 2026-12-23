// The home picture: the arcade's own pieces (a brick wall with its ball and paddle, a pile of falling blocks, a coiled line)
// as soft glossy shapes on the floor. Drawn with three.js and saved as one still with a clear background.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = { clay: '#E39A78', pine: '#9CCB8F', sky: '#8FB5E0', lilac: '#B9A6E0', gold: '#EFCB6A', sand: '#C9A27E', teal: '#7FC6C0', rose: '#D9A3C7', moss: '#A7C47A' };

window.shoot = async () => {
  const canvas = document.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(1200, 1000, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0d8, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(-3, 7, 3); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 9; sun.shadow.blurSamples = 24; sun.shadow.bias = -0.0004; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const mat = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.2 });
  const put = (geo, color, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const U = 0.52;
  const cube = new RoundedBoxGeometry(U * 0.94, U * 0.94, U * 0.94, 5, 0.13);
  const block = (color, gx, gy, gz, ox = 0, oz = 0, ry = 0) => put(cube, color, gx * U + ox, U * 0.47 + gy * U, gz * U + oz, ry);

  // the pile of falling blocks, in the middle
  const pile = [[sky(), [[0, 0], [1, 0], [2, 0], [3, 0]]], [C.clay, [[0, 1], [0, 2], [1, 2]]], [C.pine, [[2, 1], [3, 1], [3, 2]]]];
  function sky() { return C.sky; }
  pile.forEach(([color, cells]) => cells.forEach(([x, y]) => block(color, x - 1.5, y, 0, -0.2, 1.0)));
  // one piece still in the air, tipped
  [[0, 0], [1, 0], [2, 0], [1, 1]].forEach(([x, y]) => { const m = block(C.lilac, x - 1, 0, 0, 0.2, 0.2); m.position.y = U * 0.47 + y * U + 1.6; m.rotation.set(0.15, 0.4, 0.1); });

  // the wall, its ball and the paddle, on the left
  const brick = new RoundedBoxGeometry(0.8, 0.34, 0.46, 5, 0.1);
  [[C.clay, C.gold, C.rose], [C.sky, C.teal, C.pine]].forEach((row, r) => row.forEach((color, i) => put(brick, color, -3.15 + i * 0.84, 0.17, -2.7 + r * 0.55)));
  put(new THREE.SphereGeometry(0.23, 48, 32), '#FFFFFF', -2.3, 1.0, -0.9);
  put(new RoundedBoxGeometry(1.3, 0.3, 0.4, 5, 0.12), C.gold, -2.2, 0.15, 2.2, -0.04);

  // the coiled line, on the right
  const path = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [1, 3], [1, 4], [2, 4], [2, 4], [3, 4]];
  path.forEach(([x, z], i) => put(cube, i === path.length - 1 ? C.moss : C.pine, 1.5 + x * U * 1.1, U * 0.47, -2.5 + z * U * 1.25));
  put(new THREE.SphereGeometry(0.17, 32, 24), C.clay, 1.5 + 0.4 * U * 1.1, 0.17, -2.5 + 4 * U * 1.25 + 1.0 * U * 1.25);

  const cam = new THREE.PerspectiveCamera(30, 1.2, 0.1, 100); cam.position.set(0, 10.6, 7.5); cam.lookAt(0, 0.2, 0.1);
  renderer.render(scene, cam);
  return canvas.toDataURL('image/webp', 0.9);
};
