// Panipat's page: hands the shared player this battle's history, its art and its camera shots.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as art from './miniature.js';

// Where the camera stands in each chapter. Every shot looks from the south-east, so Babur's men face one way
// across the page and the Sultan's the other, as two armies do across a painted opening.
const shots = [
  { x: -6, z: -14, dist: 118, yaw: 0.5, pitch: 0.72 },
  { x: -3, z: 16, dist: 172, yaw: 0.42, pitch: 0.86 },
  { x: -6, z: 2, dist: 112, yaw: 0.62, pitch: 0.7 },
  { x: 0, z: 14, dist: 176, yaw: 0.4, pitch: 0.96 },
  { x: 5, z: -1, dist: 104, yaw: 0.76, pitch: 0.64 },
  { x: -3, z: 20, dist: 118, yaw: 0.5, pitch: 0.8 },
  { x: 0, z: 12, dist: 196, yaw: 0.36, pitch: 1.0 },
];
const whole = { x: 0, z: 4, dist: 236, yaw: 0.36, pitch: 1.04 };

window.battle = mountPlayer({ battle, art, shots, whole, seed: 1526 });
