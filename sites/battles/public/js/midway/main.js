// Midway's page: hands the shared player this battle's history, its art and its camera, and keeps the clock.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as print from './print.js';
import { cutBetween, viewAt } from './views.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { glass } from './glass.js';

// One camera runs through the whole battle (views.js). The player asks for its numbers one by one, once a frame,
// and follows them a little late; so the camera is told where to be that much ahead, and is set down at once after a cut.
let player, scene = null, at = null, was = NaN, asked = 0, pace = 0, clock = 0;
const LATE = 1 / 1.2;
const find = (id, t) => { const u = scene.air.byId.get(id); if (u.kind === 'air') return scene.air.middle(u, t); const p = scene.sea.shipPose(u, t); return [p.x, 0, p.z, p.yaw]; };
function aim() {
  const t = player ? player.t : 0, now = performance.now(), gap = (now - asked) / 1000, cut = Number.isNaN(was) || cutBetween(was, t);
  if (!scene) return { x: 0, z: 0, dist: 60, yaw: 0, pitch: 0.2 };
  // How fast battle time is passing: the speed the reader chose, the slow moments, or nothing while it is paused.
  pace = cut || gap <= 0 || gap > 0.5 ? 0 : pace + (Math.min(4, Math.max(0, (t - was) / gap)) - pace) * Math.min(1, gap * 5);
  // The player's own slow drift turns about a point far out on the water, which would carry a low eye off its subject: it is
  // taken back out here, and the eye sways a little where it stands instead.
  const sway = Math.sin(clock * 0.31), drift = Math.sin((clock + (clock ? LATE : 0)) * 0.17) * 0.035;
  const here = viewAt(t, find, sway), next = viewAt(t + 0.1, find, sway), cam = player && player.cam;
  if (pace > 0.01 && !cutBetween(t, t + 0.1)) for (const k in here) here[k] += (k === 'yaw' ? Math.atan2(Math.sin(next.yaw - here.yaw), Math.cos(next.yaw - here.yaw)) : next[k] - here[k]) * 10 * pace * LATE;
  here.yaw -= drift;
  // The nearest way round, so that the camera never spins.
  if (cam) { here.yaw = cam.yaw + Math.atan2(Math.sin(here.yaw - cam.yaw), Math.cos(here.yaw - cam.yaw)); if (cut) Object.assign(cam, here); }
  was = t; asked = now; return here;
}
// `now` comes first and only marks the start of a frame: the player reads its old x before it asks for the new one.
const shot = {};
for (const name of ['now', 'x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => { if (name === 'now') { at = aim(); return 0; } return at[name]; } });
const shots = battle.CHAPTERS.map(() => shot);

const clockEl = document.getElementById('hour');
const art = {
  create(canvas, army) {
    scene = print.create(canvas, army);
    if (!scene) return null;
    const draw = scene.draw;
    return { ...scene, draw(frame) {
      clock = frame.clock;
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
player = window.battle = mountPlayer({ battle, art, shots, closest: 26, lowest: 0.14 });
// The dive, from the plotters' chart down to one flight deck, three times (dive.js, glass.js). The lamp under the chart comes up.
mountMoment({ player, ...battle.MOMENT, art: drawn(glass, () => null), reveal: (box, k) => { box.style.opacity = k < 0.3 ? String(k / 0.3) : ''; box.style.filter = k < 1 ? `brightness(${k * k})` : ''; } });
mountLessons({ player, battle, sides: ['america', 'japan'], again: 17 });
