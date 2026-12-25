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
  { x: -8, z: 16, dist: 86, yaw: -0.25, pitch: 0.31 },
  { x: -37, z: 36, dist: 44, yaw: 0.55, pitch: 0.34 },
  { x: -7, z: 3, dist: 46, yaw: -2.42, pitch: 0.17 },
  { x: 0, z: 7, dist: 32, yaw: -1.15, pitch: 0.29 },
  { x: 10, z: -13, dist: 44, yaw: -0.9, pitch: 0.28 },
  { x: -26, z: 33, dist: 58, yaw: -2.9, pitch: 0.28 },
  { x: -29, z: 53, dist: 36, yaw: -3.9, pitch: 0.2 },
  { x: -18, z: 34, dist: 78, yaw: -3.9, pitch: 0.225 },
];
const whole = { x: -4, z: 0, dist: 180, yaw: 0, pitch: 0.6 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, closest: 30, lowest: 0.17 });
window.battle = player;
// Out of the mist, in cut and frosted glass (mist.js, crystal.js). The picture opens from where the sun will come up.
mountMoment({ player, ...battle.MOMENT, art: drawn(crystal, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 120}% at 57% 46%)` : ''; } });
mountLessons({ player, battle, sides: ['napoleon', 'allies'], again: 0 });
