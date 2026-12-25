// The ships: where each one lies or sails, what she looks like, who is aboard, and how she burns. Cao Cao's fleet and
// Zhou Yu's each mix tower ships with covered assault boats; Huang Gai's ten carry their heap of reeds under cloth and
// tow the boat their crews will leave in.
import { place, poseAt } from '../engine/timeline.js';
import { RIVER } from './battle.js';
import { LIT, LOADED, GLOW, WAKE, DUST, ramp } from './scene.js';
import { STAND, ROW, DRUM, LIE, SWIM, RUN, AIM, FIGHT, poseInto } from './march.js';

const clamp = (v) => Math.min(1, Math.max(0, v)), spot = [0, 0], now = {}, was = {};
const turnTo = (from, to, by) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * by;

/** A moored fleet lies in ranks along the bank, bow to stern: each ship gets its place in the rank once. */
export function moor(unit) {
  if (unit.kind !== 'warship') return;
  const ranks = unit.side === 'cao' ? 3 : 2, order = unit.figures.map((f, i) => i).sort((a, b) => unit.figures[a].u - unit.figures[b].u || unit.figures[a].v - unit.figures[b].v);
  const cols = Math.ceil(order.length / ranks);
  order.forEach((i, k) => { const f = unit.figures[i]; f.along = (Math.floor(k / ranks) + 0.5) / cols - 0.5; f.rank = (k % ranks) - (ranks - 1) / 2; });
  // The ships that meet bow to bow in the first clash: the ones nearest the middle of each fleet that live through it.
  unit.duel = unit.figures.map((f, i) => i).filter((i) => unit.figures[i].falls > 30).sort((a, b) => Math.hypot(unit.figures[a].u, unit.figures[a].v) - Math.hypot(unit.figures[b].u, unit.figures[b].v)).slice(0, unit.side === 'cao' ? 2 : 1);
}
// Where they lie locked: place and heading. Two of Cao Cao's on one of Zhou Yu's, bow against bow and bow into her side.
// Where a ship's lanterns hang (along her, up her): bow, stern and eaves near the eye, one light far off.
const LAMPS = { big: [0.47, 0.25, -0.48, 0.24, -0.1, 0.34], small: [0.46, 0.25, -0.47, 0.22], far: [0, 0.25] };
const MET = { cao: [[-1.85, 0.25, 0.1], [0.3, -1.5, 0.95]], allies: [[1.1, 0.55, Math.PI - 0.12]] };

