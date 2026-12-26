// The day in sixteen pictures. Each is a small world of its own, in metres: a ship's own frame with her bow towards -z, the air
// beside a squadron, or the sand of Midway. `turn` is the way that -z really points, so the sun comes from where it stood.
// `eye` is the reader's path through it: [second, eye x, y, z, the point looked at x, y, z]. Next lands one second before each
// step of the battle, so those frames were arranged first. `where` says in words where the reader stands, and `by` who is near. Numbers of aircraft never go above what battle.js says were there.
import { DECKS, halfDeck } from './ships.js';

const { sin, cos, floor, PI, min, max, hypot, atan2 } = Math, clamp = (v) => min(1, max(0, v)), ease = (u) => u * u * (3 - 2 * u), ramp = (t, a, b) => ease(clamp((t - a) / (b - a))), DEG = PI / 180;
const mix = (a, b, u) => a + (b - a) * u, facing = (dx, dz) => atan2(dx, -dz), noise = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };
const DARK = [0.17, 0.15, 0.19], GREY = [0.52, 0.50, 0.54], BROWN = [0.36, 0.28, 0.26], SANDY = [0.72, 0.60, 0.44], PALE = [0.80, 0.78, 0.76], FLAME = [0.96, 0.46, 0.12], GLOW = [1.0, 0.80, 0.36];
const RED = [0.78, 0.14, 0.12], BLUE = [0.18, 0.36, 0.66];
const deckOf = (id) => { const [y, a, b, w] = DECKS[id].deck; return { on: id, floor: y, deck: [-w, w, a, b] }; };

/** A launch: the aircraft waits, runs, leaves the deck and climbs. Seconds since its run began; gives [z, height, nose up]. */
export function takeOff(s, z0, off = -72, up = 6.4) { if (s <= 0) return [z0, 0, 0]; const reach = z0 - off, a = (2 * reach) / 30, T = 2 * reach / a * 1; if (s < T) return [z0 - 0.5 * a * s * s, 0, ramp(s, T * 0.55, T * 0.95)]; const e = s - T; return [off - a * T * e, 0.25 * up * e * e / (1 + e * 0.12), 1]; }
/** Aircraft that take off one after another from `from`, every `gap` seconds; the rest wait their turn aft. */
function launch(k, type, list, { y, from, gap, z0, tint, off, x = () => 0 }) {
  list.forEach((spot, i) => { const s = k.t - from - i * gap, wait = clamp((k.t - from - (i - 1) * gap) / gap); if (s > 14) return; const [z, h, nose] = takeOff(s, z0, off), rolling = s > 0, X = rolling ? x(i) : mix(spot[0], x(i), ease(wait)), Z = rolling ? z : mix(spot[1], z0, i === 0 || wait <= 0 ? (i === 0 ? 1 : 0) : ease(wait)); k.plane(type, X, y + h, Z, 0, { down: h < 0.02, up: h > 0 ? 0.16 : nose, spin: rolling || s > -gap * 3 ? 1 : 0.35, tint }); });
}
/** A flight in step: n aircraft in vees of three behind a leader. */
const vees = (n, gap = 13, row = 17) => Array.from({ length: n }, (_, i) => { const v = floor(i / 3), p = i % 3, big = v % 3, line = floor(v / 3), X = (big === 0 ? 0 : big === 1 ? -1 : 1) * gap * 2.6, Z = (big ? row * 1.5 : 0) + line * row * 3.2; return [X + (p === 0 ? 0 : p === 1 ? -gap : gap), -(p ? 1.2 : 0) - (big ? 2.4 : 0), Z + (p ? row * 0.62 : 0)]; });
const bob = (k, i, a = 0.5) => a * sin(k.clock * 0.7 + i * 2.1) + a * 0.5 * sin(k.clock * 1.27 + i * 4.7);
const sway = (k, i, a = 0.035) => a * sin(k.clock * 0.6 + i * 1.7);

