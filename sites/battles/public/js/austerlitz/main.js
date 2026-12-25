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

// Where the camera stands in each chapter. It comes down among the men and glides on while the reader reads. It always looks
// into the low sun when the ground allows: over the mist to the heights at dawn, and south over the ice at dusk.
// The player's camera turns about a point at height 0, so to look at men on a hill `y` high the same view is aimed past them.
const on = ({ x, z, y = 0, dist, yaw, pitch }) => { const back = y / Math.tan(pitch); return { x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, dist: dist + y / Math.sin(pitch), yaw, pitch }; };
const glide = (from, to) => ({ ...on(from), to: on(to) });
const shots = [
  glide({ x: -9.5, z: 25, y: 4.9, dist: 13, yaw: -1.05, pitch: 0.27 }, { x: -16, z: 10, y: 2.4, dist: 39, yaw: -1.95, pitch: 0.34 }),
  glide({ x: -42, z: 41, y: -1, dist: 21, yaw: 0.8, pitch: 0.28 }, { x: -41, z: 36.5, y: -1, dist: 30, yaw: 0.35, pitch: 0.34 }),
  on({ x: -7, z: 6, y: 3, dist: 27, yaw: -1.7, pitch: 0.27 }),
  glide({ x: -7, z: 10, y: 3.6, dist: 20, yaw: -1.4, pitch: 0.28 }, { x: -3, z: 9, y: 3, dist: 24, yaw: -0.35, pitch: 0.32 }),
  glide({ x: 11, z: -15, y: 2.4, dist: 36, yaw: 0.1, pitch: 0.34 }, { x: 9, z: -8.6, y: 2.6, dist: 17, yaw: -0.12, pitch: 0.3 }),
  glide({ x: -14, z: 24, y: 2, dist: 27, yaw: -3.6, pitch: 0.32 }, { x: -27, z: 27, y: -0.5, dist: 36, yaw: -3.35, pitch: 0.34 }),
  glide({ x: -25, z: 44.5, y: -1.4, dist: 27, yaw: -3.95, pitch: 0.31 }, { x: -32, z: 52, y: -1.6, dist: 26, yaw: -3.78, pitch: 0.28 }),
  glide({ x: -10, z: 28.5, y: 4, dist: 15, yaw: -4.05, pitch: 0.24 }, { x: -20, z: 29, y: 1, dist: 32, yaw: -3.9, pitch: 0.34 }),
];
const whole = { x: -9, z: 18, dist: 90, yaw: -1.4, pitch: 0.4 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, closest: 18, lowest: 0.17 });
window.battle = player;
// Out of the mist, in cut and frosted glass (mist.js, crystal.js). The picture opens from where the sun will come up.
mountMoment({ player, ...battle.MOMENT, art: drawn(crystal, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 120}% at 57% 46%)` : ''; } });
mountLessons({ player, battle, sides: ['napoleon', 'allies'], again: 0 });
