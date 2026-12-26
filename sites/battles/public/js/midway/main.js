// Midway's page: hands the shared player this battle's history, its pictures and its camera, and keeps the clock and the chart.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as print from './scene.js';
import { eyeAt, floorAt } from './stages.js';
import { camOf, pathShot } from '../engine/glide.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { mountChart } from './chart.js';
import { glass } from './glass.js';

// The day is told in sixteen places (stages.js): on the decks, in a gun pit, beside the planes. Each is a small world of its own,
// so the camera flies only within one of them, and Farther draws back above whichever one it is.
const AHEAD = 6, whole = camOf(eyeAt(0), {}, AHEAD), wide = { x: 0, y: 0, z: 0, dist: 560, yaw: whole.yaw, pitch: 0.8 };
let player = null, held = -1;
const shot = pathShot({ eyeAt, heightAt: floorAt, whole, player: () => player, ahead: AHEAD }), shots = battle.CHAPTERS.map(() => shot), follow = document.getElementById('follow');
// Both admirals left their burning flagships: Nagumo at 10:46 for Nagara, Fletcher at about 1:15 pm for Astoria.
const LEFT = { Akagi: 10.77, Yorktown: 13.25 }, art = {
  create(canvas, army) {
    const scene = print.create(canvas, army); if (!scene) return null; const { draw } = scene;
    return Object.assign(scene, { draw(frame) {
      // A reader who holds the camera is set down in the new place too, unless they are looking from far above.
      const { stage } = eyeAt(frame.t); if (stage !== held) { if (held >= 0 && player && follow.getAttribute('aria-pressed') !== 'true' && player.cam.dist < 200) Object.assign(player.cam, camOf(eyeAt(frame.t), {}, AHEAD)); held = stage; }
      const hour = battle.hourAt(frame.t); for (const tag of document.querySelectorAll('.tag')) { const left = LEFT[tag.firstChild.textContent.split(' ')[0]]; if (left) tag.lastChild.hidden = hour > left; }
      draw(frame);
    } });
  },
};

quietNames();
player = window.battle = mountPlayer({ battle, art, shots, whole, wide, closest: 4, lowest: 0.02, keen: 60 });
// The dive, on the plotters' chart, down to one flight deck, three times (dive.js, glass.js). The lamp under the chart comes up.
mountMoment({ player, ...battle.MOMENT, art: drawn(glass, () => null), reveal: (box, k) => { box.style.opacity = k < 0.3 ? String(k / 0.3) : ''; box.style.filter = k < 1 ? `brightness(${k * k})` : ''; } });
mountLessons({ player, battle, sides: ['america', 'japan'], again: 17 });
mountChart(player);
