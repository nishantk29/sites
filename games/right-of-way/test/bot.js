// A simple driver for the tests and the browser check: pick the emptiest nearby lane, hold it, brake when boxed in.
import { LANES, CAR } from '../public/js/core/rules.js';

export function drive(road, state) {
  const gapIn = (d, from = -6) => Math.min(400, ...state.traffic.filter((c) => Math.abs(c.d - d) < 2.4 && c.s - state.s > from).map((c) => c.s - state.s));
  const here = LANES.reduce((a, b) => (Math.abs(b - state.d) < Math.abs(a - state.d) ? b : a));
  const near = LANES.filter((d) => Math.abs(d - here) < 4);
  const best = near.reduce((a, b) => (gapIn(b) > gapIn(a) + 8 ? b : a), here);
  const most = Math.max(0.11, Math.min(0.38, 4.2 / (state.v + 1)));
  const want = Math.atan((best - state.d) / Math.max(18, state.v)) + road.bend(state.s) * state.v * 0.45;
  const ahead = gapIn(state.d, 0) - CAR.long;
  return { steer: Math.max(-1, Math.min(1, want / most)), brake: ahead < state.v * 0.55, gas: true };
}
