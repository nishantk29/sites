// Which subway car runs on each line, and where each car of a drawn train sits. Pure: no DOM, no MapLibre, so Vitest
// covers it. The live feed never says which car a train is, so this is the usual assignment (checked 2026-12-22,
// sources in NOTES.md). Where a line runs more than one, `models` lists them and the first is the one drawn.
import { pointAt } from './motion.js';

const FT = 0.3048;
// ft: car length. doors: per side. ribbed: ridged steel sides. dark: black end.
export const MODELS = {
  R46: { ft: 75, doors: 4, ribbed: true },
  R62: { ft: 51, doors: 3, ribbed: true },
  R62A: { ft: 51, doors: 3, ribbed: true },
  R68: { ft: 75, doors: 4, ribbed: true },
  R68A: { ft: 75, doors: 4, ribbed: true },
  R142: { ft: 51, doors: 3 },
  R142A: { ft: 51, doors: 3 },
  R143: { ft: 60, doors: 4 },
  R160: { ft: 60, doors: 4 },
  R179: { ft: 60, doors: 4 },
  R188: { ft: 51, doors: 3 },
  R211: { ft: 60, doors: 4, wide: true, dark: true },
};

const fleet = (cars, ...models) => ({ cars, models });
// Cars per train is the usual length. 75 ft cars run 8 to a train where 60 ft cars run 10.
const FLEET = {
  1: fleet(10, 'R62A'), 2: fleet(10, 'R142'), 3: fleet(10, 'R62', 'R62A'), 4: fleet(10, 'R142A', 'R142'),
  5: fleet(10, 'R142'), 6: fleet(10, 'R62A', 'R62'), 7: fleet(11, 'R188'), GS: fleet(6, 'R62A'),
  A: fleet(10, 'R211', 'R179'), C: fleet(8, 'R179', 'R211'), E: fleet(10, 'R160'), H: fleet(5, 'R211'),
  B: fleet(8, 'R68', 'R68A', 'R211'), D: fleet(8, 'R68', 'R211'), F: fleet(10, 'R160'), M: fleet(8, 'R160', 'R179'),
  FS: fleet(2, 'R68'), G: fleet(5, 'R211'), J: fleet(8, 'R179', 'R160'), Z: fleet(8, 'R179', 'R160'), L: fleet(8, 'R143', 'R160'),
  N: fleet(8, 'R68', 'R68A', 'R46'), Q: fleet(8, 'R68', 'R68A', 'R46'), R: fleet(10, 'R160'), W: fleet(8, 'R68', 'R68A', 'R46'),
  SI: fleet(5, 'R211'),
};

/** The usual train on a route, or null: { cars, models, model, carM (metres), lengthM }. */
export function consistOf(route) {
  const f = FLEET[route] || FLEET[String(route).replace(/X$/, '')];
  if (!f) return null;
  const carM = MODELS[f.models[0]].ft * FT;
  return { ...f, model: f.models[0], carM, lengthM: carM * f.cars };
}

/** pointAt, but past either end of the plan the track runs straight on, so no car piles up on another. */
export function alongPlan(plan, s) {
  const end = plan.at[plan.at.length - 1];
  const over = s < 0 ? s : s > end ? s - end : 0;
  const p = pointAt(plan, s - over);
  if (!over) return p;
  const a = (p.bearing * Math.PI) / 180;
  return { lon: p.lon + (Math.sin(a) * over) / 84300, lat: p.lat + (Math.cos(a) * over) / 111320, bearing: p.bearing };
}

/**
 * The ends of each car of a train whose middle is s metres along its plan, front car first: [[front, back], ...] as
 * points. gapM is the space left between cars.
 */
export function carSpans(plan, s, consist, gapM = 1) {
  const front = s + consist.lengthM / 2;
  return Array.from({ length: consist.cars }, (_, i) => {
    const a = front - i * consist.carM;
    return [alongPlan(plan, a - gapM / 2), alongPlan(plan, a - consist.carM + gapM / 2)];
  });
}

/** A side view of one car as SVG, 1 unit to a foot, so the three car lengths and door counts show. Front at the right. */
export function carSvg(model) {
  const m = MODELS[model];
  if (!m) return '';
  const x = 1, w = m.ft, doorW = m.wide ? 6 : 4.5;
  const part = w / m.doors;
  let body = `<rect class="car-body" x="${x}" y="2" width="${w}" height="13" rx="1.5"/>`;
  if (m.ribbed) body += [11.5, 13].map((y) => `<path class="car-rib" d="M${x + 1} ${y}h${w - 2}"/>`).join('');
  for (let i = 0; i < m.doors; i++) {
    const cx = x + part * (i + 0.5);
    body += `<path class="car-door" d="M${cx - doorW / 2} 15V4h${doorW}v11M${cx} 4v11"/><rect class="car-glass" x="${cx - doorW / 2 + 0.7}" y="5" width="${doorW - 1.4}" height="4"/>`;
    const left = x + part * i + 1.5, width = part / 2 - doorW / 2 - 2.5;
    if (width > 1) body += `<rect class="car-glass" x="${left}" y="5" width="${width}" height="4.5"/><rect class="car-glass" x="${x + part * (i + 1) - 1.5 - width}" y="5" width="${width}" height="4.5"/>`;
  }
  if (m.dark) body += `<path class="car-end" d="M${x + w - 3} 2h1.5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-1.5z"/>`;
  const wheels = [0.12, 0.24, 0.76, 0.88].map((f) => `<circle class="car-wheel" cx="${x + w * f}" cy="16.5" r="1.8"/>`).join('');
  return `<svg class="car-side" viewBox="0 0 77 19" role="img" aria-label="Side view of an ${model} car">${wheels}${body}</svg>`;
}
