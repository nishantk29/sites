// Which LIRR model a car number belongs to. The LIRR live feed gives one number per train (vehicle label);
// the subway, Metro-North and PATH feeds give none, so those can only ever show a line's usual model.
// Number ranges: en.wikipedia.org/wiki/Long_Island_Rail_Road_rolling_stock, checked 2026-12-24.
const RANGES = [
  [400, 423, 'DE30AC', 'diesel locomotive'],
  [500, 522, 'DM30AC', 'diesel and electric locomotive'],
  [4001, 4134, 'C3', 'double-deck coach'],
  [5001, 5023, 'C3', 'double-deck coach'],
  [7001, 7836, 'M7', 'electric car'],
  [9001, 9202, 'M9', 'electric car'],
  [9771, 9946, 'M3', 'electric car'],
];

export function lirrModel(label) {
  if (!/^\d+$/.test(String(label))) return null;
  const n = Number(label);
  const hit = RANGES.find(([a, b]) => n >= a && n <= b);
  return hit ? { number: n, model: hit[2], kind: hit[3] } : null;
}
