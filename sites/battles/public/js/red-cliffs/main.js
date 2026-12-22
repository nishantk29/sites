// Red Cliffs' page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './ink.js';

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  { x: 0, z: -2, dist: 200, yaw: 0, pitch: 0.95 },
  { x: 0, z: 0, dist: 118, yaw: 0.1, pitch: 0.8 },
  { x: -4, z: -12, dist: 150, yaw: -0.12, pitch: 0.9 },
  { x: -12, z: 4, dist: 104, yaw: 0.22, pitch: 0.72 },
  { x: -6, z: -10, dist: 112, yaw: -0.1, pitch: 0.78 },
  { x: 0, z: -14, dist: 150, yaw: 0.12, pitch: 0.88 },
  { x: -22, z: -30, dist: 170, yaw: -0.08, pitch: 1.0 },
];
const whole = { x: 0, z: -4, dist: 232, yaw: 0, pitch: 1.05 };

window.battle = mountPlayer({ battle, art, shots, whole, seed: 208 });
