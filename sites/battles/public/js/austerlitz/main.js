// Austerlitz's page: hands the shared player this battle's history, its art and its camera shots, and shows the hour.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import { create } from './watercolour.js';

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

// Where the camera stands in each chapter, one shot per chapter.
const shots = [
  { x: -12, z: 8, dist: 128, yaw: -0.12, pitch: 0.52 },
  { x: -38, z: 33, dist: 74, yaw: 0.5, pitch: 0.5 },
  { x: -10, z: -2, dist: 84, yaw: -0.55, pitch: 0.46 },
  { x: -3, z: 4, dist: 76, yaw: 0.25, pitch: 0.5 },
  { x: 13, z: -24, dist: 112, yaw: -0.2, pitch: 0.54 },
  { x: -22, z: 22, dist: 100, yaw: 0.15, pitch: 0.52 },
  { x: -32, z: 48, dist: 76, yaw: 0.35, pitch: 0.5 },
  { x: -14, z: 22, dist: 142, yaw: 0.1, pitch: 0.52 },
];
const whole = { x: -4, z: 0, dist: 215, yaw: 0, pitch: 0.72 };

window.battle = mountPlayer({ battle, art, shots, whole });
