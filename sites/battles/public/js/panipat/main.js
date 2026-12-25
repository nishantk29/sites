// Panipat's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './miniature.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { enamel } from './enamel.js';
import { viewFor } from './press.js';

// Where the camera stands in each chapter. Every shot looks from the south-east, so Babur's men face one way
// across the page and the Sultan's the other, as two armies do across a painted opening.
// A wide screen lays the words over the left of a broad picture, and the camera looks at the lines fairly squarely.
// Each shot stands close enough to see turbans and harness, and glides (`to`) through what its step describes.
const wide = [
  { x: -24, z: -24, dist: 66, yaw: 0.5, pitch: 0.3, to: { x: -4, z: -15, dist: 50, yaw: 0.68, pitch: 0.46 } },
  { x: -4, z: 32, dist: 52, yaw: 0.5, pitch: 0.46, to: { x: -12, z: -4, dist: 76, yaw: 0.62, pitch: 0.42 } },
  { x: -8, z: -3, dist: 48, yaw: 0.6, pitch: 0.46, to: { x: -4, z: -4, dist: 58, pitch: 0.5 } },
  { x: 0, z: 12, dist: 96, yaw: 0.4, pitch: 0.9 },
  { x: 5, z: -1, dist: 70, yaw: 0.76, pitch: 0.64 },
  { x: -3, z: 18, dist: 48, yaw: 0.5, pitch: 0.62, to: { x: -3, z: 20, dist: 62, yaw: 0.42 } },
  { x: -2, z: 20, dist: 54, yaw: 0.42, pitch: 0.66, to: { x: 0, z: 10, dist: 112, yaw: 0.36, pitch: 0.9 } },
];
// A phone shows a nearly square picture, so the camera swings further round and the lines run from corner to corner,
// which is the only way a long line of carts fits a narrow screen at a size worth looking at.
const tall = [
  { x: -24, z: -24, dist: 70, yaw: 0.7, pitch: 0.3, to: { x: -4, z: -15, dist: 46, yaw: 0.98, pitch: 0.48 } },
  { x: -3, z: 34, dist: 46, yaw: 0.9, pitch: 0.48, to: { x: -10, z: -2, dist: 70, yaw: 0.92, pitch: 0.42 } },
  { x: -8, z: -3, dist: 46, yaw: 1.0, pitch: 0.46, to: { x: -5, z: -4, dist: 52, pitch: 0.5 } },
  { x: 0, z: 14, dist: 100, yaw: 0.85, pitch: 0.95 },
  { x: 3, z: 0, dist: 70, yaw: 0.95, pitch: 0.7 },
  { x: -3, z: 19, dist: 42, yaw: 0.9, pitch: 0.64, to: { x: -3, z: 21, dist: 54, yaw: 0.8 } },
  { x: -2, z: 21, dist: 48, yaw: 0.8, pitch: 0.68, to: { x: 0, z: 12, dist: 104, yaw: 0.5, pitch: 0.94 } },
];
const whole = { x: 0, z: 4, dist: 236, yaw: 0.36, pitch: 1.04 };

// The player reads these each frame, so they are swapped in place when the picture changes shape (a phone turned on its side).
const stage = document.getElementById('stage');
const shots = wide.map((shot) => ({ ...shot }));
const choose = () => (stage.clientWidth > stage.clientHeight * 1.5 ? wide : tall).forEach((shot, i) => Object.assign(shots[i], shot));
choose();
new ResizeObserver(choose).observe(stage);

quietNames();
const player = mountPlayer({ battle, art, shots, whole, seed: 1526 });
window.battle = player;
// The crush, seen from above in enamel (press.js, enamel.js). The green ground comes first, then each man grows from a drop.
mountMoment({ player, ...battle.MOMENT, fps: 30, art: drawn(enamel, viewFor), reveal: (box, k) => { box.style.opacity = k < 0.4 ? String(k * 2.5) : ''; } });
mountLessons({ player, battle, sides: ['babur', 'ibrahim'], again: 42 });
