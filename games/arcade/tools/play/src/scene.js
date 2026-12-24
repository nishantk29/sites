// The arcade's own pieces, glossy and solid enough to throw. The still on the page is taken from this same drawing.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BALL, BRICK, FLOOR, FRUIT, PADDLE, STEP, U, table } from './table.js';
import { score } from './score.js';

/** The still's frame, and where it is seen from. Everything else on the page's canvas is more of the same table. */
export const FRAME = [1200, 1000];
const VIEW = [0.32, 7.4, 11.7], LOOK = [0.32, 1.16, 0];

const gloss = new Map(), mat = (color) => { if (!gloss.has(color)) gloss.set(color, new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 })); return gloss.get(color); };
const rounded = ([x, y, z], r) => new RoundedBoxGeometry(x * 0.985, y * 0.985, z * 0.985, 5, r);
const CUBE = rounded([U, U, U], 0.11), SHAPES = { brick: rounded(BRICK, 0.09), paddle: rounded(PADDLE, 0.145), link: CUBE, ball: new THREE.SphereGeometry(BALL, 48, 32), fruit: new THREE.SphereGeometry(FRUIT, 40, 28) };
function model(p) {
  const g = new THREE.Group(); for (const at of p.cells || [[0, 0, 0]]) { const m = new THREE.Mesh(p.cells ? CUBE : SHAPES[p.kind], mat(p.color)); m.position.set(...at); m.castShadow = m.receiveShadow = true; g.add(m); }
  g.userData.piece = p; return g;
}
function lit(renderer) {
  const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight('#ffffff', 1.9); key.position.set(-3.2, 8, 4.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.blurSamples = 14; key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 0.5, far: 30 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.38 })); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR - 0.002; floor.receiveShadow = true;
  scene.add(key, floor); return scene;
}

export function arcade(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = lit(renderer), game = table(), looks = new Map(game.pieces.map((p) => [p, model(p)])); looks.forEach((g) => scene.add(g));
  const camera = new THREE.PerspectiveCamera(30, FRAME[0] / FRAME[1], 0.5, 200); camera.position.set(...VIEW); camera.lookAt(...LOOK); camera.updateMatrixWorld();
  const goal = score({ THREE, cube: CUBE, unit: U, scene, game, looks }), ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let size = [0, 0], loose = 0;
  const aim = (x, y) => { ray.setFromCamera(new THREE.Vector2((x / size[0]) * 2 - 1, 1 - (y / size[1]) * 2), camera); return ray; };
  const onTable = (x, y, height = FLOOR) => { ground.constant = -height; return aim(x, y).ray.intersectPlane(ground, new THREE.Vector3()); };
  /** The edges of the picture, laid on the table. */
  function fence() {
    const [w, h] = size, near = Math.min(3.1, onTable(w / 2, h - 4).z), far = -3.1;
    const across = (z, x) => { let low = 0, high = h; for (let i = 0; i < 24; i++) { const y = (low + high) / 2, p = onTable(x, y); if (!p || p.z < z || p.z > 60) low = y; else high = y; } return onTable(x, high).x; };
    game.fence({ near, far, left: [across(near, 4), across(far, 4)], right: [across(near, w - 4), across(far, w - 4)] });
  }
  const draw = (seconds = 0) => { for (const [p, g] of looks) { g.position.copy(p.body.position); g.quaternion.copy(p.body.quaternion); } goal.place(seconds); renderer.render(scene, camera); };
  return {
    game, goal, onTable, draw,
    /** width, height: the canvas. picture: where the still sits in it, {x, y, width}. */
    size(width, height, picture, dpr) { size = [width, height]; renderer.setPixelRatio(dpr); renderer.setSize(width, height, false); camera.setViewOffset(picture.width, picture.width * FRAME[1] / FRAME[0], -picture.x, -picture.y, width, height); fence(); },
    /** The piece under a point, or the nearest one within a thumb's reach. */
    pick(x, y, reach = 0) {
      const ways = [[0, 0]]; if (reach) for (let i = 0; i < 8; i++) ways.push([Math.cos(i * 0.785) * reach, Math.sin(i * 0.785) * reach]);
      for (const [dx, dy] of ways) { const hit = aim(x + dx, y + dy).intersectObjects([...looks.values()], true)[0]; if (hit) return { piece: hit.object.parent.userData.piece, point: hit.point }; }
      return null;
    },
    /** Moves everything on by this many seconds. Returns false once all is still. */
    run(seconds, held) {
      loose += Math.min(0.05, seconds); while (loose >= STEP) { if (!goal.on) { held?.(); game.step(); } loose -= STEP; }
      if (game.scored && !held) goal.start(); draw(seconds); return goal.on || !game.resting();
    },
  };
}
