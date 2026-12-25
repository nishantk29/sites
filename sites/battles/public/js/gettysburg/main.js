// Gettysburg's page: the shared player with this battle's history, its lithograph, its camera shots and a caption for the hour.
import { mountPlayer } from '../engine/player.js';
import { mountLessons, quietNames } from '../engine/lessons.js';
import * as battle from './battle.js';
import * as art from './lithograph.js';
import { mountMoment, drawn } from '../engine/moment.js';
import { cloth } from './cloth.js';
import { viewFor } from './field.js';
import { heightAt } from './land.js';

// Where the camera stands. In every step it comes down to the ground where that step happens, and walks on while the reader reads.
// The player's camera turns about a point at height 0, so to look at men on a hill the same view is aimed past them (`on`).
// A step can have several standing places: [share of the step gone, view]. The player has no hook for that, so a shot reads the
// slider for the time, and the player's own easing carries the camera from one place to the next.
const on = ({ x, z, dist, yaw, pitch, up = 0 }) => { const y = heightAt(x, z) + up, back = y / Math.tan(pitch); return { x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, dist: dist + y / Math.sin(pitch), yaw, pitch }; };
const walk = (i, ...stops) => {
  const places = stops.map(([u, v]) => [u, on(v)]), a = battle.CHAPTERS[i].t, b = battle.CHAPTERS[i + 1]?.t ?? battle.DURATION, shot = {};
  const at = (key) => {
    const u = Math.min(1, Math.max(0, (Number(document.getElementById('scrub')?.value || 0) - a) / (b - a))); let k = 0;
    while (k < places.length - 2 && places[k + 1][0] <= u) k++;
    const [u0, p] = places[k], [u1, q] = places[k + 1] ?? places[k], e = Math.min(1, Math.max(0, (u - u0) / (u1 - u0 || 1)));
    return p[key] + (q[key] - p[key]) * e * e * (3 - 2 * e);
  };
  for (const key of ['x', 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, key, { get: () => at(key), enumerable: true });
  return shot;
};
const shots = [
  // Down from over the pike to Buford's troopers at their fence, the seminary cupola and the town behind them.
  walk(0, [0, { x: -22, z: -38, dist: 64, yaw: 4.3, pitch: 0.5 }], [0.75, { x: -25.5, z: -40, dist: 17, yaw: 3.95, pitch: 0.24 }], [1, { x: -26, z: -40.5, dist: 15, yaw: 3.6, pitch: 0.22 }]),
  // Round their flank and in behind them, looking west at Heth coming on; then with the First Corps as it takes over the ridge.
  walk(1, [0, { x: -26, z: -40.5, dist: 15, yaw: 3.6, pitch: 0.22 }], [0.3, { x: -27, z: -41, dist: 16, yaw: 1.5, pitch: 0.22 }], [1, { x: -23.5, z: -38.5, dist: 18, yaw: 1.2, pitch: 0.24 }]),
  // North of the town with the Eleventh Corps as Early and Rodes come down on it; then on Cemetery Hill as the beaten men come up.
  walk(2, [0, { x: 7, z: -46, dist: 20, yaw: 0.4, pitch: 0.24 }], [0.5, { x: 10, z: -42, dist: 22, yaw: 0.15, pitch: 0.26 }], [0.78, { x: 11, z: -16, dist: 24, yaw: 0.2, pitch: 0.3 }], [1, { x: 12.5, z: -8, dist: 20, yaw: 0.1, pitch: 0.28 }]),
  // The fishhook, from high enough to see its shape; then down onto Cemetery Ridge.
  walk(3, [0, { x: 10, z: 6, dist: 92, yaw: 0.45, pitch: 0.66 }], [0.62, { x: 9, z: 8, dist: 80, yaw: 0.2, pitch: 0.6 }], [1, { x: 3, z: 9, dist: 26, yaw: 1.25, pitch: 0.28 }]),
  // The Peach Orchard, then the Wheatfield.
  walk(4, [0, { x: -11, z: 40, dist: 30, yaw: 1.3, pitch: 0.3 }], [0.5, { x: -14.5, z: 41, dist: 18, yaw: 1.5, pitch: 0.23 }], [1, { x: -10.5, z: 44, dist: 16, yaw: 1.95, pitch: 0.24 }]),
  // Little Round Top from its north shoulder: Vincent's men among the boulders on the left, Hood's climbing out of the trees on the right.
  walk(5, [0, { x: -1, z: 52, dist: 17, yaw: 2.6, pitch: 0.3 }], [1, { x: -2.5, z: 52.6, dist: 15, yaw: 2.85, pitch: 0.3 }]),
  // Below Culp's Hill on its north side, looking up at Greene's log walls and Johnson's men coming at them; then with the guns on Cemetery Hill as Early's men reach them.
  walk(6, [0, { x: 28, z: -4.4, dist: 18, yaw: 2.95, pitch: 0.24 }], [0.55, { x: 29, z: -4, dist: 15, yaw: 2.75, pitch: 0.24 }], [0.75, { x: 15.2, z: -9.4, dist: 18, yaw: -0.6, pitch: 0.27 }], [1, { x: 15.2, z: -9.4, dist: 17, yaw: -0.45, pitch: 0.26 }]),
  // Culp's Hill again in the morning; then along the Confederate guns on Seminary Ridge as they open.
  walk(7, [0, { x: 27, z: 5, dist: 17, yaw: -1.25, pitch: 0.27 }], [0.5, { x: 27.6, z: 4.4, dist: 15, yaw: -1.05, pitch: 0.26 }], [0.7, { x: -16.6, z: 11, dist: 24, yaw: -0.4, pitch: 0.2 }], [1, { x: -16.2, z: 12, dist: 19, yaw: -0.62, pitch: 0.2 }]),
  // Behind the stone wall at the Angle, looking west, as the close-up does.
  walk(8, [0, { x: -1, z: 10.5, dist: 19, yaw: 1.5, pitch: 0.25 }], [1, { x: -2, z: 10.5, dist: 21, yaw: 1.5, pitch: 0.26 }]),
  walk(9, [0, { x: -3, z: 10.5, dist: 22, yaw: 1.5, pitch: 0.27 }], [0.5, { x: -5, z: 10, dist: 30, yaw: 1.42, pitch: 0.3 }], [1, { x: -6, z: 9, dist: 62, yaw: 1.2, pitch: 0.46 }]),
];
const whole = { x: 2, z: 4, dist: 150, yaw: 0.3, pitch: 0.7 };

quietNames();
const player = mountPlayer({ battle, art, shots, whole, closest: 12, lowest: 0.14 });
window.battle = player;
// Pickett's Charge on a pieced quilt that unfolds as they walk (field.js, cloth.js). It is let down from the top of the picture.
mountMoment({ player, ...battle.MOMENT, art: drawn(cloth, viewFor), reveal: (box, k) => { box.style.transform = k < 1 ? `translateY(${(k - 1) * 100}%)` : ''; } });
mountLessons({ player, battle, sides: ['union', 'confederacy'], again: 0 });

// The hour in the corner of the picture. The player has no hook for this, so follow its slider.
const caption = document.getElementById('hour'), scrub = document.getElementById('scrub');
let shown = '';
function tell() {
  const { day, hour } = battle.hourAt(Number(scrub.value));
  const h = Math.floor(hour), text = `${day} July, ${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
  if (text !== shown) caption.textContent = shown = text;
  requestAnimationFrame(tell);
}
tell();