export const STAGES = [
  { id: 'dawn', where: () => 'On Akagi’s flight deck', by: () => 'akagi', from: 0, turn: 135 * DEG, way: [0, -13], ...deckOf('akagi'), clear: 500,
    eye: [[0, 14.0, 21.0, 9, -14, 22.8, -7], [5, 13.8, 21.0, 6, -13, 23.0, -13], [11, 13.6, 21.2, -4, -9, 24.5, -60]],
    names: (t) => ({ ...(t < 6 ? { akagi: [-15.0, 30.2, -4] } : {}), hiryu: [-640, 62, -160] }),
    draw(k) {
      const Y = 19.4; k.ship('akagi', 0, 0, 0, { own: true, speed: 0.9 }); k.ship('hiryu', -640, -150, 0, { speed: 0.9 }); k.ship('cruiserJ', -760, -560, 0, { speed: 0.9 }); k.ship('destroyerJ', -330, -560, 0, { speed: 0.9 }); k.ship('battleship', 700, 420, 0); k.ship('kaga', 640, 640, 0);
      const spots = Array.from({ length: 26 }, (_, i) => [i < 8 ? [-6.6, 6.6][i % 2] : [-7.6, 7.6][i % 2], i < 8 ? 40 + floor(i / 2) * 8 : 74 + floor((i - 8) / 2) * 5.4]);
      launch(k, 'zero', [[0, 24], ...spots.slice(0, 8)], { y: Y, from: -3.15, gap: 1.75, z0: 27, tint: RED, x: (i) => -1.2 + 0.5 * sin(i * 2) });
      spots.slice(8).forEach(([x, z], i) => k.plane('val', x, Y, z, 0, { down: true, spin: i < 6 ? 0.9 : 0, tint: RED }));
      k.line('mechanic', 9, [-12.2, 25], [-12.8, -30], PI / 2, 'wave', Y, 1); k.line('mechanic', 5, [-13.6, -14], [-13.8, -42], 1.2, 'wave', Y, 4);
      k.man('mechanic', 0, { x: 9.6, z: 1.6, yaw: -PI / 2 - 0.2, job: 'wave', seed: 0.31 }, Y); k.man('mechanic', 3, { x: 11.4, z: -4.6, yaw: -PI / 2 + 0.25, job: 'wave', seed: 0.72 }, Y); k.man('mechanic', 1, { x: 9.0, z: -9.4, yaw: -PI / 2, job: 'crouch', seed: 0.55 }, Y); k.man('officerJ', 0, { x: 10.6, z: -15, yaw: -PI / 2 + 0.5, job: 'orders', seed: 0.42 }, Y);
      k.line('mechanic', 7, [12.2, -22], [12.4, -66], -PI / 2, 'wave', Y, 7); k.line('officerJ', 3, [-15.0, -8], [-15.4, -3], PI / 2, 'glass', Y + 8.3, 3); k.line('gunnerJ', 3, [-17.4, -41], [-17.4, -38.6], -1.2, 'watch', Y - 1.5, 2);
      k.lamp(-13.4, Y + 4.8, -5, 1.0); k.lamp(-14, Y + 1, 20, 0.6);
    } },
  { id: 'outbound', where: () => 'Beside the planes bound for Midway', by: () => 'kateSoryu', from: 11, turn: 140 * DEG, way: [0, -66], clear: 900,
    eye: [[11, 17, 403.4, 15, -8, 400.6, -9], [17, 13, 402.0, 20, -9, 401, -12]],
    names: () => ({ kateSoryu: [0, 403.4, 0] }),
    draw(k) {
      vees(18).forEach(([x, y, z], i) => k.plane('kate', x, 400 + y + bob(k, i), z + bob(k, i + 9, 0.8), 0, { roll: sway(k, i), tint: BLUE }));
      vees(18).forEach(([x, y, z], i) => k.plane('kate', x - 150, 396 + y + bob(k, i + 40), z - 66, 0, { roll: sway(k, i), tint: BLUE })); vees(18).forEach(([x, y, z], i) => k.plane('val', x - 250, 412 + y + bob(k, i + 70), z - 210, 0, { roll: sway(k, i), tint: RED }));
      vees(9, 15, 15).forEach(([x, y, z], i) => k.plane('zero', x - 52, 420 + y + bob(k, i + 20), z - 62, 0, { roll: sway(k, i + 5, 0.06), tint: BLUE }));
      [[-60, 372, -150, 44], [40, 366, -260, 52], [-230, 360, -330, 80], [-150, 350, -90, 46], [150, 356, -420, 90], [-420, 352, -300, 100], [-20, 340, -560, 110]].forEach(([x, y, z, s], i) => k.put('cloud', x, y - 40, ((z + k.clock * 9 + 620) % 760) - 620, { size: s, turn: i, tall: 0.7, room: 2, fine: 14 }));
    } },
  { id: 'gunpit', where: (t) => (t < 23.4 ? 'In a gun pit on Midway' : t < 27.4 ? 'By the seaplane hangar on Midway' : 'On Midway’s airfield, after the raid'), by: () => 'midway', from: 17, turn: 0, way: [0, 0], floor: 2.1, deck: [-520, 520, -360, 360], shoal: 1, clear: 420, cloud: 1,
    eye: [[17, 4.7, 3.9, 8.4, -3.4, 6.6, -14], [23.4, 3.6, 3.85, 8.8, -5.5, 6.2, -14], [23.4, 21, 3.8, -34, -34, 8, -104], [27.4, 15, 3.8, -40, -36, 8, -110], [27.4, -9.5, 3.9, 74, 4, 6.4, 34], [32, -8.4, 3.9, 71.6, 4.4, 6.6, 34]],
    names: (t) => (t < 23 ? { marines: [-34, 30, -110], kateSoryu: [-60, 116, -290] } : t > 27.4 ? { marines: [17, 6.6, 34] } : {}),
    draw(k) { island(k); } },
  { id: 'lowpass', where: () => 'On Akagi’s flight deck', by: () => 'akagi', from: 32, turn: 138 * DEG, way: [0, -13], ...deckOf('akagi'), clear: 420,
    eye: [[32, -3.0, 21.0, 47, -17, 23, 21], [34.6, -2.6, 21.0, 46.4, -15, 23.4, 14], [36.2, -2.4, 20.9, 46, -6, 28.5, 6], [37.6, -2.2, 20.9, 45.6, -5, 31, 14], [40, -2.0, 21.0, 45, -14, 25.4, 12]],
    names: (t) => ({ akagi: [-15.6, 33, -4], ...(t < 38 ? { avengers: [-150, 48, -170] } : {}) }),
    draw(k) {
      const Y = 19.4, { t } = k; k.ship('akagi', 0, 0, 0, { own: true, speed: 1 }); k.ship('soryu', -640, -420, 0.5); k.ship('destroyerJ', -420, -150, 0.2); k.ship('cruiserJ', -300, -880, 0);
      // Lieutenant Muri's Marauder comes down the length of the deck, from the bow to the stern, lower than the mast.
      const s = t - 37.0, z = s * 74 + 2; k.plane('marauder', 1.2 - s * 1.6, Y + 12 + 5 * s * s, z, PI, { roll: -0.10 + 0.05 * sin(k.clock * 2), up: 0.02 }); if (t < 36) k.plane('marauder', -120 - (36 - t) * 60, 36, -260 - (36 - t) * 74, 2.4, {});
      [0, 1, 2, 3, 4, 5].forEach((i) => { const a = t - 34.2 - i * 0.5, x = mix(-420, -96, clamp(a / 4.6 + 0.35)) - i * 26, q = mix(-330, -120, clamp(a / 4.6 + 0.35)) - i * 22, gone = [Infinity, 35.6, 36.8, 37.6, 38.4, 36.2][i], h = t > gone ? max(-6, 26 - (t - gone) ** 2 * 26) : 26 + bob(k, i); if (h > -5) k.plane('avenger', x, h, q, 2.1, { roll: t > gone ? 0.7 : sway(k, i) }); if (t > gone) { k.splash(x + 6, q + 4, (t - gone - 0.9) / 3.4, 24); for (let j = 0; j < 5; j++) k.puff(x - j * 7, max(2, h + j * 5), q - j * 6, t - gone - 0.1 * j, 4, 4 + j, DARK, i + j); } });
      for (const [i, q] of [[0, [-150, 60, -240]], [1, [-96, 52, -190]], [2, [-230, 74, -300]]]) { const w = k.clock * 0.7 + i * 2; k.plane('zero', q[0] + 34 * sin(w), q[1] + 5 * sin(w * 1.3), q[2] + 22 * cos(w), w + PI / 2 + 0.6, { roll: 0.8, tint: i ? RED : BLUE }); }
      k.flak(33, 39.4, 5, [-240, -70, 28, 74, -260, -80], 4);
      crewJ(k, -1, 34, [33, 39.6], 5); crewJ(k, -1, -40, [33, 39.6], 9); crewJ(k, -1, 56, [33, 39.6], 12);
      const low = (i, own) => ({ next: [[35.3 + 0.13 * i, 'crouch'], [38.3 + 0.2 * i, own]] }); k.man('mechanic', 2, { x: -8.4, z: 37.4, yaw: facing(-1, -0.6), job: 'watch', ...low(1, 'watch'), seed: 0.2 }, Y); k.man('officerJ', 1, { x: -10.8, z: 33.0, yaw: facing(-1, -1), job: 'point', ...low(0, 'point'), seed: 0.52 }, Y); k.man('mechanic', 1, { x: -7.2, z: 30.6, yaw: facing(-0.4, -1), job: 'watch', ...low(2, 'watch'), seed: 0.77 }, Y); k.man('flyerJ', 0, { path: [[33, -6, 4], [38, -4.6, 26], [60, -4.6, 26.2]], x: 0, z: 0, yaw: -1, job: 'watch', seed: 0.61 }, Y);
      k.line('mechanic', 5, [-12, 12], [-13, -26], -PI / 2, 'watch', Y, 6, low(1.5, 'watch')); k.line('officerJ', 4, [-14.6, -8.6], [-16.4, -8.6], -0.3, 'glass', Y + 8.3, 5);
      for (const [x, q, i] of [[-6.4, -44, 0], [6.4, -52, 1], [-4, 92, 2], [5.6, 84, 3]]) k.plane('zero', x, Y, q, 0, { down: true, spin: i < 2 ? 0.9 : 0, tint: RED });
    } },
  { id: 'nearmiss', where: () => 'On Hiryū’s flight deck', by: () => 'hiryu', from: 40, turn: 60 * DEG, way: [0, -14], ...deckOf('hiryu'), clear: 420,
    eye: [[40, 7.4, 20.2, -47, -14, 24, -12], [44.4, 6.2, 20.2, -45, -13, 25, -10]],
    names: () => ({ hiryu: [-13.8, 33, 2] }),
    draw(k) {
      const Y = 18.4, { t } = k; k.ship('hiryu', 0, 0, 0, { own: true, speed: 1 }); k.ship('destroyerJ', -520, 60, 0.6);
      [[40.2, -44, 26], [41.3, -32, -20], [42.2, -56, 64], [42.8, -30, 40], [43.6, -46, -2], [39.4, -70, 10]].forEach(([at, x, z]) => k.splash(x, z, (t - at) / 4.6, 52));
      [0, 1, 2].forEach((i) => { const s = t - 41 - i * 1.3; k.plane('dauntless', mix(70, -150, (s + 3) / 9), 62 - 20 * sin(clamp((s + 2) / 6) * PI) + i * 6, mix(34, -30, (s + 3) / 9) + i * 9, -1.9, { roll: -0.35, up: s > 0 ? 0.12 : -0.35 }); });
      k.flak(39, 45, 5, [-190, 40, 54, 110, -60, 170], 5); crewJ(k, -1, -34, ALWAYS, 3); crewJ(k, -1, 30, ALWAYS, 8); crewJ(k, -1, 48, ALWAYS, 15);
      k.man('gunnerJ', 1, { x: -10.4, z: -35, yaw: facing(-1, 0.4), job: 'point', seed: 0.34 }, Y); k.man('mechanic', 0, { x: -7.6, z: -30.4, yaw: facing(-1, 0.6), job: 'crouch', seed: 0.8 }, Y); k.man('gunnerJ', 0, { path: [[39, 4, -14], [43, -10.6, -30], [60, -11, -30.4]], x: 0, z: 0, yaw: -1.4, job: 'carry', seed: 0.5 }, Y); k.line('mechanic', 4, [-10.6, -20], [-11.4, -6], -1.8, 'crouch', Y, 11);
      k.man('flyerJ', 0, { x: 5.4, z: -40.6, yaw: facing(-1, 0.9), job: 'crouch', seed: 0.27 }, Y); k.man('mechanic', 2, { x: 3.4, z: -39.4, yaw: facing(-1, 0.5), job: 'crouch', seed: 0.63 }, Y);
      k.line('officerJ', 4, [-12.6, -1], [-15, -1], -0.5, 'glass', Y + 8.3, 5);
    } },
  { id: 'columns', where: () => 'On a Japanese destroyer, near Hiryū', by: () => 'hiryu', from: 44.4, turn: 20 * DEG, way: [0, -15], floor: 4.6, deck: [-5.4, 5.4, -59, 59], clear: 420,
    eye: [[44.4, -2.4, 6.75, 33, -31, 13, -48], [50, -2.6, 6.75, 31, -34, 13.5, -48]],
    names: () => ({ hiryu: [-150, 50, -300] }),
    draw(k) {
      const { t } = k, roll = 0.03 * sin(k.clock * 0.6), X = mix(-168, -146, (t - 44) / 6), Z = -316; k.ship('destroyerJ', 0, 0, 0, { speed: 1.1 }); k.ship('hiryu', X, Z, 1.95, { roll: 0.09 + roll, speed: 1.3 }); k.ship('akagi', -760, -560, 1.2); k.ship('destroyerJ', 330, -900, 1.2);
      // Bombs all round her, and none on her.
      [[43.6, -58, -52], [44.6, 62, -34], [45.3, -22, 46], [46.1, 96, 26], [46.9, -96, 30], [47.3, 34, -58], [47.9, -44, 52], [48.4, 128, -28], [48.5, -128, -24], [48.9, 76, 50]].forEach(([at, x, z]) => k.splash(X + x, Z + z, (t - at) / 4.4, 66));
      [0, 1, 2, 3, 4].forEach((i) => { const s = t - 44.6 - i * 1.15; if (s < -1.6 || s > 7) return; const u = (s + 1.6) / 8.6, Q = 210 - 172 * sin(clamp(u * 1.5) * PI / 2) + max(0, u - 0.66) * 120; k.plane('dauntless', X + mix(190, -240, u) + i * 8, Q, Z + mix(70, 10, u) + i * 22, -1.5, { up: u < 0.62 ? -0.62 : 0.15, roll: 0.1 * sin(i) }); });
      k.flak(40, 50, 7, [X - 130, X + 150, 90, 190, Z - 60, Z + 60], 7); [0, 1].forEach((i) => { const w = k.clock * 0.6 + i * 3; k.plane('zero', X + 60 + 80 * cos(w), 120 + i * 20, Z + 60 * sin(w), -w, { roll: 0.9, tint: BLUE }); });
      sailorsAtRail(k, 'gunnerJ', 4.6, 3);
    } },
  { id: 'scout', where: () => 'Beside a Japanese search plane', by: () => 'toneScout', from: 50, turn: 70 * DEG, way: [0, -56], clear: 1100,
    eye: [[50, 12, 336.5, 13, -5, 326, -22], [54, 9.6, 335, 15, -7, 325, -24]],
    names: () => ({ toneScout: [0, 334, 0], enterprise: [-210, 60, -760] }),
    draw(k) {
      k.plane('jake', bob(k, 1, 0.3), 331 + bob(k, 2, 0.4), 0, 0, { roll: 0.10 + sway(k, 3) }); k.ship('yorktown', -210, -770, 0.9, { speed: 1.2 }); k.ship('cruiserU', -330, -640, 0.9, { speed: 1.2 }); k.ship('cruiserU', -60, -860, 0.9, { speed: 1.2 }); k.ship('destroyerU', -170, -560, 0.9, { speed: 1.2 }); k.ship('destroyerU', -400, -860, 0.9, { speed: 1.2 }); k.ship('destroyerU', 40, -690, 0.9, { speed: 1.2 });
      [[-90, 236, -330, 34], [90, 224, -420, 46], [-330, 210, -470, 60], [180, 230, -240, 40], [-30, 190, -900, 90], [300, 200, -820, 100]].forEach(([x, y, z, s], i) => k.put('cloud', x, y, z, { size: s, turn: i * 1.3, tall: 0.55, room: 2, fine: 14 }));
    } },
  { id: 'hangar', where: () => 'In the hangar under Akagi’s deck', by: () => 'akagi', from: 54, turn: 45 * DEG, way: [0, -13], ...deckOf('akagi'), clear: 420, indoors: ([x, y, z]) => y > 11.8 && y < 17.6 && Math.abs(x) < 10.6 && Math.abs(z) < 53,
    eye: [[54, -8.0, 13.9, 28, 3.0, 13.3, 4], [64, -7.6, 13.8, 24, 2.6, 13.3, 2]],
    names: () => ({ akagi: [-3, 16.5, -14] }),
    draw(k) { if (!k.inside) { k.ship('akagi', 0, 0, 0, { own: true }); return; } hangar(k); } },
  { id: 'torpedoes', where: (t) => (t < 72 ? 'Beside Torpedo Squadron 8' : 'Beside Torpedo Squadron 6'), by: (t) => (t < 72 ? 'vt8' : 'vt6'), from: 64, turn: 235 * DEG, way: [0, -52], clear: 420,
    eye: [[64, -11, 25.6, -21, 5, 21.6, 3], [72, -9, 25.0, -24, 6, 21.4, 3], [72, 14, 18.4, 30, -8, 21.4, -30], [80.4, 12, 17.6, 31, -9, 22.6, -30]],
    names: (t) => (t < 70 ? { vt8: [0, 27, 0] } : t >= 72 ? { vt6: [0, 25.4, 2], kaga: [-176, 52, -470] } : {}),
    draw(k) { torpedoPlanes(k); } },
  { id: 'overhead', where: () => 'High above the Japanese carriers', by: (t) => (t < 85 ? 'mcclusky' : 'kaga'), from: 80.4, turn: 45 * DEG, way: [0, -50], clear: 1500,
    eye: [[80.4, 11, 570.5, 27, -5, 541, -16], [83.4, 9, 570, 25, -6, 540, -16], [98, 9, 570, 25, -6, 540, -16]],
    names: (t) => ({ ...(t < 82 ? { mcclusky: [-34, 562, -58] } : {}), kaga: [-170, 40, -700] }),
    draw(k) {
      const { t } = k; [[-170, -700, 'kaga', 2.2], [190, -800, 'akagi', 2.6], [-20, -500, 'destroyerJ', 2], [-330, -520, 'destroyerJ', 2.4], [250, -560, 'cruiserJ', 2], [-430, -860, 'cruiserJ', 2.2], [40, -960, 'destroyerJ', 2.4]].forEach(([x, z, n, a]) => k.ship(n, x, z, a, { speed: 1.6 }));
      // They stand in a long slant, and the one farthest ahead goes over first.
      for (let i = 0; i < 12; i++) { const v = floor(i / 3), p = i % 3, at = 80.9 + (11 - i) * 0.42, s = max(0, t - at), x = -v * 12 + (p === 1 ? -9 : p === 2 ? 9 : 0), z = -v * 21 + (p ? 9 : 0) + 2; if (s > 5) continue; k.plane('dauntless', x - s * 2, 556 + v * 1.5 - s * s * 11 + bob(k, i, 0.4), z - s * 10 - s * s * 3, -0.10 * min(1, s), { roll: -0.7 * sin(min(PI, s * 1.6)) + sway(k, i), up: -min(1.2, s * 0.75) }); }
      [[-150, 470, -330, 40], [150, 460, -360, 46], [230, 450, -150, 34]].forEach(([x, y, z, s], i) => k.put('cloud', x, y - 60, z, { size: s, turn: i * 1.3, tall: 0.5, room: 2, fine: 14 }));
    } },
  { id: 'answer', where: () => 'On Hiryū’s flight deck', by: () => 'hiryu', from: 98, turn: 60 * DEG, way: [0, -13], ...deckOf('hiryu'), clear: 700,
    eye: [[98, 12.2, 20.1, 24, -12, 22.6, -2], [103, 11.8, 20.1, 18, -11, 23.4, -14]],
    names: () => ({ hiryu: [-13.0, 29.6, 2], hiryuVals: [-0.6, 25, 9] }),
    draw(k) {
      const Y = 18.4; k.ship('hiryu', 0, 0, 0, { own: true, speed: 1.1 }); k.ship('destroyerJ', -480, -330, 0);
      [[-860, 40], [-790, -260], [-960, -420]].forEach(([x, z], i) => { k.ship(['akagi', 'kaga', 'soryu'][i], x, z, 1 + i, { speed: 0.1, glare: 0.6 }); k.smoke(x, 24, z, { from: 9, to: 46, rise: 320, drift: [130, 30], n: 26, rate: 0.022, colour: DARK, seed: i + 2 }); k.fire(x, 18, z, 13, 5, 34); });
      const spots = Array.from({ length: 23 }, (_, i) => [[-6.4, 6.4][i % 2], 44 + floor(i / 2) * 6.4]); launch(k, 'val', [[0, 26], ...spots.slice(0, 11)], { y: Y, from: 95.2, gap: 1.9, z0: 30, tint: BLUE, x: () => -0.6 }); spots.slice(11).forEach(([x, z], i) => k.plane(i > 5 ? 'zero' : 'val', x, Y, z, 0, { down: true, spin: 0.8, tint: BLUE }));
      k.line('mechanic', 8, [-10.8, 20], [-11.2, -36], PI / 2, 'wave', Y, 3); k.man('officerJ', 0, { x: 8.0, z: 13.6, yaw: facing(-1, 0.1), job: 'salute', seed: 0.4 }, Y); k.man('mechanic', 3, { x: 9.8, z: 9.0, yaw: facing(-1, -0.2), job: 'wave', seed: 0.7 }, Y); k.man('flyerJ', 0, { x: 7.6, z: 6.2, yaw: facing(-1, -0.3), job: 'salute', seed: 0.22 }, Y); k.line('mechanic', 5, [10.6, -4], [10.8, -34], -PI / 2, 'wave', Y, 8); k.line('officerJ', 3, [-13, -2], [-13.4, 4], PI / 2, 'glass', Y + 8.3, 3);
    } },
  { id: 'yorktown', where: () => 'On Yorktown’s flight deck', by: () => 'yorktown', from: 103, turn: 90 * DEG, way: [0, -13], ...deckOf('yorktown'), clear: 420,
    eye: [[103, -2.6, 19.4, 69, -5, 25.6, 30], [109.6, -3.0, 19.4, 67, -2.6, 26.4, 28], [109.6, -7.4, 19.3, 27, 6, 22, -6], [114, -7.0, 19.3, 25, 6.2, 22, -8]],
    names: (t) => ({ yorktown: t < 109.6 ? [11.8, 46, -20] : [9.4, 29, -14], ...(t < 109 ? { hiryuVals: [-26, 74, -84] } : {}) }),
    draw(k) { yorktownHit(k); } },
  { id: 'tomonaga', where: () => 'On Hiryū’s flight deck', by: () => 'hiryu', from: 114, turn: 80 * DEG, way: [0, -13], ...deckOf('hiryu'), clear: 700,
    eye: [[114, 12.0, 20.1, 40, -8, 21.6, 20], [121, 11.4, 20.1, 34, -9, 22.4, 8]],
    names: () => ({ hiryu: [-13.8, 33, 2], tomonaga: [0, 25, 24] }),
    draw(k) {
      const Y = 18.4, { t } = k; k.ship('hiryu', 0, 0, 0, { own: true, speed: 1.1 }); k.ship('cruiserJ', -520, -420, 0); k.ship('destroyerJ', -300, -140, 0);
      const spots = Array.from({ length: 15 }, (_, i) => [[-5.2, 5.2][i % 2], 44 + floor(i / 2) * 9]); launch(k, 'kate', [[0, 24], ...spots.slice(0, 9)], { y: Y, from: 117.4, gap: 2.1, z0: 24, tint: BLUE, x: () => -0.8 }); spots.slice(9).forEach(([x, z]) => k.plane('zero', x, Y, z, 0, { down: true, spin: 0.8, tint: BLUE }));
      const off = { next: [[116.6, 'wave']] }; k.man('flyerJ', 0, { path: [[113, 7.6, 31], [116.2, 2.0, 25.4], [116.3, 2.0, 25.4]], x: 0, z: 0, yaw: facing(-1, 0), job: 'salute', seed: 0.4 }, Y, { shown: 1 - ramp(t, 116.4, 116.9) });
      k.man('officerJ', 0, { x: 6.4, z: 27.6, yaw: facing(-1, -0.3), job: 'salute', seed: 0.3 }, Y); k.man('officerJ', 1, { x: 7.6, z: 24.4, yaw: facing(-1, -0.1), job: 'salute', seed: 0.62 }, Y); k.man('mechanic', 0, { x: 8.6, z: 20.4, yaw: facing(-1, 0.1), job: 'salute', ...off, seed: 0.5 }, Y); k.man('mechanic', 3, { x: 6.0, z: 17.0, yaw: facing(-1, 0.4), job: 'crouch', seed: 0.8 }, Y);
      k.line('mechanic', 9, [-10.8, 32], [-11.2, -30], PI / 2, 'salute', Y, 5, off); k.line('mechanic', 5, [10.4, 10], [10.8, -26], -PI / 2, 'stand', Y, 2, off); k.line('officerJ', 3, [-13, -2], [-13.4, 4], PI / 2, 'glass', Y + 8.3, 3);
    } },
  { id: 'torpedoed', where: () => 'On Yorktown’s flight deck', by: () => 'yorktown', from: 121, turn: 100 * DEG, way: [0, -10], ...deckOf('yorktown'), clear: 420,
    eye: [[121, -4.4, 19.4, 66, -24, 18.6, 38], [126.6, -5.0, 19.4, 64, -24, 18.0, 36]],
    names: (t) => (t < 126 ? { tomonaga: [-92, 34, -32] } : {}),
    draw(k) { torpedoRun(k); } },
  { id: 'boats', where: () => 'In the water beside Yorktown', by: () => 'yorktown', from: 126.6, turn: 100 * DEG, way: [0, 0], clear: 420,
    eye: [[126.6, 84, 2.9, 61, 6, 10.5, -12], [130, 78, 2.7, 56, 6, 10.5, -12]],
    names: () => ({ yorktown: [2, 35, -10] }),
    draw(k) { abandon(k); } },
  { id: 'afternoon', where: () => 'On Enterprise’s flight deck', by: () => 'enterprise', from: 130, turn: 230 * DEG, way: [0, -13], ...deckOf('yorktown'), clear: 700,
    eye: [[130, -11.6, 19.3, 38, 7, 21.8, 10], [135, -11.2, 19.3, 33, 7, 22.6, 0]],
    names: () => ({ enterprise: [11.0, 37, -14], gallaher: [0, 24, 14] }),
    draw(k) {
      const Y = 17.6; k.ship('yorktown', 0, 0, 0, { own: true, speed: 1.1 }); k.ship('cruiserU', 520, -460, 0); k.ship('destroyerU', 360, -120, 0); k.ship('yorktown', 900, -300, 0);
      const spots = Array.from({ length: 23 }, (_, i) => [[-6.0, 6.0][i % 2], 46 + floor(i / 2) * 6.2]); launch(k, 'dauntless', [[0, 24], ...spots], { y: Y, from: 128.2, gap: 1.75, z0: 24, x: () => 0.8, off: -70 });
      k.man('deckU', 0, { x: -6.8, z: 24.6, yaw: facing(1, -0.2), job: 'orders', seed: 0.4 }, Y); k.man('deckU', 1, { x: -8.4, z: 19.4, yaw: facing(1, 0.2), job: 'crouch', seed: 0.7 }, Y); k.man('deckU', 2, { x: -8.8, z: 13.0, yaw: facing(1, 0.2), job: 'point', seed: 0.2 }, Y); k.man('deckU', 3, { x: -10.2, z: 29.0, yaw: facing(1, -0.4), job: 'stand', seed: 0.9 }, Y);
      k.line('deckU', 8, [10.0, 22], [9.0, 4], -PI / 2, 'crouch', Y, 2); k.line('deckU', 6, [-10.4, 4], [-10.8, -40], PI / 2, 'cheer', Y, 5); k.line('sailor', 7, [9.6, -2], [9.8, -26], -PI / 2, 'wave', Y + 5.6, 3);
    } },
  { id: 'outofthesun', where: () => 'Beside Enterprise’s dive bombers', by: () => 'gallaher', from: 135, turn: 97 * DEG, way: [0, -60], clear: 1100,
    eye: [[135, -13, 698.6, -25, 5, 703.8, 6], [142, -10, 699.0, -28, 6, 703.6, 6]],
    names: () => ({ gallaher: [0, 703.6, 0] }),
    draw(k) { vees(24, 12, 15).forEach(([x, y, z], i) => k.plane('dauntless', x * 0.9, 700 + y + bob(k, i), z + bob(k, i + 9, 0.8), 0, { roll: sway(k, i) })); [[-90, 640, -240, 50], [120, 630, -330, 60], [-260, 620, -420, 90], [40, 610, -620, 100], [300, 640, -500, 90]].forEach(([x, y, z, s], i) => k.put('cloud', x, y - 40, ((z + k.clock * 8 + 700) % 820) - 700, { size: s, turn: i * 1.3, tall: 0.6, room: 2, fine: 14 })); } },
  { id: 'hiryu', where: () => 'On Hiryū’s flight deck', by: () => 'hiryu', from: 142, turn: 300 * DEG, way: [0, -11], ...deckOf('hiryu'), clear: 420,
    eye: [[142, 9.6, 20.2, 37, -8, 24, 4], [149, 8.6, 20.2, 33, -8, 24.6, -2]],
    names: (t) => ({ hiryu: [-13.8, 34, 4], ...(t < 146 ? { gallaher: [20, 62, -40] } : {}) }),
    draw(k) { fourth(k); } },
  { id: 'sunset', where: () => 'On a Japanese destroyer, near Kaga', by: () => 'kaga', from: 149, turn: 300 * DEG, way: [0, -4], floor: 4.6, deck: [-5.4, 5.4, -59, 59], clear: 700,
    eye: [[149, -2.4, 6.8, 33, -31, 13.5, -48], [158, -2.6, 6.8, 31, -33, 14, -48]],
    names: (t) => ({ ...(t < 157 ? { soryu: [-420, 60, -760] } : {}), kaga: [-150, 56, -360] }),
    draw(k) {
      const { t } = k, sunk = ramp(t, 153, 157.4); k.ship('destroyerJ', 0, 0, 0, { speed: 0.3 }); k.ship('kaga', -170, -350, 1.8, { roll: 0.10, speed: 0, glare: 0.9, y: -3 }); wreck(k, -170, -350, 1.8, 1);
      if (sunk < 1) { k.ship('soryu', -430, -760, 1.5, { y: -34 * sunk, lean: 0.10 * sunk, speed: 0, glare: 0.7, foam: sunk < 0.7 }); if (sunk < 0.8) wreck(k, -430, -760, 1.5, 0.8); }
      k.ship('destroyerJ', -40, -640, 1.2, { speed: 0.2 }); sailorsAtRail(k, 'mechanic', 4.6, 1, 'mourn');
    } },
  { id: 'night', where: () => 'On a Japanese destroyer, near Hiryū', by: () => 'hiryu', from: 158, turn: 335 * DEG, way: [0, -2], floor: 4.6, deck: [-5.4, 5.4, -59, 59], clear: 700,
    eye: [[158, -2.4, 6.8, 33, -30, 13, -48], [172, -2.6, 6.8, 30, -33, 13.5, -48]],
    names: () => ({ hiryu: [-104, 46, -212] }),
    draw(k) { k.ship('destroyerJ', 0, 0, 0, { speed: 0.1 }); k.ship('hiryu', -112, -214, 1.75, { roll: 0.13, speed: 0, glare: 1 }); wreck(k, -112, -214, 1.75, 1.15); k.ship('destroyerJ', -330, -520, 1.4, { speed: 0.1 }); k.lamp(-90, 30, -206, 1.7); k.lamp(-2.4, 8.4, 4, 0.6); k.lamp(-134, 30, -210, 1.5); sailorsAtRail(k, 'mechanic', 4.6, 6, 'mourn'); } },
];

