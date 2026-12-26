// Nobody changes what he is doing in a single frame. crowd.js and scenes.js say, moment by moment, where a man is and what he
// does; this remembers how he was drawn last and brings him over: his limbs from one job to the next (limbs.js mixes the two),
// his turn, his stride, and his place when it would jump. Only for men the reader can make out; a leap in time starts afresh.
import { DO } from './limbs.js';

const CHANGE = 0.36, SLIDE = 0.3, TURN = 0.13, GAIT = 0.12; // seconds
const SPIN = 9; // the fastest he turns, in radians a second
const RUN = 4; // and runs, in units of the field
const LEAP = 7; // further than this in one frame is another place altogether, not a step

/** One memory for the whole picture. `begin` at the start of each frame, then `man` for each man, by a number that is his alone. */
export function makeSteady() {
  const kept = new Map(); let frame = 0, last = -1e9, was = -1e9, step = 0, fade = 1, turns = 1, strides = 1;
  return {
    begin(t, clock) {
      step = clock - was; if (step <= 0 || step > 0.2 || Math.abs(t - last) > 1.5) { kept.clear(); step = 0; } // still, too few frames a second to follow anybody, or set down at another moment
      was = clock; last = t; frame++; fade = Math.exp(-step / SLIDE); turns = 1 - Math.exp(-step / TURN); strides = 1 - Math.exp(-step / GAIT);
      if (frame % 400 === 0) for (const [id, m] of kept) if (m.frame < frame - 2) kept.delete(id);
    },
    man(id, x, y, z, turn, what, beat, gait) {
      let m = kept.get(id);
      if (!m || m.frame !== frame - 1 || Math.hypot(x - m.toX, z - m.toZ) > LEAP) {
        kept.set(id, m = { x, y, z, turn, what, old: what, mix: 0, beat, oldBeat: beat, gait, frame, toX: x, toY: y, toZ: z, vx: 0, vy: 0, vz: 0, ox: 0, oy: 0, oz: 0, at: beat, more: 0, pace: 0, fresh: true }); return m;
      }
      // What his place did beyond going on as before is held back, and let go over the next half second. The frame after that shows
      // how fast he goes from there; without it a man who has started to walk would be held back for good.
      const dx = x - m.toX, dy = y - m.toY, dz = z - m.toZ, ex = dx - m.vx * step, ey = dy - m.vy * step, ez = dz - m.vz * step, give = 0.02 + 1.5 * step, know = m.fresh && Math.hypot(dx, dz) < 10 * step;
      if (!know && ex * ex + ez * ez > give * give) { m.ox -= ex; m.oz -= ez; m.fresh = true; } else { m.vx = dx / step; m.vz = dz / step; m.fresh = false; }
      if (!know && Math.abs(ey) > 0.03 + step) m.oy -= ey; else m.vy = dy / step;
      const off = Math.sqrt(m.ox * m.ox + m.oz * m.oz), less = off > 0 ? Math.max(fade, 1 - (RUN * step) / off) : 0; m.ox *= less; m.oz *= less; m.oy *= fade; m.toX = x; m.toY = y; m.toZ = z; m.x = x + m.ox; m.y = y + m.oy; m.z = z + m.oz;
      const hurry = Math.min(RUN, off / SLIDE); // he walks there rather than sliding
      const round = Math.atan2(Math.sin(turn - m.turn), Math.cos(turn - m.turn)) * turns; m.turn += Math.max(-SPIN * step, Math.min(SPIN * step, round));
      m.gait += ((what === DO.dead ? gait : Math.max(gait, Math.min(1, hurry - 0.6))) - m.gait) * strides;
      m.mix = Math.max(0, m.mix - step / CHANGE); if (hurry > 0.6) m.more += Math.min(hurry, 3) * step * 4;
      if (what !== m.what) { m.mix = what === m.old && m.mix > 0 ? 1 - m.mix : 1; m.old = m.what; m.oldBeat = m.beat; m.what = what; }
      else if (m.mix > 0) m.oldBeat += m.pace * step;
      else m.pace = Math.min(12, Math.abs(beat - m.at) / step);
      m.at = beat; m.beat = beat + m.more; m.frame = frame; return m;
    },
  };
}
