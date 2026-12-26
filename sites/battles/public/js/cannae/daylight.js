// The light of one summer day on the plain by the Aufidus: morning while the lines are drawn up, a white noon with dust, a low
// gold sun at the end. The blues are the glass of a Roman fountain wall. Colours are light, not paint.
const { hypot, min, max } = Math, unit = (v) => { const l = hypot(...v); return v.map((x) => x / l); }, mix = (a, b, u) => a + (b - a) * u, blend = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u)) : mix(a, b, u));
export const SKIES = {
  morning: { uZen: [0.030, 0.140, 0.420], uMid: [0.090, 0.370, 0.640], uHor: [0.780, 0.800, 0.700], uFar: [0.660, 0.700, 0.700], uAmb: [0.50, 0.52, 0.64], uKey: [0.80, 0.69, 0.50], uClear: 330, uDust: 0 },
  noon: { uZen: [0.035, 0.190, 0.480], uMid: [0.130, 0.460, 0.690], uHor: [0.840, 0.820, 0.690], uFar: [0.760, 0.720, 0.610], uAmb: [0.52, 0.52, 0.60], uKey: [0.84, 0.76, 0.58], uClear: 260, uDust: 0 },
  dusty: { uZen: [0.080, 0.220, 0.430], uMid: [0.380, 0.500, 0.560], uHor: [0.880, 0.730, 0.500], uFar: [0.800, 0.630, 0.420], uAmb: [0.52, 0.47, 0.50], uKey: [0.84, 0.68, 0.46], uClear: 90, uDust: 0.55 },
  evening: { uZen: [0.050, 0.080, 0.270], uMid: [0.300, 0.250, 0.430], uHor: [0.960, 0.560, 0.300], uFar: [0.720, 0.450, 0.360], uAmb: [0.42, 0.37, 0.52], uKey: [0.90, 0.56, 0.31], uClear: 210, uDust: 0 },
};
/** Everything the paint needs to know about the light at a moment of a picture. `disc` is where the sun is drawn, if it stands behind what it should light. */
export function lightAt(stage, t) {
  const s = stage.light(t), a = SKIES[s.sky], b = SKIES[s.to ?? s.sky], u = min(1, max(0, s.by ?? 0)), out = {}; for (const n in a) out[n] = blend(a[n], b[n], u);
  out.uSun = unit(s.sun); out.uDisc = unit(s.disc ?? s.sun); if (s.dust !== undefined) out.uDust = s.dust; if (s.clear) out.uClear = s.clear; out.wind = stage.wind ?? [0.3, 0.05]; return out;
}
