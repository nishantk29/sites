// Who stands where and what he is doing, at any moment of the battle. Everything a man does comes from his unit's own
// keys in battle.js: how fast it moves, how wild it is, how fast it is losing men, and the moment he himself falls.
// The picture depends only on the battle's time (t) and the idle clock, so the slider can jump anywhere.
import { place, poseAt } from '../engine/timeline.js';
import { DO, stepTable, stepsAt } from './limbs.js';
import { P } from './folk.js';
import { chance, clamp, ease } from './stones.js';

const TAU = Math.PI * 2, MOUNTED = { horse: 1, numidian: 1 }, LIGHT = { light: 1 };
const REDS = [P.red, P.crimson, [0.76, 0.27, 0.16]], PURPLES = [P.purple, [0.44, 0.16, 0.42], [0.62, 0.22, 0.5]], TEALS = [P.teal, P.sea, [0.16, 0.6, 0.56]];
const COATS = [P.bay, P.brown, [0.69, 0.44, 0.25], P.grey, P.ink, P.sand], PLAID = [P.ochre, [0.71, 0.33, 0.23], [0.31, 0.5, 0.42], P.cream];
// The skirmishers trade javelins and sling stones; the legions throw their heavy javelins as the lines close.
export const VOLLEYS = { skirmish: [14, 25], pila: [28, 31.5] };
const pick = (list, n) => list[Math.floor(n * list.length) % list.length];
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** What one man does. frontness: 1 in the rank that meets the enemy, 0 at the back. rim: 0 at the edge of his unit. */
export function doing(unit, t, { speed, wild, press, frontness, rim }) {
  const moving = speed > 0.12, id = unit.id;
  if (MOUNTED[unit.kind]) return DO.beast;
  if (unit.kind === 'light') {
    if (t >= VOLLEYS.skirmish[0] && t < VOLLEYS.skirmish[1] && speed < 0.6) return DO.throw;
    return moving ? (unit.side === 'rome' && t > 25 ? DO.flee : DO.march) : DO.stand;
  }
  if (id === 'legions') {
    if (t >= VOLLEYS.pila[0] && t < VOLLEYS.pila[1] && frontness > 0.72) return DO.throw;
    if (t >= VOLLEYS.pila[1]) {
      if (wild > 0.3 && rim < 0.22) return DO.fight; // ringed: the outside of the crowd fights on every side
      if (frontness > 0.8) return DO.fight;
      if (frontness > 0.45 || wild > 0.3) return DO.push;
    }
    return moving ? DO.march : DO.stand;
  }
  // Hannibal's foot fight when their line is losing men or the enemy is on them: the centre from the clash, the Africans once they have turned in.
  const met = id === 'centre' ? t >= VOLLEYS.pila[1] - 0.5 : t >= 57;
  if (met) return frontness > 0.45 ? DO.fight : DO.push;
  return moving ? DO.march : press > 0.3 ? DO.push : DO.stand;
}

