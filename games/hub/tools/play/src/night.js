// The pieces on the front page, real enough to push: roll a die, knock a pawn, bring down the cards. Drawn with the
// same solids, light and camera as the still (tools/art), so the page changes from one to the other without a jump.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { card, coin, die, pawn } from '../../art/objects.js';
import { BALANCE, FLOOR, STEP, table } from './table.js';
import { ready, team } from './team.js';

const WHITE = '#f6f5f2', INK = '#1d1b26';
const MAKE = {
  ace: () => card('A', 's', { back: true }), king: () => card('K', 'h', { back: true }), queen: () => card('Q', 'd', { ground: '#2fb187', ink: WHITE, back: true }),
  red: () => die('#e5484d', [5, 1, 3, 2, 6, 4]), white: () => die(WHITE, [3, 6, 2, 4, 1, 5], INK),
  yellow: () => pawn('#f5b82e'), blue: () => pawn('#4f7df5'), gold: () => coin(), rose: () => coin('#e5484d'),
};
/** The still's frame: 1280 by 720, seen from here. Everything else on the page's canvas is more of the same table. */
const FRAME = [1280, 720], VIEW = [0.08, 0.42, 1.6], ABOVE = [0.02, 1.5, 0.95];

function lit(renderer) {
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight('#ffffff', 1.7); key.position.set(-2.4, 7, 3.6); key.target.position.set(0.1, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.blurSamples = 16; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 0.5, far: 30 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22 })); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR - 0.002; floor.receiveShadow = true;
  scene.add(key, key.target, floor); return scene;
}
const shade = (g) => { g.traverse((m) => { if (m.isMesh) { m.material.side = THREE.DoubleSide; m.material.shadowSide = THREE.FrontSide; m.castShadow = m.receiveShadow = true; } }); return g; };

export function night(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = lit(renderer), game = table(), looks = new Map();
  for (const p of game.pieces) {
    const holder = new THREE.Group(), model = shade(MAKE[p.id]()); if (p.kind === 'pawn') model.position.y = -BALANCE;
    holder.add(model); holder.userData.piece = p; looks.set(p, holder); scene.add(holder);
  }
  const camera = new THREE.PerspectiveCamera(18, FRAME[0] / FRAME[1], 1, 200), middle = new THREE.Vector3(0.08, 0.22, 0.05), eye = new THREE.Vector3();
  const side = team({ THREE, pawn, shade, scene, floor: FLOOR, game, looks, foot: BALANCE });
  let size = [0, 0], loose = 0, up = 0;

  const look = () => {
    eye.set(...VIEW).normalize().lerp(new THREE.Vector3(...ABOVE).normalize(), up).normalize();
    camera.position.copy(middle).addScaledVector(eye, DISTANCE + up * 5); camera.lookAt(middle.x, middle.y - up * 0.9, middle.z - up * 0.2); camera.updateMatrixWorld();
  };
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR);
  const aim = (x, y) => { ray.setFromCamera(new THREE.Vector2((x / size[0]) * 2 - 1, 1 - (y / size[1]) * 2), camera); return ray; };
  const onTable = (x, y, height = FLOOR) => { ground.constant = -height; return aim(x, y).ray.intersectPlane(ground, new THREE.Vector3()); };
  /** The edges of the picture, laid on the table. */
  function fence() {
    const [w, h] = size, at = (x, y) => onTable(x, y), near = Math.min(2.4, at(w / 2, h - 6).z), top = at(w / 2, h * 0.5), far = Math.max(-3.4, top ? top.z : -3.4);
    const across = (z, x) => { let lo = 0, hi = h; for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, p = at(x, y); if (!p || p.z < z || p.z > 40) lo = y; else hi = y; } return at(x, hi).x; };
    game.fence({ near, far, left: [across(near, 4), across(far, 4)], right: [across(near, w - 4), across(far, w - 4)] });
  }
  const draw = (seconds = 0) => { for (const [p, g] of looks) { g.position.copy(p.body.position); g.quaternion.copy(p.body.quaternion); } up = side.place(seconds); look(); renderer.render(scene, camera); };

  return {
    game, side,
    /** width, height: the canvas. picture: where the still sits in it, {x, y, width}. */
    size(width, height, picture, dpr) {
      size = [width, height]; renderer.setPixelRatio(dpr); renderer.setSize(width, height, false);
      const s = picture.width / FRAME[0]; camera.setViewOffset(picture.width, FRAME[1] * s, -picture.x, -picture.y, width, height); look(); fence();
    },
    /** The piece under a point, or the nearest one within a thumb's reach. */
    pick(x, y, reach = 0) {
      const ways = [[0, 0]]; if (reach) for (let i = 0; i < 8; i++) ways.push([Math.cos(i * 0.785) * reach, Math.sin(i * 0.785) * reach]);
      for (const [dx, dy] of ways) {
        const hit = aim(x + dx, y + dy).intersectObjects([...looks.values()].filter((g) => g.visible), true)[0]; if (!hit) continue;
        let o = hit.object; while (!o.userData.piece) o = o.parent; return { piece: o.userData.piece, point: hit.point };
      }
      return null;
    },
    onTable,
    /** Moves everything on by this many seconds. Returns false once all is still. */
    run(seconds, held) {
      loose += Math.min(0.05, seconds); while (loose >= STEP) { if (!side.on) { held?.(); game.step(); } loose -= STEP; }
      if (ready(game) && !held) side.start();
      draw(seconds); return side.on || !game.resting();
    },
    draw, destroy() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}
/** How far back the camera stands: near enough to fill the still's frame. */
const DISTANCE = 15.4;