// ---- The pictures that take more than a few lines ----
/** Three or four men at a twin gun in its tub below the deck's edge: `s` is the side, 1 to starboard. */
/** The men at one gun, which fires from one second to another. */
const ALWAYS = [0, Infinity], crewJ = (k, s, z, fires, seed) => gunCrew(k, s, z, fires, seed, 'gunnerJ'), crewU = (k, s, z, fires, seed) => gunCrew(k, s, z, fires, seed, 'gunnerU');
function gunCrew(k, s, z, [from, to], seed, kind) {
  const firing = k.t >= from && k.t < to, work = (job, idle, late) => ({ job: idle, next: [[from && from + late, job], [to + late, idle]] });
  const q = DECKS[k.on], x = s * (halfDeck(q, z) + 2.7), y = q.deck[0] - 1.5, out = s * PI / 2;
  k.man(kind, seed, { x: x - s * 0.55, z: z + 0.9, yaw: out, ...work('gun', 'stand', 0), seed: noise(seed) }, y); k.man(kind, seed + 1, { x: x - s * 1.2, z: z - 0.8, yaw: out + 0.7 * s, ...work('load', 'watch', 0.25), seed: noise(seed + 1) }, y); k.man(kind, seed + 2, { x: x - s * 1.5, z: z + 1.5, yaw: out - 0.7 * s, ...work('load', 'stand', 0.4), seed: noise(seed + 2) }, y); k.man(kind, seed, { x: x + s * 0.4, z: z - 1.9, yaw: out - 0.2, job: 'point', seed: noise(seed + 3) }, y);
  if (firing && sin(k.clock * 21 + seed * 9) > 0) { for (const d of [-0.17, 0.17]) k.put('flash', x + s * 2.1, y + 2.75, z + d, { size: 0.9, turn: out, lean: 0.6, room: 1 }); } if (firing) k.streaks(x + s * 2, y + 2.7, z, out - 0.12 * s, 0.6, 150, seed * 0.3);
}
function sailorsAtRail(k, kind, y, seed, job = 'rail') {
  for (let i = 0; i < 8; i++) { const z = 24.5 - i * 3.3 - (i % 3) * 0.7, s = noise(seed * 7 + i); k.man(kind, i + seed, { x: -4.3 + 0.5 * noise(i + seed * 3), z, yaw: facing(-1, -0.7 - 0.5 * s), job: job === 'rail' && i % 3 === 1 ? 'point' : i % 4 === 3 ? 'stand' : job, seed: s }, y); }
  k.man('officerJ', 1, { x: -2.4, z: 15.4, yaw: facing(-1, -1.4), job: job === 'mourn' ? 'salute' : 'glass', seed: 0.44 }, y); k.line(kind, 5, [-3.6, -8], [-3.2, -30], -1.2, job, y, seed + 3);
}
/** A carrier burning from end to end, `size` how fiercely. */
function wreck(k, x, z, turn, size) { const f = (a, b) => [x + sin(turn) * a + cos(turn) * b, z - cos(turn) * a + sin(turn) * b]; [-74, -46, -20, 8, 36, 66].forEach((a, i) => { const [X, Z] = f(a, (i % 2 - 0.5) * 9); k.fire(X, 17, Z, 8 * size * (0.7 + 0.6 * noise(i)), 4, 9); }); [-52, -4, 44].forEach((a, i) => { const [X, Z] = f(a, 0); k.smoke(X, 26, Z, { from: 7, to: 30 * size, rise: 190, drift: [110, -40], n: 18, rate: 0.035, colour: DARK, seed: i + x }); }); }