export function makeHost(army, cast) {
  const tables = army.map((u) => stepTable(poseAt, u.keys, 100)), at = [0, 0], st = { beat: 0, speed: 0 };
  const looks = army.map((u) => u.figures.map((f, i) => {
    const mounted = MOUNTED[u.kind], rome = u.side === 'rome';
    let kind, a, b;
    if (u.kind === 'legion') { kind = i % 17 === 8 ? 'signifer' : 'legion'; a = pick(REDS, f.luck); b = chance(i, 3) < 0.4 ? P.gold : P.steel; }
    else if (u.kind === 'light') { kind = rome ? 'velite' : 'slinger'; a = rome ? pick(REDS, f.luck) : pick(TEALS, f.luck); b = P.cream; }
    else if (u.kind === 'gaul') { kind = Math.floor(f.u * 10) % 2 ? 'gaul' : 'spaniard'; a = pick(PURPLES, f.luck); b = pick(PLAID, chance(i, 5)); } // the companies alternate
    else if (u.kind === 'african') { kind = 'african'; a = pick(TEALS, f.luck); b = P.steel; }
    else { kind = u.kind === 'numidian' ? 'numidian' : rome ? 'romanHorse' : 'heavyHorse'; a = rome ? pick(REDS, f.luck) : pick(TEALS, f.luck); b = u.kind === 'numidian' ? pick([P.sand, P.hide, P.grey, P.cream], chance(i, 7)) : pick(COATS, chance(i, 7)); }
    return { kind, a, b, size: (mounted ? 1.9 : 1.72) * (0.93 + 0.14 * chance(i, 9)), way: f.luck > 0.5 ? 1 : -1, own: chance(i, 11) };
  }));
  const state = army.map(() => ({ x: 0, z: 0, speed: 0, heading: 0, press: 0, wild: 0, w: 0, d: 0, a: 0, b: 0 }));

  function people(t, clock) {
    army.forEach((unit, ui) => {
      const pose = poseAt(unit.keys, t), ahead = poseAt(unit.keys, t + 0.25), behind = poseAt(unit.keys, t - 0.25), mounted = MOUNTED[unit.kind], rome = unit.side === 'rome';
      stepsAt(tables[ui], t, st);
      const speed = Math.hypot(ahead.x - behind.x, ahead.z - behind.z) / 0.5, going = Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
      // A unit that is losing men is in the press: its ranks go ragged and it heaves against the line in front.
      const press = clamp((poseAt(unit.keys, t - 1).alive - pose.alive) * 60), stride = clamp(Math.sqrt(Math.max(0, speed - 0.04) / 0.9));
      Object.assign(state[ui], pose, { speed, press, heading: going });
      unit.figures.forEach((f, fi) => {
        const look = looks[ui][fi], fallen = t >= f.falls;
        if (fallen && look.lies) { // a man who is down is worked out once: he does not move again
          const down = ease((t - f.falls) / 1.1), l = look.lies;
          cast.put(look.kind, l[0], 0, l[1], l[2] + look.way * 0.5 * down, look.size, mounted ? DO.beast : DO.dead, f.phase, 0, look.a, look.way * 1.5 * down, look.b, look.own);
          return;
        }
        const p = fallen ? poseAt(unit.keys, f.falls) : pose, wild = p.wild;
        const loose = 0.3 + wild * 2.2 + (fallen ? 0 : press * 0.5);
        place(p, f.u, f.v, at);
        let x = at[0] + f.jx * loose, z = at[1] + f.jz * loose;
        const front = (rome ? 0 : Math.PI) - (p.a * Math.PI) / 180, frontness = rome ? f.v : 1 - f.v, rim = Math.min(f.u, 1 - f.u, f.v, 1 - f.v) * 2;
        // Horsemen and light troops face the way they go; the lines face the enemy. A ringed crowd faces outwards.
        let turn = front + f.jx * wild * (mounted ? 1.6 : 0.9);
        if ((mounted || LIGHT[unit.kind]) && !fallen) turn = turnTo(turn, going, ease((speed - 0.25) / 0.5));
        if (unit.id === 'legions' && wild > 0.3) turn = turnTo(turn, Math.atan2(at[0] - p.x, at[1] - p.z), ease((wild - 0.3) / 0.4) * (rim < 0.5 ? 1 : 0.4));
        if (fallen) {
          const down = ease((t - f.falls) / 1.1); look.lies = [x, z, turn];
          cast.put(look.kind, x, 0, z, turn + look.way * 0.5 * down, look.size, mounted ? DO.beast : DO.dead, f.phase, 0, look.a, look.way * 1.5 * down, look.b, look.own);
          return;
        }
        const what = doing(unit, t, { speed, wild, press, frontness, rim });
        let beat = st.beat * (0.94 + f.luck * 0.12) + f.phase, g = stride;
        if (what === DO.fight || what === DO.push) { beat = clock * (2.3 + f.luck * 1.4) + f.phase; g = 0; const heave = Math.max(0, Math.sin(clock * 1.7 + f.phase)) ** 2 * 0.35; x += Math.sin(turn) * heave; z += Math.cos(turn) * heave; }
        if (what === DO.throw) { beat = (clock * 0.42 + f.luck) * TAU; g = 0; }
        if (mounted && wild > 0.2 && speed < 1.2) { // horses in a fight will not stand: they wheel and stamp
          g = Math.max(g, 0.55 * wild); beat += clock * 5; turn += Math.sin(clock * 0.8 + f.phase) * 0.7 * wild;
          x += Math.sin(clock * 1.1 + f.phase) * wild * 0.8; z += Math.cos(clock * 0.9 + f.phase * 2) * wild * 0.8;
        }
        cast.put(look.kind, x, 0, z, turn, look.size, what, beat, g, look.a, 0, look.b, look.own);
      });
    });
    return state;
  }
  return { people, state };
}

/** Places where the floor is trodden bare, for the drawing program: [x, z, reach, how much] each. Worked out from the units' own keys. */
export function worn(army, t, out) {
  out.fill(0); let n = 0; const add = (x, z, r, k) => { if (k > 0.01 && n < 14) { out.set([x, z, r, k], n * 4); n++; } };
  const by = Object.fromEntries(army.map((u) => [u.id, u])), pose = (id, at = t) => poseAt(by[id].keys, Math.max(0, at)), dead = (id) => 1 - pose(id).alive;
  const legions = pose('legions'), centre = pose('centre');
  add(0, 2, 30, ease((t - 15) / 9) * 0.3); // the strip the skirmishers fought over
  for (const s of [-1, 0, 1]) add(s * 15, (legions.z + legions.d / 2 + centre.z - centre.d / 2) / 2 - (s ? 0 : legions.b), 13, ease((t - 30) / 8) * 0.75); // where the lines meet
  add(legions.x, legions.z, 9 + 14 * dead('legions'), dead('legions') * 1.25); // where the legions die
  add(-41, -7, 11, ease((t - 19) / 6) * 0.75); add(43, -4, 11, ease((t - 27) / 10) * 0.6); // the two fights of horse
  for (const id of ['heavyHorse', 'numidians', 'alliedHorse', 'africaWest', 'africaEast']) for (const ago of [0, 5]) { const p = pose(id, t - ago), far = Math.hypot(p.x - pose(id, 0).x, p.z - pose(id, 0).z); if (n < 14) add(p.x, p.z, Math.max(p.w, p.d) * 0.5, clamp(far / 12) * (ago ? 0.25 : 0.4)); }
  return out;
}
