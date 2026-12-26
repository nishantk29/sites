// Austerlitz's page: hands the shared player this battle's history, its art and its camera shots, and shows the hour.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import { create } from './watercolour.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { crystal } from './crystal.js';
import { viewFor } from './mist.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt } from './views.js';

// The hour of the day, painted in the corner as the army's artists wrote it under their views.
const hour = document.getElementById('hour');
const clock = (h) => { const m = Math.round((h * 60) / 5) * 5, hh = Math.floor(m / 60); return `${((hh + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`; };
const art = {
  create(canvas, army) {
    scene = create(canvas, army);
    if (!scene) return null;
    const { draw } = scene;
    scene.draw = (frame) => { draw(frame); const now = clock(battle.hourAt(frame.t)); if (hour.textContent !== now) hour.textContent = now; };
    return scene;
  },
};

// The camera's path is in views.js: down among the men, gliding on while the reader reads. The ground comes with the picture.
const whole = { now: 0, x: -9, y: 0, z: 18, dist: 90, yaw: -1.4, pitch: 0.4 };
let player = null, scene = null;
const shot = pathShot({ eyeAt, heightAt: (x, z) => scene?.heightAt?.(x, z) ?? 0, whole, player: () => player, ahead: 6 }), shots = battle.CHAPTERS.map(() => shot);

quietNames();
player = mountPlayer({ battle, art, shots, whole, wide: whole, closest: 5, lowest: 0.06, keen: 60 });
window.battle = player;
// Out of the mist, in cut and frosted glass (mist.js, crystal.js). The picture opens from where the sun will come up.
mountMoment({ player, ...battle.MOMENT, art: drawn(crystal, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 120}% at 57% 46%)` : ''; } });
mountLessons({ player, battle, sides: ['napoleon', 'allies'], again: 0 });