function island(k) {
  const { t } = k, Y = 2.1; k.put('ground', 0, Y, 0, { room: 260 }); const hit = t - 23.9;
  k.put('hangar', -52, Y, -132, { turn: 0.5, room: 16 }); k.put('tower', 26, Y, -120, { room: 10 }); k.put('tank', 62, Y, -170, { room: 8 }); k.put('tank', 80, Y, -176, { room: 8 }); k.put('hut', 0, Y, -96, { turn: 0.3, room: 6 }); k.put('hut', -14, Y, -150, { turn: 0.2, room: 6 }); k.put('hut', 60, Y, -100, { turn: -0.4, room: 6 }); k.put('pole', 15, Y, -8, { room: 6 }); k.put('flagU', 15.05, Y + 11.4, -8, { turn: -0.35, room: 2 });
  for (let i = 0; i < 70; i++) { const a = noise(i) * 220 - 110, b = noise(i + 90) * 230 - 170; if (Math.abs(b - 60) < 34 || hypot(a, b) < 7 || (Math.abs(a - 4) < 9 && b > -4)) continue; k.put('shrub', a, Y, b, { size: 0.9 + noise(i + 5), turn: i, room: 1, fine: 40 }); }
  // The pit, and the men in it.
  k.put('pit', 0, Y, 0, { room: 2 }); const busy = t < 27, aim = facing(-0.36, -1) + 0.12 * sin(k.clock * 0.5); k.put('gun50', -0.5, Y, -0.6, { turn: aim, room: 1 }); k.put('gun50', 1.2, Y, -0.9, { turn: aim + 0.16, room: 1 }); k.put('shells', 0.6, Y, 0.9, { room: 1 });
  const at = (gx, gz, a, back) => ({ x: gx - sin(a) * back, z: gz + cos(a) * back }); k.man('marine', 0, { ...at(-0.5, -0.6, aim, 1.02), yaw: aim, job: busy ? 'gun' : 'stand', seed: 0.31 }, Y); k.man('marine', 1, { ...at(1.2, -0.9, aim + 0.16, 1.02), yaw: aim + 0.16, job: busy ? 'gun' : 'watch', seed: 0.62 }, Y); k.man('marine', 2, { x: 0.45, z: -0.9, yaw: aim - 0.9, job: busy ? 'load' : 'stand', seed: 0.15 }, Y); k.man('marine', 1, { x: -1.5, z: 0.6, yaw: aim + 0.2, job: 'point', seed: 0.9 }, Y); k.man('marine', 0, { x: 1.6, z: 0.8, yaw: aim, job: 'watch', seed: 0.48 }, Y);
  if (busy) for (const [gx, gz, a, s] of [[-0.5, -0.6, aim, 1], [1.2, -0.9, aim + 0.16, 2]]) { if (sin(k.clock * 23 + s * 2) > 0) k.put('flash', gx + sin(a) * 1.2, Y + 2.3, gz - cos(a) * 1.2, { size: 0.55, turn: a, lean: 0.67, room: 1 }); k.streaks(gx + sin(a) * 1.2, Y + 2.3, gz - cos(a) * 1.2, a, 0.62, 170, s * 0.4); }
  // Level bombers in a vee, high up; Marine fighters, outnumbered, among the Zeros; shells bursting.
  const fly = (t - 17) * 11; vees(18, 15, 17).forEach(([x, y, z], i) => k.plane('kate', -96 + x + fly * 0.5, 104 + y, -330 + z * -1 + fly, 2.72, { tint: BLUE })); [0, 1, 2, 3, 4].forEach((i) => { const w = k.clock * 0.55 + i * 1.3, r = 26 + i * 5; k.plane(i % 2 ? 'zero' : 'wildcat', -46 + i * 13 + r * cos(w), 34 + i * 7 + 5 * sin(w * 1.7), -132 + r * sin(w), w + PI, { roll: 0.75, tint: BLUE }); });
  k.flak(17, 26.5, 6, [-140, 20, 52, 104, -300, -150], 6); if (t < 27) {
    // One of the Marines comes in from the right, is hit, and goes down trailing smoke.
    const s = t - 19.8, at = (q) => [-20 - q * 40, 52 - max(0, q) ** 2 * 5, -140 - q * 32]; const [X, H, Z] = at(s); if (H > -5) k.plane('wildcat', X, H, Z, -0.9, { up: -0.2 * clamp(s), roll: max(0, s) * 1.1 }); for (let j = 0; j < 14; j++) { const q = s - j * 0.16; if (q > 0) k.puff(...at(q), q, 5, 3 + j * 0.3, DARK, j); }
  }
  // The bombs, and what burned.
  const near = (x, z, when, size) => { const a = t - when; if (a < 0) return; if (a < 0.28) k.put('fire', x, Y, z, { size: size * 0.8, room: 2 }); for (let i = 0; i < 9; i++) { const h = noise(i + x) * size * 1.7; k.puff(x + (noise(i * 3 + z) - 0.5) * size * (0.5 + a * 0.3), Y + h * min(1, a * 2.4), z + (noise(i * 5 + x) - 0.5) * size * 0.8, a - i * 0.03, 5.5, size * 0.42, i % 3 ? SANDY : BROWN, i + x); } };
  [[-22, -60, 23.7, 9], [12, -78, 24.3, 10], [-64, -112, 24.7, 13], [-40, -140, 25.1, 14], [44, -128, 25.5, 11], [-6, -112, 25.9, 9], [70, -160, 26.2, 13]].forEach((b) => near(...b));
  if (hit > 0.8) { const g = ramp(t, 24.7, 27); k.fire(-52, Y, -130, 9 * g, 8, 15); k.smoke(-52, 9, -132, { from: 6, to: 26, rise: 150, drift: [56, 10], n: 26, rate: 0.045, colour: DARK, seed: 3, thick: g }); k.lamp(-52, 10, -120, 2.4 * g); } if (t > 26.4) { const g = ramp(t, 26.4, 28); k.fire(70, Y + 4, -172, 8 * g, 6, 9); k.smoke(70, 10, -172, { from: 6, to: 30, rise: 190, drift: [70, 0], n: 28, rate: 0.045, colour: DARK, seed: 8, thick: g }); }
  // By the hangar men run for the slit trenches.
  if (t > 22 && t < 28) { k.man('marine', 2, { path: [[22.6, 0, -78], [27.6, 12.6, -48], [30, 13, -47]], x: 0, z: 0, job: 'crouch', seed: 0.3 }, Y); k.man('sailor', 1, { path: [[22.9, -16, -84], [27.4, 4, -56], [30, 4.4, -55]], x: 0, z: 0, job: 'crouch', seed: 0.7 }, Y); k.man('marine', 0, { path: [[23, 6, -88], [27.8, 9.6, -57], [30, 9.7, -56]], x: 0, z: 0, job: 'crouch', seed: 0.5 }, Y); k.man('marine', 1, { x: 12.2, z: -47.4, yaw: -1, job: 'crouch', seed: 0.61 }, Y); k.man('marine', 2, { x: 13.6, z: -45.6, yaw: -0.8, job: 'kneel', seed: 0.41 }, Y); }
  // Afterwards: the runway is whole but for a crater or two, and men are already filling them.
  k.put('crater', 3.2, Y + 0.02, 54, { size: 2.6, room: 2 }); k.put('crater', -30, Y + 0.02, 40, { size: 3.2, room: 2 }); if (t > 25.5) { k.man('marine', 0, { x: 0.0, z: 56.2, yaw: facing(1, -0.6), job: 'sweep', seed: 0.2 }, Y); k.man('marine', 1, { x: 4.4, z: 57.6, yaw: facing(-0.5, -1), job: 'sweep', seed: 0.55 }, Y); k.man('sailor', 0, { x: 7.0, z: 53.2, yaw: facing(-1, 0.1), job: 'sweep', seed: 0.8 }, Y); k.man('marine', 2, { x: -1.6, z: 51.6, yaw: facing(1, 0.4), job: 'sweep', seed: 0.4 }, Y); k.man('officerU', 0, { x: -3.6, z: 58.6, yaw: facing(1, -0.4), job: 'point', seed: 0.6 }, Y); k.plane('wildcat', 17, Y, 34, -2.2, { down: true, spin: 0 }); k.man('sailor', 1, { x: 13.6, z: 38.6, yaw: facing(0.7, -1), job: 'reach', seed: 0.5 }, Y); k.man('flyerU', 0, { x: 12.2, z: 40.8, yaw: facing(-1, 0.8), job: 'stand', seed: 0.7 }, Y); }
  // Laysan albatrosses nested everywhere on the island; the bombs did not move them for long.
  [[-6.2, -5, 0.4], [-8, -9, 1.2], [7.4, -6.4, -1], [-3.4, -13, 2], [9.4, -41, 1.9], [16.2, -52, 2.6], [5, -62, 0.3], [-6.6, 63.6, 1.0], [-3.2, 66.4, 1.7], [-1.0, 62.6, -0.6], [8.8, 62, 0.4]].forEach(([x, z, a], i) => k.put('albatross', x, Y, z, { turn: a + 0.3 * sin(k.clock * 0.4 + i), size: 1.0, room: 1 })); for (let i = 0; i < 12; i++) { const w = k.clock * 0.22 + i * 0.52, r = 16 + i * 4.6; k.put('bird', 2 + r * cos(w), Y + 7 + i * 1.6 + sin(w * 3) * 1.5, -34 + r * sin(w) + (t > 27.4 ? 60 : 0), { turn: w + PI, roll: 0.3, size: 1.25, room: 1 }); }
}
function hangar(k) {
  const F = 12, { clock } = k; k.put('below', 0, F, 0, { room: 60 });
  const LINE = [[1.6, 13.5, 0.10], [-1.6, 1.0, -0.06], [1.4, -12, 0.05], [-1.4, -24.5, 0], [1.5, -37, 0.04], [-1.4, 41, 0]]; LINE.forEach(([x, z, a]) => k.plane('kate', x, F, z, a, { down: true, spin: 0, tint: RED }));
  // Under each belly: a torpedo coming off, or a bomb going on; the ones taken off lie along the side, not yet put away.
  LINE.forEach(([x, z], i) => { const deep = i % 2; k.put('trolley', x, F, z + 0.4, { room: 1 }); k.put(deep ? 'bigBomb' : 'torpedo', x, F + 0.62 + 0.10 * sin(clock * 0.5 + i), z + 0.3, { room: 1.4 }); k.man('mechanic', i, { x: x - 1.5, z: z + 0.4, yaw: facing(1, 0), job: 'kneel', seed: noise(i + 2) }, F); k.man('mechanic', i + 2, { x: x + 1.5, z: z - 0.5, yaw: facing(-1, 0.1), job: 'kneel', seed: noise(i + 5) }, F); if (i < 4) k.man('mechanic', i + 1, { x: x + 0.6, z: z + 2.5, yaw: 0, job: 'reach', seed: noise(i + 8) }, F); });
  for (let i = 0; i < 9; i++) k.put('bigBomb', -9.2 + (i % 2) * 0.6, F + 0.30, 21 - i * 2.8 - (i % 2) * 0.2, { turn: 0.04 * i, room: 1 }); for (let i = 0; i < 4; i++) { k.put('trolley', 8.6, F, 16 - i * 8, { room: 1 }); k.put('torpedo', 8.6, F + 0.64, 16 - i * 8, { room: 1.4 }); }
  // A crew runs a torpedo down the hangar while an officer hurries them.
  for (const at of [57, 61.4]) { const X = -4.9, go = 2.6, z = 21.6 - (k.t - at) * go; if (z < -30 || z > 34) continue; k.put('trolley', X, F, z, { room: 1 }); k.put('torpedo', X, F + 0.64, z, { room: 1.4 }); for (const [dx, dz, i] of [[-0.75, 2.5, 0], [0.75, 2.5, 1], [-0.95, 0.5, 2], [0.95, 0.5, 3]]) k.man('mechanic', i + (at > 60 ? 2 : 0), { path: [[at - 4, X + dx, 21.6 + 4 * go + dz], [at + 20, X + dx, 21.6 - 20 * go + dz]], x: 0, z: 0, job: 'push', seed: noise(i + at) }, F); }
  k.man('officerJ', 0, { x: -7.7, z: 14.6, yaw: facing(1, 0.5), job: 'point', seed: 0.4 }, F); k.man('flyerJ', 0, { x: -8.3, z: 9.6, yaw: facing(1, 0.2), job: 'fold', seed: 0.7 }, F); k.man('mechanic', 3, { x: 6.8, z: 9.4, yaw: facing(-1, 0.4), job: 'carry', seed: 0.2 }, F); k.man('mechanic', 1, { x: 7.0, z: 4, yaw: facing(1, 0), job: 'kneel', seed: 0.3 }, F); k.line('mechanic', 6, [7.0, -6], [6.6, -34], -1.2, 'reach', F, 9);
  k.lamp(-5.2, F + 4.0, 18, 1.0); k.lamp(5.2, F + 4.0, 8, 1.0); k.lamp(-5.2, F + 4.0, -4, 1.0); k.lamp(5.2, F + 4.0, -16, 1.1);
}
function torpedoPlanes(k) {
  const { t } = k, first = t < 72;
  // Torpedo Squadron 8, all fifteen shot down one after another; then the fourteen of Torpedo Squadron 6, of whom ten were lost.
  const spots = Array.from({ length: first ? 15 : 14 }, (_, i) => { const v = floor(i / 3), p = i % 3; return [v * 17 + (p === 1 ? -9 : p === 2 ? 9 : 0), v * 1.0, v * 11 + (p ? 9 : 0)]; }), down = first ? (i) => 65.4 + ((14 - i) * 6.0) / 14 : (i) => (i > 3 ? 73 + (13 - i) * 0.6 : Infinity);
  spots.forEach(([x, y, z], i) => { const X = first ? x : -x * 0.95, gone = down(i), s = t - gone, H = 22 + y * 0.8 + bob(k, i, 0.35); if (s < 0) { k.plane('devastator', X, H, z, 0, { roll: sway(k, i, 0.03) }); if (!first && t < 76.6 + i * 0.25) k.put('torpedo', X, H - 0.95, z - 0.2, { lean: -0.05, room: 1.4 }); return; } const back = s * 9 + s * s * 5, h = H - s * s * 9; if (h > -3) k.plane('devastator', X + s * 3, h, z + back * 0.4, 0.1 * s, { roll: s * 0.6, up: -0.12 * s }); for (let j = 0; j < 7; j++) { const q = s - j * 0.16; if (q > 0) k.puff(X + q * 3, max(1, H - q * q * 9) + 1, z + q * 14 + j, q, 3, 2.4 + j * 0.5, DARK, i * 3 + j); } const hit = Math.sqrt(H / 9); k.splash(X + hit * 3, z + 6 + (s - hit) * 50, (s - hit) / 3.2, 20); });
  // Zeros come down on them from behind.
  for (let i = 0; i < 6; i++) { const u = (k.clock * 0.16 + i / 6) % 1, X = (first ? 34 : -46) + (noise(i) - 0.5) * 70, z = 150 - u * 330, h = 30 + 46 * (u * 2 - 1) ** 2 + i * 1.5; const w = k.plane('zero', X + 20 * sin(u * 5 + i), h, z, 0.12 * cos(u * 5 + i), { up: -0.5 * (1 - u * 2) * 0.6, roll: 0.5 * sin(u * 7 + i), tint: i % 2 ? RED : BLUE }); if (w && u < 0.5) k.streaks(X + 20 * sin(u * 5 + i), h, z, 0.12, -0.12, 60, i * 0.2); }
  // The carrier turns her stern to them and runs.
  k.ship('kaga', -176, -470, 0.95, { speed: 1.6, roll: 0.10 }); k.ship('destroyerJ', 120, -480, 0.6, { speed: 1.6 }); k.ship('akagi', 300, -900, 0.4, { speed: 1.6 }); k.flak(64, 80.4, 6, [-120, 90, 16, 60, -300, -70], 4);
  if (t > 76.5) [0, 1, 2, 3].forEach((i) => { const s = t - 76.6 - i * 0.25; if (s > 0) { const X = [0, 9, -9, -16][i]; k.put('wake', X, 0.35, -6 - s * 34, { size: 30, turn: 0, room: 1 }); k.splash(X, 6 + i * 3 + s * 46, s / 1.8, 7); } });
  for (let i = 0; i < 9; i++) { const u = (k.clock * 0.9 + noise(i)) % 1; k.splash(-60 + noise(i + 3) * 130, -140 + noise(i + 7) * 120 + u * 50, u, 5 + noise(i) * 4); }
}
function yorktownHit(k) {
  const Y = 17.6, { t } = k, hurt = t > 109.6; k.ship('yorktown', 0, 0, 0, { own: true, speed: t > 111 ? 0.4 : 1.3 }); k.ship('cruiserU', -430, -330, 0.2); k.ship('destroyerU', -240, 120, 0.1); k.ship('destroyerU', 260, -420, 0.1);
  k.flak(103, 111.6, 8, [-120, 50, 60, 140, -260, 0], 5);
  for (const z of [52, -58, 74]) crewU(k, -1, z, [0, 111.4], z);
  // Seven of the eighteen got through. They come down one behind another.
  k.put('cloud', -108, 180, -452, { size: 64, turn: 2, tall: 0.6, room: 2, fine: 14 }); k.put('cloud', -40, 232, -640, { size: 80, turn: 5, tall: 0.5, room: 2, fine: 14 });
  for (let i = 0; i < 7; i++) { const s = t - 104.6 - i * 0.8, u = s / 4.2; if (u < -0.5 || u > 1.7) continue; const low = max(0, u - 1); k.plane('val', mix(-70, 0, u) - i * 4 + low * 60, max(34, mix(160, 40, u)) + low * low * 60, mix(-330, -20, u) + low * 110, 2.85, { up: u < 1 ? -0.95 : 0.1, roll: 0.1 * sin(i), tint: BLUE }); }
  [[106.4, -34, 10], [107.6, 40, -40], [108.3, -28, 64], [110.2, -40, -14]].forEach(([at, x, z]) => k.splash(x, z, (t - at) / 4, 40));
  if (!hurt) { k.man('sailor', 1, { path: [[102, 2, 40], [106.6, -8.6, 56], [130, -9, 56.6]], x: 0, z: 0, yaw: -1, job: 'carry', seed: 0.4 }, Y); k.man('officerU', 0, { x: -7.6, z: 53.6, yaw: facing(0.1, -1), job: 'point', seed: 0.6 }, Y); k.man('deckU', 2, { x: -5.6, z: 51.0, yaw: facing(0.1, -1), job: 'watch', seed: 0.3 }, Y); k.line('gunnerU', 4, [9.6, 2], [9.8, -26], -0.6, 'watch', Y + 5.6, 5); if (t > 108.6) blast(k, 5, Y, -6, t - 108.6, 9); return; }
  // Three bombs: a hole in the deck amidships, fire below it, and the funnel choked with smoke.
  blast(k, 5, Y, -6, t - 108.6, 9); blast(k, 8, Y + 6, -22, t - 110.3, 8); const g = 1 - ramp(t, 111.5, 117) * 0.6; k.put('hole', 1.4, Y + 0.03, 1.2, { size: 2.0, room: 2 }); k.fire(1.4, Y - 0.3, 1.0, 2.8 * g, 3, 1.0); k.smoke(1.4, Y + 1.6, 1, { from: 1.4, to: 8, rise: 36, drift: [16, 8], n: 18, rate: 0.10, colour: GREY, seed: 2 }); k.smoke(12, Y + 18, -7, { from: 3.4, to: 17, rise: 70, drift: [40, 20], n: 20, rate: 0.06, colour: DARK, seed: 5 }); k.fire(9.4, Y, -21, 3.4 * g, 5, 3.4); k.smoke(9.4, Y + 3, -21, { from: 2, to: 10, rise: 44, drift: [22, 10], n: 16, rate: 0.08, colour: DARK, seed: 11 }); k.lamp(1.4, Y + 1.4, 1, 1.0 * g); k.lamp(9.4, Y + 2, -20, 1.4 * g);
  hoses(k, Y, [[-2.6, 8.6, 1], [-3.8, 9.8, 2], [-1.4, 11.8, 3], [4.6, 9.4, 0]], [1.4, 1.2], 'sailor'); k.put('hose', -2.8, Y, 10.6, { turn: 0.5, room: 6 }); k.put('hose', 4.4, Y, 11, { turn: -0.5, room: 6 });
  k.man('deckU', 1, { x: -5.4, z: 4.4, yaw: facing(1, -0.2), job: 'point', seed: 0.5 }, Y); k.man('deckU', 0, { path: [[109, -10, -30], [113.4, -5.4, 0], [130, -5.2, 0.2]], x: 0, z: 0, yaw: 1.2, job: 'run', seed: 0.62 }, Y); k.man('sailor', 2, { path: [[108, 6, 34], [113.8, 5.2, 12.6], [130, 5.2, 12.4]], x: 0, z: 0, yaw: -0.3, job: 'carry', seed: 0.2 }, Y); k.line('deckU', 4, [4.4, -8], [1.6, -12], 0.8, 'crouch', Y, 3); k.line('sailor', 4, [9.4, -2], [9.6, -28], -PI / 2, 'point', Y + 5.6, 5);
}
/** Men playing hoses on a fire at (x, z). */
function hoses(k, Y, men, [x, z], kind) { men.forEach(([a, b, s], i) => k.man(kind, i, { x: a, z: b, yaw: facing(x - a, z - b), job: s === 2 ? 'haul' : 'hose', seed: noise(s + 4) }, Y)); }
/** A bomb going off on a deck. */
function blast(k, x, y, z, a, size) { if (a < 0 || a > 6) return; if (a < 1.1) { for (let i = 0; i < 9; i++) k.puff(x + (noise(i + 2) - 0.5) * size * min(1, a * 3), y + noise(i * 7) * size * 1.2 * min(1, a * 3), z + (noise(i * 9) - 0.5) * size * min(1, a * 3), a, 1.1 + 0.3 * noise(i), size * 0.42, i % 3 ? FLAME : GLOW, i + 40); k.lamp(x, y + 3, z, 2.4 * (1.1 - a)); } if (a > 0.25) k.fire(x, y, z, size * 0.30, 7, size * 0.34); for (let i = 0; i < 12; i++) k.puff(x + (noise(i + z) - 0.5) * size * 1.3 * min(1, a * 2), y + noise(i * 3 + x) * size * 1.9 * min(1, a * 2.2), z + (noise(i * 5) - 0.5) * size * 1.2 * min(1, a * 2), a - i * 0.02, 5, size * 0.5, i % 2 ? DARK : BROWN, i); }
function torpedoRun(k) {
  const Y = 17.6, { t } = k; k.ship('yorktown', 0, 0, 0, { own: true, speed: 0.8 }); k.ship('cruiserU', -520, -260, 0.2); k.ship('destroyerU', -260, 190, 0.1); for (const z of [52, 74, -58]) crewU(k, -1, z, [0, 126.4], z); k.flak(121, 126.4, 8, [-190, -40, 18, 60, -120, 60], 4);
  for (let i = 0; i < 10; i++) { const at = 124.2 + (i % 5) * 0.35 + (i > 4 ? 0.7 : 0), u = (t - at) / 4 + 0.62, gone = [2, 5, 7, 8, 9].includes(i) ? 122.2 + i * 0.36 : Infinity, a = [-330 + 330 * u, -110 + i * 15 + (i > 4 ? 14 : 0)], s = t - gone, h = 14 + bob(k, i, 0.4) + max(0, u - 0.9) * 90; if (u < -0.2 || u > 1.3) continue; const q = s > 0 ? gone : t, X = -330 + 330 * ((q - at) / 4 + 0.62), H = s > 0 ? 14 - s * s * 11 : h; if (H > -3) k.plane('kate', s > 0 ? X + s * 40 : a[0], H, a[1], PI / 2 + 0.06, { roll: s > 0 ? s : sway(k, i) + max(0, u - 0.85) * 1.6, up: max(0, u - 0.86) * 1.2, tint: BLUE }); if (s > 0) { k.splash(X + 44, a[1], (s - 1.1) / 3.2, 24); for (let j = 0; j < 5; j++) k.puff(X + j * 6, max(2, 14 - (j * 0.2) ** 2 * 11) + 2, a[1], s - j * 0.12, 3.4, 3 + j * 0.5, DARK, i + j); } else if (u > 0.66) k.put('wake', mix(-120, -13, clamp((u - 0.66) / 0.42)) - 8, 0.35, a[1] - 3, { size: 40, turn: PI / 2, room: 1 }); }
  if (t > 126.1) { k.splash(-17, 22, (t - 126.1) / 3, 58); k.splash(-17, -8, (t - 126.4) / 3, 58); }
  k.man('gunnerU', 0, { x: -8.6, z: 57.4, yaw: facing(-1, -0.6), job: 'point', seed: 0.4 }, Y); k.man('sailor', 1, { path: [[120, 3, 44], [124.4, -9.4, 53.4], [140, -9.8, 53.8]], x: 0, z: 0, yaw: -1.2, job: 'carry', seed: 0.55 }, Y); k.man('deckU', 3, { x: -7.4, z: 49.6, yaw: facing(-1, -0.4), job: 'watch', next: [[125.2, 'crouch']], seed: 0.75 }, Y); k.put('patchwork', 1.4, Y, 1.2, { room: 2 });
}
function abandon(k) {
  const { t, clock } = k, roll = 0.40, c = cos(roll), s = sin(roll), on = (x, y, z) => [x * c - y * s, x * s + y * c, z]; k.ship('yorktown', 0, 0, 0, { roll, speed: 0.05, foam: true }); k.ship('destroyerU', 240, -330, 1.2, { speed: 0.1 }); k.ship('destroyerU', -190, -420, 1.0, { speed: 0.1 }); k.smoke(...on(12, 32, -7), { from: 3, to: 15, rise: 60, drift: [-40, 10], n: 14, rate: 0.05, colour: GREY, seed: 4 });
  // Down the high side on knotted ropes.
  for (let i = 0; i < 17; i++) { const z = 46 - i * 5.2, [x, y] = on(13.4, 17.2, 0), out = 1.1; k.put('rope', x + out, y, z, { tall: y + 0.6, room: 4, fine: 140 }); for (let j = 0; j < 2; j++) { const u = (clock * 0.045 + noise(i * 3 + j) + j * 0.5) % 1; if (noise(i * 5 + j) > 0.72) continue; k.man(i % 3 ? 'sailor' : 'gunnerU', i + j, { x: x + out + 0.18, z, yaw: -PI / 2, job: 'climb', seed: noise(i * 7 + j) }, mix(y - 2, 0.2, u)); } }
  k.line('sailor', 9, [on(12.2, 17.6, 0)[0], 40], [on(12.2, 17.6, 0)[0], -44], PI / 2, 'stand', on(12.2, 17.6, 0)[1], 4);
  // Boats and rafts in the oil and the swell.
  const boat = (x, z, turn, n, seed) => { const y = 0.05 + 0.14 * sin(clock * 0.9 + seed), at = (a, b) => [x + a * cos(turn) - b * sin(turn), z + a * sin(turn) + b * cos(turn)]; k.put('boat', x, y, z, { turn, roll: 0.05 * sin(clock * 0.8 + seed), room: 3, fine: 90 }); const beat = sin(clock * 1.5 + seed); for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, b = -2.7 + floor(i / 2) * 1.55, [X, Z] = at(side * 0.40, b); k.man(['sailor', 'gunnerU', 'deckU'][(i + floor(seed)) % 3], i, { x: X, z: Z, yaw: turn + PI, job: i < 4 ? 'row' : 'sit', seed: i < 4 ? seed * 0.01 : noise(seed + i * 0.01) }, y - 0.02); if (i < 4) { const [p, q] = at(side * 1.5, b); k.put('oar', p, y + 0.75, q, { turn: turn + side * (PI / 2 + 0.35 * beat), lean: -0.22, room: 2 }); } } const [X, Z] = at(0, 3.3); k.man('officerU', 0, { x: X, z: Z, yaw: turn, job: 'sit', seed: 0.5 }, y + 0.06); };
  boat(64.6, 45.4, -1.35, 8, 1.3); boat(42, 14, -2.0, 8, 4.1); boat(66, 18, 0.9, 7, 6.2); [[50, 40, 0.4], [33, 27, 1.2], [30, -14, 2.2]].forEach(([x, z, a], i) => { const y = 0.1 * sin(clock + i); k.put('raft', x, y, z, { turn: a, room: 2 }); for (let j = 0; j < 3; j++) k.man('sailor', i + j, { x: x + (j - 1) * 0.7, z: z + (j % 2) * 0.8, yaw: a + j * 2, job: 'sit', seed: noise(i * 4 + j) }, y + 0.02); });
  for (let i = 0; i < 9; i++) { const x = 20 + noise(i) * 42, z = -20 + noise(i + 8) * 56; k.man('gunnerU', i, { x, z, yaw: facing(1, 0.4 - noise(i)), job: 'swim', seed: noise(i + 30) }, -1.24 + 0.1 * sin(clock + i)); }
}
function fourth(k) {
  const Y = 18.4, { t } = k, g = ramp(t, 143.4, 146.5); k.ship('hiryu', 0, 0, 0, { own: true, speed: 1.2, glare: 0.4 * g }); k.ship('destroyerJ', -340, -260, 0.2); k.ship('battleship', -640, -520, 0.2);
  for (let i = 0; i < 5; i++) { const u = (t - 141.6 - i * 0.7) / 3.4; if (u < -0.4 || u > 1.6) continue; const low = max(0, u - 1); k.plane('dauntless', mix(-90, 4, u) + low * 60, max(36, mix(170, 40, u)) + low * 20, mix(-210, -60, u) + low * 130, 2.7, { up: u < 1 ? -0.95 : 0.1 }); }
  [[142.4, -40, -80], [143.2, 34, -96], [144.6, -46, 6]].forEach(([at, x, z]) => k.splash(x, z, (t - at) / 4, 44)); blast(k, 0, Y, -62, t - 142.6, 13); blast(k, -5, Y, -44, t - 143.5, 12); blast(k, 4, Y, -30, t - 144.3, 11); blast(k, -1, Y, -72, t - 145, 13);
  // The forward lift is flung out of its well against the front of the island.
  const s = clamp((t - 142.7) / 1.5), up = s >= 1 ? 0 : 16 * sin(s * PI); k.put('well', 0, Y, -60, { room: 6 }); k.put('lift', mix(0, -7.2, s), Y + (s > 0 ? mix(0.2, 5.6, s) + up : -0.32), mix(-60, -12.4, s), { turn: 0.14 * s, lean: s >= 1 ? 1.16 : s * 1.16 + sin(s * PI) * 2, roll: 0.10 * s, room: 7 });
  if (g > 0) { k.fire(0, Y - 1, -58, 7 * g, 8, 7); k.fire(3, Y - 0.4, -34, 5 * g, 6, 5); k.fire(-8, Y - 0.2, -20, 3 * g, 4, 2.6); k.smoke(0, Y + 4, -56, { from: 5, to: 24, rise: 110, drift: [34, 60], n: 26, rate: 0.06, colour: DARK, seed: 2, thick: g }); k.smoke(4, Y + 2, -32, { from: 3, to: 15, rise: 60, drift: [30, 26], n: 18, rate: 0.08, colour: BROWN, seed: 7, thick: g }); k.lamp(-3, Y + 3, -24, 2.2 * g); k.lamp(2, Y + 5, -50, 3.2 * g); }
  hoses(k, Y, [[-1.2, 14.6, 1], [0.2, 16.6, 2], [-5.4, 13.0, 3], [-6.2, 15.4, 2]], [0, -14], 'mechanic'); k.put('hose', -0.6, Y, 16, { turn: -0.2, room: 6 }); k.put('hose', -5.8, Y, 14.6, { turn: 0.25, room: 6 });
  const run = t < 144; k.man('officerJ', 1, { x: 3.0, z: 20.6, yaw: facing(-0.4, -1), job: 'point', seed: 0.45 }, Y); k.man('mechanic', 1, { path: [[142, 5, 2], [146.4, 5.6, 21], [170, 5.6, 21.4]], x: 0, z: 0, yaw: -0.3, job: run ? 'run' : 'crouch', seed: 0.7 }, Y); k.man('gunnerJ', 0, { path: [[143, -9, 44], [147.4, -7.6, 19], [170, -7.6, 18.7]], x: 0, z: 0, yaw: 0.1, job: 'carry', seed: 0.3 }, Y); k.line('mechanic', 5, [6, 6], [9.6, -4], -0.5, 'hose', Y, 4);
}

