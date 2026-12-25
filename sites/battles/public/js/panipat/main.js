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
const wide = [
  { x: -10, z: -10, dist: 128, yaw: 0.66, pitch: 0.74 },
  { x: -3, z: 16, dist: 172, yaw: 0.42, pitch: 0.86 },
  { x: -6, z: 2, dist: 112, yaw: 0.62, pitch: 0.7 },
  { x: 0, z: 14, dist: 176, yaw: 0.4, pitch: 0.96 },
  { x: 5, z: -1, dist: 104, yaw: 0.76, pitch: 0.64 },
  { x: -3, z: 20, dist: 118, yaw: 0.5, pitch: 0.8 },
  { x: 0, z: 12, dist: 196, yaw: 0.36, pitch: 1.0 },
];
// A phone shows a nearly square picture, so the camera swings further round and the lines run from corner to corner,
// which is the only way a long line of carts fits a narrow screen at a size worth looking at.
const tall = [
  { x: 2, z: -13, dist: 124, yaw: 1.0, pitch: 0.78 },
  { x: 0, z: 14, dist: 160, yaw: 0.9, pitch: 0.86 },
  { x: 0, z: 2, dist: 128, yaw: 1.05, pitch: 0.82 },
  { x: 0, z: 14, dist: 180, yaw: 0.85, pitch: 0.95 },
  { x: 3, z: 0, dist: 110, yaw: 0.95, pitch: 0.7 },
  { x: 0, z: 16, dist: 124, yaw: 0.9, pitch: 0.82 },
  { x: 0, z: 12, dist: 196, yaw: 0.36, pitch: 1.0 },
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
