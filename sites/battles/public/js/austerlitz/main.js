// Austerlitz's page: hands the shared player this battle's history, its art and its camera shots, and shows the hour.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import { create } from './watercolour.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { crystal } from './crystal.js';
import { viewFor } from './mist.js';

// The hour of the day, painted in the corner as the army's artists wrote it under their views.
const hour = document.getElementById('hour');
const clock = (h) => { const m = Math.round((h * 60) / 5) * 5, hh = Math.floor(m / 60); return `${((hh + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`; };
const art = {
  create(canvas, army) {
    const scene = create(canvas, army);
    if (!scene) return null;
    const { draw } = scene;
    scene.draw = (frame) => { draw(frame); const now = clock(battle.hourAt(frame.t)); if (hour.textContent !== now) hour.textContent = now; };
    return scene;
  },
};

// Where the camera stands in each chapter. At the great moments it comes down among the men and looks where they looked:
// up at the heights with the rising sun behind them, and south over the ice into the setting one.
const shots = [
  { x: -8, z: 22, dist: 27, yaw: -2.0, pitch: 0.25, to: { x: -11, z: 7, dist: 62, yaw: -2.25, pitch: 0.34 } },
  { x: -41, z: 41, dist: 31, yaw: 0.4, pitch: 0.3, to: { x: -39.5, z: 34, dist: 40, yaw: 0.1, pitch: 0.34 } },
  { x: -7, z: 4, dist: 34, yaw: -1.75, pitch: 0.24 },
  { x: -3, z: 6, dist: 28, yaw: -1.5, pitch: 0.27, to: { x: 0, z: 5, dist: 34, yaw: -0.95, pitch: 0.32 } },
  { x: 9, z: -16, dist: 46, yaw: -0.85, pitch: 0.34, to: { x: 9, z: -11.5, dist: 27, yaw: -0.45, pitch: 0.25 } },
  { x: -18, z: 24, dist: 40, yaw: -3.55, pitch: 0.32, to: { x: -27, z: 29, dist: 46, yaw: -3.35, pitch: 0.34 } },
  { x: -29, z: 50, dist: 36, yaw: -3.75, pitch: 0.24, to: { x: -34, z: 55, dist: 29, yaw: -3.6, pitch: 0.24 } },
  { x: -22, z: 38, dist: 44, yaw: -3.9, pitch: 0.25, to: { x: -20, z: 36, dist: 60, yaw: -3.95, pitch: 0.28 } },
];
const whole = { x: -8, z: 8, dist: 105, yaw: -2.1, pitch: 0.42 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, closest: 18, lowest: 0.17 });
window.battle = player;
// Out of the mist, in cut and frosted glass (mist.js, crystal.js). The picture opens from where the sun will come up.
mountMoment({ player, ...battle.MOMENT, art: drawn(crystal, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 120}% at 57% 46%)` : ''; } });
mountLessons({ player, battle, sides: ['napoleon', 'allies'], again: 0 });
