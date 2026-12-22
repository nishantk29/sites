// Midway's page: hands the shared player this battle's history, its art and its camera, and keeps the clock.
import { mountPlayer } from '../engine/player.js';
import * as battle from './battle.js';
import * as print from './print.js';
import { levelAt } from './flight.js';

// The camera travels within a chapter, so each shot reads its place from a track at the current second.
let now = 0;
const track = (keys) => {
  const shot = {};
  ['x', 'z', 'dist', 'yaw', 'pitch'].forEach((name, i) => Object.defineProperty(shot, name, { enumerable: true, get: () => levelAt(keys.map((k) => [k[0], k[i + 1]]), now) }));
  return shot;
};
// [second, x, z, distance, turn, tip]
const shots = [
  track([[0, -52, -29, 62, -1.0, 0.2], [9, -42, -20, 74, -0.75, 0.3], [17, -20, 6, 104, -0.6, 0.5]]),
  track([[17, 6, 30, 92, -0.5, 0.5], [22, 30, 52, 74, -0.35, 0.42], [32, 20, 40, 90, -0.2, 0.5]]),
  track([[32, -20, -3, 66, 0.5, 0.3], [40, -14, 0, 80, 0.3, 0.45], [49, -20, 2, 60, -0.1, 0.32]]),
  track([[50, -14, 4, 72, -0.3, 0.42], [58, 6, -16, 128, -0.1, 0.72], [64, -6, 2, 84, 0.15, 0.4]]),
  track([[64, -9, -2, 66, 0.4, 0.3], [72, -8, 4, 64, 0, 0.32], [81, -1, -5, 66, -0.4, 0.28]]),
  track([[81, -4, -1, 66, -0.7, 0.3], [87, -4, -2, 54, -0.45, 0.3], [97, -1, -7, 66, 0.05, 0.26]]),
  track([[98, 0, -16, 76, -0.6, 0.36], [106, 26, -42, 66, -0.45, 0.34], [114, 36, -47, 50, 0.1, 0.24]]),
  track([[114, 20, -44, 90, -0.2, 0.44], [122, 28, -46, 62, -0.5, 0.3], [130, 35, -47, 46, -0.1, 0.22]]),
  track([[130, 14, -44, 104, 0.1, 0.5], [138, -16, -50, 72, 0.6, 0.32], [149, -20, -52, 52, 1.0, 0.2]]),
  track([[149, -10, -26, 104, 0.9, 0.26], [160, -3, -14, 66, 0.75, 0.2], [172, -8, -22, 92, 0.5, 0.22]]),
];
const whole = { x: -52, z: -29, dist: 78, yaw: -1.0, pitch: 0.2 };

const clockEl = document.getElementById('hour');
const art = {
  create(canvas, army) {
    const scene = print.create(canvas, army);
    if (!scene) return null;
    const draw = scene.draw;
    return { ...scene, draw(frame) {
      now = frame.t;
      const m = Math.round((battle.hourAt(now) * 60) / 5) * 5, h = Math.floor(m / 60);
      const text = `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
      if (clockEl.textContent !== text) clockEl.textContent = text;
      draw(frame);
    } };
  },
};

window.battle = mountPlayer({ battle, art, shots, whole });
