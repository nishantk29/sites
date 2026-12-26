// Cannae's page: hands the shared player this battle's history, its pictures and its camera, and keeps the strategy lines and the
// small plan of the field in step with the clock.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, readAlong } from '../engine/lessons.js';
import { camOf, pathShot } from '../engine/glide.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { mountChart } from './chart.js';
import * as battle from './battle.js';
import * as mosaic from './scene.js';
import { floor } from './lay.js';
import { viewFor } from './pocket.js';
import { eyeAt, floorAt } from './stages.js';

// The day is told in several places (stages.js), each a small world of its own, so the camera flies only within one of them, and
// Farther draws back above whichever one it is.
const AHEAD = 6, whole = camOf(eyeAt(0), {}, AHEAD), wide = { x: 0, y: 0, z: 0, dist: 120, yaw: whole.yaw, pitch: 0.7 }, follow = document.getElementById('follow');
let player = null, held = -1;
const shot = pathShot({ eyeAt, heightAt: floorAt, whole, player: () => player, ahead: AHEAD }), shots = battle.CHAPTERS.map(() => shot);
const art = {
  create(canvas) {
    const scene = mosaic.create(canvas); if (!scene) return null; const { draw } = scene;
    return Object.assign(scene, { draw(frame) {
      // A reader who holds the camera is set down in the new place too, unless they are looking from far above.
      const { stage } = eyeAt(frame.t); if (stage !== held) { if (held >= 0 && player && follow.getAttribute('aria-pressed') !== 'true' && player.cam.dist < 60) Object.assign(player.cam, camOf(eyeAt(frame.t), {}, AHEAD)); held = stage; } draw(frame);
    } });
  },
};
if (innerWidth < 600) document.getElementById('names').checked = false;
player = window.battle = mountPlayer({ battle, art, shots, whole, wide, closest: 3, lowest: 0.02, keen: 60 });
readAlong({ player, chapters: battle.CHAPTERS });

// The floor lays itself round the legions, from the moment the Africans turn in until the ring is shut (pocket.js, lay.js).
mountMoment({ player, ...battle.MOMENT, art: drawn(floor, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 88}% at 50% 50%)` : ''; } });
mountLessons({ player, battle, sides: ['hannibal', 'rome'], again: 48 });
mountChart(player);
