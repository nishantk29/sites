// Breakeven formulas, kept free of the page so tests can check them against hand-worked examples.
// Every function returns null when an input is missing, so the page can say "not found" instead of showing NaN.
const ok = (...xs) => xs.every((x) => typeof x === 'number' && Number.isFinite(x));

// Capital recovery factor: r(1+r)^n / ((1+r)^n - 1). With a zero rate it is 1/n.
export function crf(r, n) {
  if (!ok(r, n) || n <= 0 || r < 0) return null;
  if (r === 0) return 1 / n;
  const g = (1 + r) ** n;
  return (r * g) / (g - 1);
}

// Revenue a plant must earn each year, $/kW-year: CRF x overnight capital cost + fixed O&M.
export function revenueRequirement({ capex, fom, r, n }) {
  const f = crf(r, n);
  return ok(capex, fom) && f !== null ? f * capex + fom : null;
}

// Levelized cost, $/MWh: revenue requirement / (8.76 x capacity factor) + variable O&M + heat rate x gas price.
// heatRate is in MMBtu/MWh and gas in $/MMBtu; plants that burn nothing pass heatRate 0 (or leave gas out).
export function breakeven({ capex, fom, vom, heatRate = 0, gas = 0, cf, r, n }) {
  const rr = revenueRequirement({ capex, fom, r, n });
  if (rr === null || !ok(vom, heatRate, gas, cf) || cf <= 0) return null;
  return rr / (8.76 * cf) + vom + heatRate * gas;
}

// The same breakeven split into its four parts, each in $/MWh: paying back the build cost, fixed O&M, variable O&M and fuel.
// The parts add up to breakeven(). Charts stack them one at a time.
export function breakevenParts({ capex, fom, vom, heatRate = 0, gas = 0, cf, r, n }) {
  const f = crf(r, n);
  if (f === null || !ok(capex, fom, vom, heatRate, gas, cf) || cf <= 0) return null;
  const hours = 8.76 * cf;
  return { capital: (f * capex) / hours, fixed: fom / hours, variable: vom, fuel: heatRate * gas };
}

// Gross CONE in $/MW-day on a nameplate (ICAP) basis: revenue requirement $/kW-year x 1000 / 365.
export const grossConePerMwDay = (rr) => (ok(rr) ? (rr * 1000) / 365 : null);

export const midpoint = (lo, hi) => (ok(lo, hi) ? (lo + hi) / 2 : null);
