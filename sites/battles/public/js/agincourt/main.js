// Agincourt's page: waits briefly for the lettering, hands the shared player this battle, and wires the choice of numbers.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './illumination.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { needle } from './thread.js';
import { viewFor } from './mud.js';
import { pathShot } from '../engine/glide.js';
import { eyeAt, floorAt } from './views.js';

// The camera's path is in views.js: down among the men, gliding on while the reader reads.
const whole = { now: 0, x: 0, y: 0, z: 2, dist: 150, yaw: 0, pitch: 0.62 };
let player = null;
const shot = pathShot({ eyeAt, heightAt: floorAt, whole, player: () => player, ahead: 14 }), shots = battle.CHAPTERS.map(() => shot);

// The villages' names are painted on the ground, so the typeface has to arrive first. Give up after a second.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
await Promise.race([document.fonts.load('700 40px "Grenze Gotisch"').catch(() => {}), wait(1000)]);

quietNames();
player = mountPlayer({ battle, art, shots, whole, wide: { ...whole, dist: 235, pitch: 0.85 }, seed: 1415, closest: 8, lowest: 0.02, keen: 60 });
window.battle = player;
// The walk through the mud and the crush, sewn in wool (mud.js, thread.js). The linen is drawn across, then the men are sewn on it.
mountMoment({ player, ...battle.MOMENT, fps: 24, art: drawn(needle, viewFor), reveal: (box, k) => { box.style.clipPath = k < 0.45 ? `inset(0 ${100 - k * 222}% 0 0)` : ''; } });
mountLessons({ player, battle, sides: ['henry', 'france'], again: 42 });

const readings = [...document.querySelectorAll('input[name="reading"]')];
const choose = () => {
  const i = readings.findIndex((r) => r.checked);
  if (i < 0) return;
  art.setReading(i);
  window.battle.seek(window.battle.t);
};
readings.forEach((r) => r.addEventListener('change', choose));
choose();
