// Where every ship and aircraft is at a given second: a pure function of battle time, so the slider can jump anywhere.
// `clock` only adds the circling of patrols, which goes on while the battle is paused.
import { place, poseAt, smooth } from '../engine/timeline.js';
import { PLACES } from './battle.js';

const mix = (a, b, u) => a + (b - a) * u;
const clamp = (u) => Math.min(1, Math.max(0, u));
const ease = (u) => smooth(clamp(u));

// A value keyed by time as [[t, value], ...].
export function levelAt(keys, t) {
  if (!keys || t <= keys[0][0]) return keys ? keys[0][1] : 0;
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1];
}

export function fleetOf(army) {
  const ships = army.filter((u) => u.kind === 'ship'), planes = army.filter((u) => u.kind === 'air');
  const byId = new Map(ships.map((s) => [s.id, s]));
  ships.forEach((s, i) => { s.phase = i * 1.7; s.sinks = s.figures[0].falls; });
  for (const u of planes) u.figures.forEach((f, i) => { f.rank = (i + 0.5) / u.figures.length; });

  function shipAt(s, t) {
    const p = poseAt(s.keys, t);
    // Under attack a ship weaves; `wild` is how hard.
    const sway = p.wild * 1.5;
    return [p.x + Math.sin(t * 0.9 + s.phase) * sway, p.z + Math.cos(t * 0.75 + s.phase * 1.3) * sway];
  }
  function shipPose(s, t) {
    const a = shipAt(s, t - 0.9), b = shipAt(s, t + 0.9), [x, z] = shipAt(s, t);
    const dx = b[0] - a[0], dz = b[1] - a[1], speed = Math.hypot(dx, dz) / 1.8;
    // A ship that has stopped keeps the heading it last had.
    let yaw = Math.atan2(dx, dz);
    if (speed < 0.03) {
      for (let k = 1; k < 90; k += 3) {
        const q = shipAt(s, t - k), r = shipAt(s, t - k - 1.5);
        if (Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.09) { yaw = Math.atan2(q[0] - r[0], q[1] - r[1]); break; }
      }
    }
    const sink = clamp((t - s.sinks) / 7);
    return { x, z, y: -sink * sink * 5, yaw, speed, sink, list: levelAt(s.list, t), fire: levelAt(s.fire, t) };
  }
  const deckOf = (id, t) => {
    const s = byId.get(id);
    if (!s) return { x: PLACES[id].x, y: 0.5, z: PLACES[id].z, yaw: -0.8 };
    const p = shipPose(s, t);
    return { x: p.x, y: 1.35, z: p.z, yaw: p.yaw };
  };

  const heightAt = (keys, t) => {
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    return b.t > a.t ? mix(a.h, b.h, ease((t - a.t) / (b.t - a.t))) : a.h;
  };
  const slot = [0, 0];
  function inFormation(u, f, t, clock) {
    const p = poseAt(u.keys, t), h = heightAt(u.keys, t);
    if (u.orbit) {
      // Each fighter flies its own circle round the fleet.
      const r = mix(0.35, 0.62, f.luck), turn = f.phase + (t * 0.5 + clock * 0.35) * (f.rank < 0.75 ? 1 : -1);
      return [p.x + Math.cos(turn) * p.w * r, h + Math.sin(f.phase * 3 + t) * 0.8, p.z + Math.sin(turn) * p.d * r];
    }
    place(p, f.u, f.v, slot);
    const loose = 0.5 + p.wild * 4;
    return [slot[0] + f.jx * loose + Math.sin(t * 0.8 + f.phase) * 0.2 * (1 + p.wild * 6), h + f.jz * 0.6 + Math.sin(t * 1.1 + f.phase * 2) * 0.14, slot[1] + f.jz * loose];
  }
  const start = (span, f) => mix(span[1], span[2], f.rank);
  const diveStart = (u, f) => mix(u.dive[1], u.dive[2], f.rank);
  const DIVE = 1.25, OUT = 2.4;

  function flying(u, f, t, clock) {
    if (u.dive) {
      const s = diveStart(u, f);
      if (t > s && t < s + DIVE + OUT) {
        const from = inFormation(u, f, s, clock), ship = byId.get(u.dive[0]), [sx, sz] = shipAt(ship, s + DIVE);
        const low = [sx + f.jx * 1.6, 2.3, sz + f.jz * 3];
        if (t < s + DIVE) {
          const q = (t - s) / DIVE, across = Math.sin(q * Math.PI / 2);
          return [mix(from[0], low[0], across), mix(from[1], low[1], q ** 1.7), mix(from[2], low[2], across)];
        }
        const q = ease((t - s - DIVE) / OUT), to = inFormation(u, f, t, clock);
        return [mix(low[0], to[0], q), mix(low[1], to[1], q), mix(low[2], to[2], q)];
      }
    }
    const at = inFormation(u, f, t, clock);
    const off = start(u.from, f);
    if (t < off + 3.2) {
      const d = deckOf(u.from[0], off), q = clamp((t - off) / 3.2), run = q * 5;
      const x = d.x + Math.sin(d.yaw) * run, z = d.z + Math.cos(d.yaw) * run, k = ease(q * 1.25 - 0.25);
      return [mix(x, at[0], k), mix(d.y + q * 1.2, at[1], k), mix(z, at[2], k)];
    }
    if (u.to && t > start(u.to, f) - 3) {
      const on = start(u.to, f), d = deckOf(u.to[0], t), q = clamp((t - on + 3) / 3), k = ease(q);
      return [mix(at[0], d.x - Math.sin(d.yaw) * (1 - q) * 7, k), mix(at[1], d.y, k), mix(at[2], d.z - Math.cos(d.yaw) * (1 - q) * 7, k)];
    }
    return at;
  }

  // Fills `out` with x, y, z, yaw, pitch, roll, size, and returns what the plane is doing, or null when it is not there.
  const FALL = 2;
  function planeAt(u, f, t, clock, out) {
    const off = start(u.from, f);
    if (t < off) {
      if (!u.spotted) return null;
      // Only the first strike is ranged on deck: after it, the decks were kept clear for fighters.
      const d = deckOf(u.from[0], t), group = u.type === 'zero' ? 0 : 1, i = Math.floor(f.rank * u.figures.length);
      const lx = ((i % 3) - 1) * 0.5, lz = group ? 0.6 - Math.floor(i / 3) * 0.72 : 2.6 - Math.floor(i / 3) * 0.72;
      const c = Math.cos(d.yaw), s = Math.sin(d.yaw);
      out[0] = d.x + lx * c + lz * s; out[1] = 1.32; out[2] = d.z - lx * s + lz * c; out[3] = d.yaw; out[4] = 0; out[5] = 0; out[6] = 0.3;
      return 'deck';
    }
    if (u.to && t > start(u.to, f) && t < f.falls) return null;
    const falling = t >= f.falls;
    if (falling && t > f.falls + FALL) return null;
    const at = falling ? f.falls : t;
    const p = flying(u, f, at, clock), q = flying(u, f, at - 0.12, clock);
    let vx = (p[0] - q[0]) / 0.12, vy = (p[1] - q[1]) / 0.12, vz = (p[2] - q[2]) / 0.12;
    const speed = Math.hypot(vx, vz);
    let yaw = speed > 0.05 ? Math.atan2(vx, vz) : f.phase;
    const r = flying(u, f, at - 0.4, clock), was = Math.atan2(q[0] - r[0], q[2] - r[2]);
    const bend = Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was));
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = yaw;
    out[4] = Math.max(-1.3, Math.min(0.5, Math.atan2(vy, speed + 0.6))); out[5] = Math.max(-0.9, Math.min(0.9, -bend * 1.6));
    out[6] = clamp(0.4 + (t - off) * 0.4);
    if (u.to) out[6] = Math.min(out[6], clamp(0.4 + (start(u.to, f) - t) * 0.4));
    if (!falling) return 'up';
    const s = (t - f.falls) / FALL, go = Math.min(speed, 6) * FALL * (s - s * s * 0.35);
    out[0] += Math.sin(yaw) * go; out[2] += Math.cos(yaw) * go;
    out[1] = Math.max(0, p[1] * (1 - s * s)); out[4] = -0.25 - s * 0.7; out[5] = f.jx * 5 * s; out[6] = 1;
    return 'falling';
  }

  // Bombs: one burst or splash for each plane that lived to drop. The last ones down are the hits.
  const bursts = [];
  for (const u of planes) if (u.dive) {
    const alive = u.figures.filter((f) => f.falls > diveStart(u, f) + DIVE);
    alive.forEach((f, i) => {
      const t = diveStart(u, f) + DIVE + 0.25, hit = alive.length - 1 - i;
      // Hits are spread through the second half of the attack rather than bunched at its end.
      const isHit = u.hits > 0 && hit % 2 === 0 && hit / 2 < u.hits;
      const [x, z] = shipAt(byId.get(u.dive[0]), t), a = f.phase, r = 2 + f.luck * 2.6;
      bursts.push({ t, hit: isHit, x: isHit ? x + f.jx : x + Math.cos(a) * r, z: isHit ? z + f.jz * 4 : z + Math.sin(a) * r, y: isHit ? 1.3 : 0, size: isHit ? 1.7 : 1.1, seed: f.phase });
    });
  }
  const deaths = [];
  for (const u of planes) for (const f of u.figures) if (f.falls < Infinity) deaths.push({ u, f, end: f.falls + FALL });

  return { ships, planes, byId, shipAt, shipPose, planeAt, bursts, deaths, FALL };
}
