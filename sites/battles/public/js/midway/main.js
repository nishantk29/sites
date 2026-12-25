// Midway's page: hands the shared player this battle's history, its art and its camera, and keeps the clock.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as print from './print.js';
import { levelAt } from './flight.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { glass } from './glass.js';

// The camera travels within a chapter, so each shot reads its place from a track at the current second.
// The player itself is asked for the second, since the camera moves before the picture is drawn.
let player;
const now = () => (player ? player.t : 0);
const track = (keys) => {
  const shot = {};
  ['x', 'z', 'dist', 'yaw', 'pitch'].forEach((name, i) => Object.defineProperty(shot, name, { enumerable: true, get: () => levelAt(keys.map((k) => [k[0], k[i + 1]]), now()) }));
  return shot;
};
// [second, x, z, distance, turn, tip]
const shots = [
  track([[0, -53, -29, 48, -1.0, 0.17], [9, -42, -20, 66, -0.75, 0.27], [17, -20, 6, 104, -0.6, 0.5]]),
  track([[17, 6, 30, 92, -0.5, 0.5], [22, 30, 52, 74, -0.35, 0.42], [32, 20, 40, 90, -0.2, 0.5]]),
  track([[32, -20, -3, 66, 0.5, 0.3], [40, -14, 0, 80, 0.3, 0.45], [49, -20, 2, 60, -0.1, 0.32]]),
  track([[50, -14, 4, 72, -0.3, 0.42], [58, 6, -16, 128, -0.1, 0.72], [64, -6, 2, 84, 0.15, 0.4]]),
  track([[64, -9, -2, 66, 0.4, 0.3], [72, -8, 4, 64, 0, 0.32], [81, -1, -5, 66, -0.4, 0.28]]),
  track([[81, -4, -1, 56, -0.7, 0.26], [85, -8, 0, 36, -0.5, 0.26], [88, -8, -6, 38, -0.3, 0.26], [91.5, -1, -2, 40, -0.05, 0.24], [97, -2, -5, 58, 0.2, 0.24]]),
  track([[98, 0, -16, 66, 0.3, 0.32], [106, 28, -44, 48, 0.8, 0.3], [114, 37, -48, 38, 1.4, 0.2]]),
  track([[114, 22, -45, 64, 1.5, 0.36], [122, 28, -47, 50, 1.9, 0.26], [130, 34, -47, 36, 2.35, 0.16]]),
  track([[130, 8, -48, 70, 2.5, 0.34], [138, -14, -55, 52, 2.8, 0.26], [149, -17, -57, 40, 3.15, 0.17]]),
  track([[149, -10, -30, 80, 2.6, 0.22], [156, -4, -13, 52, 1.35, 0.17], [164, -2, -10, 58, 1.0, 0.18], [172, -4, -14, 60, 0.85, 0.17]]),
];
const whole = { x: -52, z: -29, dist: 78, yaw: -1.0, pitch: 0.2 };

const clockEl = document.getElementById('hour');
const art = {
  create(canvas, army) {
    const scene = print.create(canvas, army);
    if (!scene) return null;
    const draw = scene.draw;
    return { ...scene, draw(frame) {
      const m = Math.round((battle.hourAt(frame.t) * 60) / 5) * 5, h = Math.floor(m / 60);
      const text = `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
      if (clockEl.textContent !== text) clockEl.textContent = text;
      // Both admirals left their burning flagships: Nagumo at 10:46 for Nagara, Fletcher at about 1:15 pm for Astoria.
      for (const [ship, left] of [['Akagi', 10.77], ['Yorktown', 13.25]]) {
        for (const tag of document.querySelectorAll('.tag')) if (tag.firstChild.textContent.split(' ')[0] === ship) tag.lastChild.hidden = battle.hourAt(frame.t) > left;
      }
      draw(frame);
    } };
  },
};

quietNames();
player = window.battle = mountPlayer({ battle, art, shots, whole, closest: 26, lowest: 0.14 });
// The dive, from the plotters' chart down to one flight deck, three times (dive.js, glass.js). The lamp under the chart comes up.
mountMoment({ player, ...battle.MOMENT, art: drawn(glass, () => null), reveal: (box, k) => { box.style.opacity = k < 0.3 ? String(k / 0.3) : ''; box.style.filter = k < 1 ? `brightness(${k * k})` : ''; } });
mountLessons({ player, battle, sides: ['america', 'japan'], again: 17 });