export function fleets(unit, st, sets) {
  const { t, clock, mode, wind, puff, burn, crew } = st, { tower, covered, skiff, fireship, men, ropes } = sets;
  const cao = unit.side === 'cao', fire = unit.kind === 'fireship', side = cao ? 4 : 5;
  unit.figures.forEach((f, i) => {
    // What if: with the wind turned the fire ships make no headway and nothing else moves on; with the ships lying
    // apart only those the fire ships touch are lost.
    let te = t;
    if (mode === 'wind') te = Math.min(t, fire ? 56 : cao ? 61 : 66);
    // Each ship answers the order a little after its neighbour, so a line bends and straightens as it moves.
    const lag = f.luck * 1.6 + f.v * 0.8;
    let spared = false;
    if (mode === 'spread' && cao) { place(poseAt(unit.keys, 60), f.u, f.v, spot); spared = Math.abs(spot[0] + 6) > 13; if (spared) te = Math.min(t, 61); }
    const fallen = !spared && !(mode === 'wind' && cao) && te >= f.falls, when = fallen ? f.falls : Math.max(0, te - lag * ramp(te, 0, 3));
    const pose = poseInto(unit.keys, when, now), before = poseInto(unit.keys, Math.max(0, when - 0.7), was);
    const dx = pose.x - before.x, dz = pose.z - before.z;
    let pace = Math.min(1, Math.hypot(dx, dz) * 1.1);
    place(pose, f.u, f.v, spot);
    const loose = 1.2 + pose.wild * 3;
    let x = spot[0] + f.jx * loose * 1.6, z = spot[1] + f.jz * loose;
    // Moored, she takes her place in the rank, and the rank follows the bank.
    const moored = fire ? 0 : ramp(when, 24, 6) * (cao ? 1 : 1 - ramp(when, 66, 5));
    if (moored > 0) {
      const mx = pose.x + f.along * pose.w + f.jx * 0.25, mz = pose.z + f.rank * (cao ? 1.75 : 1.9) + RIVER.mid(mx) * (cao ? 1 : 0.6) + f.jz * 0.2;
      x += (mx - x) * moored; z += (mz - z) * moored;
    }
    if (mode === 'spread' && cao) {
      const apart = ramp(t, 24, 6), away = spared ? ramp(t, 63 + f.luck * 4, 16) : 0, lee = x > -6 ? 1 : -1;
      x += (x + 6) * 0.22 * apart + lee * away * 20; z += f.rank * 1.6 * apart + away * 4;
      if (away > 0 && away < 1) pace = 1;
    }
    // Against the wind the burning ships drift back the way they came.
    if (mode === 'wind' && fire && t > 56) { const back = Math.min(16, (t - 56) * 0.75); x += back * 0.35; z += back * (0.6 + f.luck * 0.3); pace = 0.3; }
    // Moored ships lie bow to stern along the bank; ships under way point where they are going.
    let turn = cao ? 0 : Math.PI;
    if (pace > 0.05 && Math.hypot(dx, dz) > 0.01) turn = turnTo(turn, Math.atan2(dz, dx), Math.min(1, pace * 1.6));
    turn += f.jx * (0.06 + pose.wild * 2.6) * (1 - moored * 0.6) + Math.sin(clock * 0.5 + f.phase) * (0.02 + pose.wild * 0.5);
    if (pose.wild > 0 && !fallen) { x += Math.sin(clock * 0.9 + f.phase) * pose.wild * 1.1; z += Math.cos(clock * 0.7 + f.phase * 2) * pose.wild * 0.8; }
    const met = fire ? -1 : unit.duel.indexOf(i), held = met >= 0 && !mode ? st.duel : 0;
    // The water round them is cleared, and a ship that would lie across the reader's view gives way.
    if (st.duel > 0 && met < 0) {
      const d = Math.hypot(x, z) || 1, out = Math.max(0, 10.5 - d) * st.duel; x += (x / d) * out; z += (z / d) * out;
    }
    // A ship under way that would cross right in front of the reader gives way, so no sail fills the picture.
    if (met < 0 && moored < 0.5) { const ex = x - st.eye[0], ez = z - st.eye[2], e = Math.hypot(ex, ez) || 1, give = Math.max(0, (st.duel > 0 ? 8 : t > 73 ? 11 : 6.5) - e) * (1 - moored * 2); x += (ex / e) * give; z += (ez / e) * give; }
    if (held > 0) { const [mx, mz, ma] = MET[unit.side][met]; x += (mx - x) * held; z += (mz - z) * held + Math.sin(clock * 1.3 + met) * 0.04; turn = turnTo(turn, ma, held); pace *= 1 - held; }
    // A strip of water either side of the middle line keeps every hull off the bank.
    const mid = RIVER.mid(x); z = Math.min(mid + RIVER.half - 1.2, Math.max(mid - RIVER.half + 1.2, z));
    const big = !fire && (f.luck < (cao ? 0.22 : 0.3) || (met >= 0 && !cao)), size = fire ? 2.8 : big ? 3 : 2.5 + f.luck * 0.3;
    const gone = mode === 'wind' && fire ? ramp(t, 68 + f.luck * 3, 7) : fallen ? clamp((t - f.falls) / 9) : 0;
    const wave = Math.sin(clock * 1.25 + f.phase + x * 0.2), way = fallen ? 0 : pace;
    // Under way a hull lifts its bow, works in the swell and leans to the wind; moored, it only rides.
    const pitch = way * 0.05 + Math.sin(clock * 2.1 + f.phase * 3) * (0.012 + way * 0.04), heel = (cao ? 0.03 : 0.09) * way * Math.sign(Math.cos(turn) * wind[1] - Math.sin(turn) * wind[0] || 1);
    const hx = Math.cos(turn), hz = Math.sin(turn), loaded = fire && t > LOADED;
    let aflame = 0;
    if (fire && t >= LIT) aflame = burn(x, z, t - LIT - f.luck * 1.5, 40, size * 1.25, f.phase, i % 2 === 0, size, hx, hz) * (fallen ? 1 - gone : 1);
    else if (cao && !spared && mode !== 'wind' && t > LIT && t > f.falls - 2.5) aflame = burn(x, z, t - f.falls + 2.5, 11 + f.luck * 8, size * (big ? 1.5 : 1.1), f.phase, i % 3 === 0, size, hx, hz);
    if (gone >= 1) return;
    const y = wave * (0.03 + way * 0.04) - gone * size * 0.2, roll = wave * 0.03 + heel + gone * (f.jz > 0 ? 0.7 : -0.7), near = st.near(x, z);
    const lamp = aflame > 0.05 || fallen ? 0 : 0.75 + 0.2 * Math.sin(clock * 3 + f.phase);
    // The mast burns through and comes down a few seconds after she catches.
    const mast = fallen ? ramp(t, f.falls + 1 + f.luck * 3, 3.5) : mode === 'wind' && fire ? ramp(t, 62 + f.luck * 4, 4) : 0;
    // Huang Gai's ships are open boats from the start; the heap of reeds grows on their decks while they are filled.
    const set = fire ? fireship : big ? tower : covered;
    set.add(x, y, z, f.phase, turn, size * (1 - gone * 0.1), fire ? 2 : cao ? 0 : 1, way, clamp(aflame), roll + held * (met ? 0.05 : -0.04), pitch, Math.max(moored * (1 - way), held * 0.6, cao || fire ? 0 : 0.55 * ramp(t, 70, 4)), mast, f.luck, fire ? ramp(t, LOADED - 5, 5) : 0, lamp);
    if (!fallen && pace > 0.12) {
      puff(x - hx * size * 0.95, 0.04, z - hz * size * 0.95, size * 0.42, turn, pace * (fire ? 1 : 0.75), WAKE, 3.2);
      // The bow wave: foam thrown off the stem, more of it the faster she goes.
      puff(x + hx * size * 0.4, 0.05, z + hz * size * 0.4, size * (0.2 + pace * 0.16), turn, pace * pace * 1.5, WAKE, 1.5);
      if (near < 30) puff(x + hx * size * 0.5, 0.25, z + hz * size * 0.5, 0.9, f.phase + Math.floor(clock * 2), pace * 0.35, DUST);
    }
    // Lanterns at bow, stern and under the eaves; each throws a long broken streak on the water.
    if (lamp > 0) {
      const points = near < 55 ? (big ? LAMPS.big : LAMPS.small) : LAMPS.far;
      for (let k = 0; k < points.length; k += 2) { const lx = points[k], ly = points[k + 1]; puff(x + hx * lx * size, y + ly * size, z + hz * lx * size, near < 55 ? 0.85 : 1.3, 1, lamp, GLOW, 1); }
    }
    if (near > 42) return;
    // Who is aboard. A tower ship has a drummer and a watch on each deck; a covered boat a lookout and a helmsman.
    // On Cao Cao's ships some men lie where they dropped: his army was tired and sick before the fight.
    if (!fallen && aflame < 0.3) {
      const busy = way > 0.1 || (t > 15 && t < 27);
      if (held > 0.5) {
        // Locked together: spears and shields at the bow, crossbows along the rail, a grapnel thrown across.
        const d = big ? 0.2 : 0.1;
        crew(x, y, z, turn, size, 0.36, big ? 0.1 : d, 0.05, side, FIGHT, f); crew(x, y, z, turn, size, 0.3, big ? 0.1 : d, -0.06, side, FIGHT, f); crew(x, y, z, turn, size, 0.2, d, 0.09, side, FIGHT, f, 0.5);
        crew(x, y, z, turn, size, 0.1, big ? 0.3 : 0.2, 0.05, side, AIM, f, 0.2); crew(x, y, z, turn, size, -0.05, big ? 0.3 : 0.2, -0.05, side, AIM, f, -0.2); crew(x, y, z, turn, size, -0.22, big ? 0.3 : 0.1, 0.06, side, AIM, f);
        if (big) { crew(x, y, z, turn, size, 0.075, 0.2, 0, side, DRUM, f); crew(x, y, z, turn, size, -0.14, 0.39, 0.03, side, STAND, f); crew(x, y, z, turn, size, 0.24, 0.2, -0.1, side, AIM, f, -0.3); }
        if (!cao) for (const [ya, len, up] of [[0.25, 1.5, 0.12], [-0.5, 1.7, -0.05]]) ropes.add(x + hx * size * 0.42, y + size * 0.24, z + hz * size * 0.42, 0, turn + ya, len, 8, 0, 0, 0, up, 0, 0, 0, 0, 0);
      } else if (loaded) { crew(x, y, z, turn, size, 0.4, 0.1, 0, 5, STAND, f); crew(x, y, z, turn, size, -0.42, 0.1, 0.03, 5, STAND, f); }
      else if (big) {
        crew(x, y, z, turn, size, 0.075, 0.2, 0, side, busy ? DRUM : STAND, f);
        crew(x, y, z, turn, size, 0.25, 0.2, 0.09, side, STAND, f, 1.2); crew(x, y, z, turn, size, -0.3, 0.2, -0.1, side, STAND, f, -1.4);
        crew(x, y, z, turn, size, -0.26, 0.3, 0.07, side, STAND, f, 1.5); crew(x, y, z, turn, size, 0.04, 0.3, -0.07, side, STAND, f, -1.5);
        crew(x, y, z, turn, size, -0.14, 0.39, 0.03, side, STAND, f, cao ? 1.57 : -1.57);
        if (cao && moored > 0.9) crew(x, y, z, turn, size, 0.22, 0.2, -0.08, side, LIE, f);
      } else {
        crew(x, y, z, turn, size, 0.36, 0.1, 0, side, STAND, f); crew(x, y, z, turn, size, -0.4, 0.1, 0.03, side, STAND, f, 0.3);
        if (cao && moored > 0.9 && f.luck > 0.6) crew(x, y, z, turn, size, 0.27, 0.105, 0.04, side, LIE, f);
      }
    }
    // Huang Gai's ships tow the boat their crews will leave in, until they are lit.
    if (loaded && t < LIT && mode !== 'wind') skiff.add(x - hx * size * 0.92, 0.02, z - hz * size * 0.92, f.phase, turn, 1.2, 1, 0, 0, wave * 0.06, -pitch, 0, 0, f.luck, 0, 0.6);
    // Men go over the side of a burning ship and swim for the bank.
    if (cao && aflame > 0.2 && gone < 0.7) {
      const since = t - f.falls + 2.5;
      for (let k = 0; k < 3; k++) {
        const a = f.phase + k * 2.1, r = 0.9 + Math.min(6, since * 0.35) + k * 0.4;
        men.add(x + Math.cos(a) * r * 0.6, -0.03, z - 0.5 - Math.abs(Math.sin(a)) * r, f.phase + k, -1.6 + Math.cos(a) * 0.5, 0.36, 4, 0, 0, 0, 0, 0, 0, f.luck, SWIM, clock * 4 + k);
      }
      const leap = (clock * 0.45 + f.luck) % 1;
      men.add(x + hz * (0.4 + leap * 0.9), size * 0.2 * (1 - leap * leap) + 0.25 * Math.sin(Math.PI * leap), z - hx * (0.4 + leap * 0.9), f.phase, turn - 1.57, 0.34, 4, 0, 0, leap * 1.2, 0, 0, 0, f.luck, RUN, clock * 9);
    }
  });
  // The crews get away in the small boats, rowing hard for the south bank.
  if (fire && t > LIT && t < 78) {
    const from = poseAt(unit.keys, LIT), u = ramp(t, LIT, 14), out = Math.min(1, (78 - t) / 3);
    unit.figures.forEach((f) => {
      place(from, f.u, f.v, spot);
      const x = spot[0] + 1.5 - u * 7, z = spot[1] + 1.5 + u * 13 + f.jz, turn = 2.1;
      skiff.add(x, 0.01, z, f.phase, turn, 1.25 * out, 1, u < 1 ? 1 : 0, 0, Math.sin(clock + f.phase) * 0.05, 0, 0, 0, f.luck, 0, 0);
      if (st.near(x, z) < 45) for (const lx of [-0.2, 0, 0.2]) crew(x, 0.03, z, turn, 1.25 * out, lx, 0.02, 0, 5, ROW, f, Math.PI);
      puff(x + 1.1, 0.04, z - 1.7, 0.7, turn, (1 - u) * out, WAKE, 3);
    });
  }
}
