// Phone Help: a phone in a thick amber case. As it arrives it buzzes, its apps pop up out of the screen one after another in the
// colours of the site's fixes, and a big tick lands on the corner.
import * as THREE from 'three';
import { canvasTexture, mesh, roundedRect, clamp, smooth } from './kit.js';

const W = 1.36, H = 2.62, DEEP = 0.2;
const APPS = ['#ff6a4a', '#19b5c9', '#ffffff', '#8fd0ff', '#ffc64a', '#0f8a5f', '#e3342f', '#2b5fe3', '#7a4fd6', '#ff8a1e', '#19b5c9', '#ffb3c7'];
const spring = (x) => { x = clamp(x); return x === 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x) * (1 - x); }; // past the mark once, then still

const block = (w, h, r, depth, bevel) => new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r - bevel), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 }).translate(0, 0, bevel);
const shiny = (color, roughness = 0.35) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.25 });

// The glass: night blue with the time, the battery and the bar at the foot.
const glass = () => canvasTexture(512, 1060, (c, w, h) => {
  const night = c.createLinearGradient(0, 0, 0, h); night.addColorStop(0, '#2c21b4'); night.addColorStop(1, '#15132e');
  c.fillStyle = night; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.font = '700 40px "Familjen Grotesk"'; c.fillText('10:09', 48, 74);
  c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeRect(396, 46, 56, 28); c.fillRect(402, 52, 36, 16); c.fillRect(454, 54, 6, 12);
  c.beginPath(); c.arc(w / 2, 58, 13, 0, 7); c.fillStyle = '#0b0a1e'; c.fill();
  c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(w / 2 - 80, h - 34); c.lineTo(w / 2 + 80, h - 34); c.stroke();
});

function tick() {
  const g = new THREE.Group(), white = shiny('#ffffff', 0.3);
  g.add(mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.13, 64).rotateX(Math.PI / 2), shiny('#0f8a5f')));
  const s = new THREE.Shape(), arm = 0.062, path = [[-0.22, 0.01], [-0.06, -0.15], [0.24, 0.17]];
  // the tick as one flat outline, so its corner is clean
  const n = Math.SQRT1_2 * arm;
  [[path[0][0] - n, path[0][1] - n], [path[1][0], path[1][1] - n * 2], [path[2][0] + n, path[2][1] - n], [path[2][0] - n, path[2][1] + n], [path[1][0], path[1][1] + n * 2], [path[0][0] + n, path[0][1] + n]]
    .forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
  s.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 4 }), white, 0, 0, 0.06));
  return g;
}

export function phone() {
  const body = new THREE.Group();
  body.add(mesh(block(W, H, 0.27, DEEP, 0.05), shiny('#ffb81c')));
  body.add(mesh(block(W - 0.13, H - 0.13, 0.21, 0.05, 0.015), shiny('#17162b', 0.2), 0, 0, DEEP - 0.025));
  const face = new THREE.ShapeGeometry(roundedRect(W - 0.19, H - 0.19, 0.18), 20), at = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / (W - 0.19) + 0.5, at.getY(i) / (H - 0.19) + 0.5);
  body.add(mesh(face, new THREE.MeshPhysicalMaterial({ map: glass(), roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12 }), 0, 0, DEEP + 0.027));
  for (const [y, long] of [[0.52, 0.3], [0.12, 0.3]]) body.add(mesh(new THREE.CapsuleGeometry(0.032, long - 0.06, 6, 14), shiny('#e39a00'), W / 2 + 0.005, y, DEEP / 2));

  const key = block(0.29, 0.29, 0.085, 0.13, 0.025);
  const apps = APPS.map((colour, i) => {
    const app = mesh(key, shiny(colour), (i % 3 - 1) * 0.365, 0.72 - Math.floor(i / 3) * 0.385, 0);
    body.add(app);
    return app;
  });
  const done = tick(); done.position.set(0.56, -0.94, DEEP + 0.2); done.rotation.z = -0.06; body.add(done);

  body.rotation.set(-0.2, 0, -0.09);
  body.position.y = H / 2 + 0.06;
  const g = new THREE.Group(); g.add(body); g.rotation.y = -0.42;
  const act = (t) => {
    const buzz = t < 0.3 ? Math.sin(t * 150) * 0.035 * smooth(t / 0.04) * (1 - smooth((t - 0.2) / 0.1)) : 0;
    body.rotation.z = -0.09 + buzz;
    apps.forEach((app, i) => { app.position.z = DEEP - 0.12 + 0.17 * spring((t - 0.26 - i * 0.03) / 0.3); });
    done.scale.setScalar(Math.max(0.001, spring((t - 0.66) / 0.34)));
  };
  act(1);
  return { group: g, act, height: 2.6 };
}
