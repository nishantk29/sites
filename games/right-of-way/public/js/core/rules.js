// The rules of the drive, one sixtieth of a second at a time. No drawing, sound or clock: the same start and the same
// input always give the same drive, which is what the tests rely on. RULES.md says the same things in words.
export const STEP = 1 / 60;
export const LANES = [-7.2, -3.6, 0, 3.6, 7.2];
export const EDGE = 8.5;          // how far the middle of your car can go from the middle of the road
export const TOP = 33.4;          // 120 km/h
export const CAR = { long: 4.6, wide: 1.95 };
const TRAFFIC = 26, BEHIND = 90, AHEAD = 520;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A small repeatable random number, so traffic is the same for the same seed.
function dice(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function newCar(state, s) {
  const k = state.seed + state.spawned++ * 4, lane = Math.floor(dice(k) * LANES.length);
  return { s, d: LANES[lane], lane, v: 0, want: 17 + dice(k + 1) * 9, paint: Math.floor(dice(k + 2) * 6) };
}

export function begin(road, { seed = 7, from = 12 } = {}) {
  const state = { s: from, d: LANES[2], psi: 0, v: 0, t: 0, bumps: 0, top: 0, done: false, touching: false, rest: 0, seed, spawned: 0, traffic: [] };
  for (let i = 0; i < TRAFFIC; i++) {
    const car = newCar(state, from + 48 + (i * (AHEAD - 60)) / TRAFFIC + dice(seed + i) * 12);
    car.v = car.want;
    state.traffic.push(car);
  }
  return state;
}

// The nearest thing in the same lane ahead of a car: the gap to it and its speed.
function ahead(state, car) {
  let gap = 1e9, v = 0;
  const look = (s, d, speed) => {
    const g = s - car.s;
    if (g > 0 && g < gap && Math.abs(d - car.d) < 2.4) { gap = g; v = speed; }
  };
  for (const o of state.traffic) if (o !== car) look(o.s, o.d, o.v);
  look(state.s, state.d, state.v * Math.cos(state.psi));
  return { gap, v };
}

function moveTraffic(state) {
  for (const car of state.traffic) {
    const { gap, v } = ahead(state, car), room = gap - CAR.long - 4;
    const aim = room < car.v * 1.2 ? Math.min(car.want, Math.max(0, v + room * 0.4)) : car.want;
    car.v += clamp(aim - car.v, -9 * STEP, 2.5 * STEP);
    car.v = Math.max(0, car.v);
    car.s += car.v * STEP;
    // A car left far behind comes back far ahead, out of sight, as a different one.
    if (car.s < state.s - BEHIND) Object.assign(car, newCar(state, state.s + AHEAD - 60 + dice(state.seed + state.spawned) * 60), { v: 19 });
  }
}

function bumpInto(state) {
  let hit = false;
  for (const car of state.traffic) {
    const gap = car.s - state.s, side = state.d - car.d;
    if (Math.abs(gap) >= CAR.long || Math.abs(side) >= CAR.wide) continue;
    hit = true;
    if (CAR.wide - Math.abs(side) < CAR.long - Math.abs(gap) && Math.abs(side) > 1) {
      // Side by side: you are pushed apart.
      state.d = clamp(car.d + Math.sign(side) * CAR.wide, -EDGE, EDGE);
      state.psi *= -0.3;
      state.v *= 0.985;
    } else if (gap > 0) {
      state.s = car.s - CAR.long;
      state.v = Math.min(state.v, car.v * 0.8);
      car.v = Math.min(car.want, car.v + 2);
    } else {
      car.s = state.s - CAR.long;
      car.v = Math.min(car.v, state.v * 0.8);
    }
  }
  return hit;
}

// input: steer from -1 (left) to 1 (right); gas and brake true or false.
export function step(road, state, input) {
  if (state.done) return state;
  state.t += STEP;
  const steer = clamp(input.steer || 0, -1, 1);
  const push = input.brake ? -13 : input.gas ? 6 * (1 - state.v / TOP) + 0.4 : -1.6;
  state.v = clamp(state.v + push * STEP, 0, TOP);
  // The faster you go, the smaller the angle the car will take, so the steering feels weighted.
  const most = clamp(4.2 / (state.v + 1), 0.11, 0.38);
  state.psi += (steer * most - state.psi) * Math.min(1, STEP * 6);
  state.s += state.v * Math.cos(state.psi) * STEP;
  // On a bend the car runs a little wide unless you hold it in.
  state.d += (state.v * Math.sin(state.psi) - road.bend(state.s) * state.v * state.v * 0.45) * STEP;
  let touch = false;
  if (Math.abs(state.d) > EDGE) {
    state.d = Math.sign(state.d) * EDGE;
    state.psi = 0;
    state.v = Math.max(0, state.v - 7 * STEP);
    touch = true;
  }
  moveTraffic(state);
  if (bumpInto(state)) touch = true;
  // One bump is one touch, however long you lean on it.
  state.rest = touch ? 0.6 : Math.max(0, state.rest - STEP);
  if (touch && !state.touching) state.bumps++;
  state.touching = state.rest > 0;
  state.top = Math.max(state.top, state.v);
  if (state.s >= road.length) { state.s = road.length; state.done = true; }
  return state;
}

export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