// ---- Where the reader is ----
STAGES.forEach((s, i) => { s.to = STAGES[i + 1]?.from ?? Infinity; });
export function stageAt(t) { let i = 0; while (i < STAGES.length - 1 && STAGES[i + 1].from <= t) i++; return { stage: STAGES[i], i }; }
/** The eye at a moment, for engine/glide.js. Every break in the path is a new place to stand, with a new sheet, so `stage` changes at each. */
export function eyeAt(t, out = {}) {
  const { stage, i } = stageAt(t), q = stage.eye; let n = 0; while (n < q.length - 2 && q[n + 1][0] <= t) n++; const a = q[n], b = q[n + 1], u = b[0] > a[0] ? ease(clamp((t - a[0]) / (b[0] - a[0]))) : 1, v = a.map((x, j) => x + (b[j] - x) * u);
  out.x = v[1]; out.y = v[2]; out.z = v[3]; const dx = v[4] - v[1], dy = v[5] - v[2], dz = v[6] - v[3]; out.look = atan2(dx, dz); out.tilt = -atan2(dy, hypot(dx, dz)); out.leg = i * 10 + q.filter((p, j) => j && p[0] === q[j - 1][0] && p[0] <= t).length; out.stage = out.leg; return out;
}
/** What the eye may not go below: the deck underfoot, the ground, or the sea. */
export const floorAt = () => 0;
