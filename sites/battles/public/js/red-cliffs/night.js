// The light of each picture: the moonlit river of the first weeks, the black night of the attack as the fire takes hold of the
// sky, and the cold first light on the marsh. Colours are light, not paint: they multiply what the carving is painted with.
const { hypot, min, max } = Math, unit = (v) => { const l = hypot(...v); return v.map((x) => x / l); }, mix = (a, b, u) => a + (b - a) * u, blend = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u)) : mix(a, b, u));
export const SKIES = {
  moon: { uZen: [0.012, 0.015, 0.034], uMid: [0.026, 0.036, 0.074], uHor: [0.060, 0.074, 0.118], uFar: [0.050, 0.060, 0.096], uAmb: [0.17, 0.19, 0.29], uKey: [0.50, 0.54, 0.68], uMoonCol: [0.93, 0.90, 0.80], uMist: 0.0, uDay: 0, uClear: 90, blaze: [0, 5] },
  dark: { uZen: [0.012, 0.011, 0.020], uMid: [0.026, 0.024, 0.042], uHor: [0.058, 0.046, 0.062], uFar: [0.044, 0.036, 0.048], uAmb: [0.17, 0.16, 0.22], uKey: [0.38, 0.38, 0.46], uMoonCol: [0.88, 0.80, 0.66], uMist: 0.0, uDay: 0, uClear: 90, blaze: [0, 4] },
  fire: { uZen: [0.024, 0.011, 0.014], uMid: [0.070, 0.022, 0.020], uHor: [0.150, 0.044, 0.026], uFar: [0.115, 0.036, 0.024], uAmb: [0.22, 0.13, 0.13], uKey: [0.58, 0.30, 0.17], uMoonCol: [0.88, 0.56, 0.34], uMist: 0.0, uDay: 0, uClear: 80, blaze: [1, 3] },
  grey: { uZen: [0.070, 0.080, 0.120], uMid: [0.165, 0.150, 0.185], uHor: [0.60, 0.34, 0.22], uFar: [0.235, 0.190, 0.205], uAmb: [0.40, 0.38, 0.45], uKey: [0.92, 0.60, 0.40], uMoonCol: [0.86, 0.80, 0.72], uMist: 0.5, uDay: 0.55, uClear: 34, blaze: [0, 4] },
};
// The wind of the attack came from the south-east. A picture says which way that is in its own frame; the usual winter wind is the opposite.
/** Everything the paint needs to know about the light at a moment of a picture. */
export function nightAt(stage, t, mode) {
  const s = stage.light(t, mode), a = SKIES[s.sky], b = SKIES[s.to ?? s.sky], u = min(1, max(0, s.by ?? 0)), out = {}; for (const n in a) out[n] = blend(a[n], b[n], u);
  out.uMoon = unit(s.moon ?? [0.4, 0.5, -1]); out.uSun = unit(s.key ?? s.moon ?? [0.4, 0.6, -0.4]); out.uBlaze = [...(s.toward ?? [0, -1]), s.blaze ?? out.blaze[0], out.blaze[1]]; if (s.mist !== undefined) out.uMist = s.mist; if (s.clear) out.uClear = s.clear; out.wind = mode === 'wind' && stage.wind ? stage.wind.map((v) => -v) : stage.wind ?? [0.3, -0.6];
  return out;
}
