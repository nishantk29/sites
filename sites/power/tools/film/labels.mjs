// Where each label hangs, ten times a second, from the same cameras as the film. Writes labels.json beside the films.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { camera, LABELS, STEP, DUR } from './src/shots.js';
const here = path.dirname(fileURLToPath(import.meta.url)), ASP = { wide: 16 / 9, tall: 4 / 5 };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
function project(p, t, view) { const c = camera(t, view), f = norm(sub(c.tgt, c.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), d = sub(p, c.eye), z = dot(d, f), k = Math.tan(c.fov * Math.PI / 360) * z; return [0.5 + dot(d, r) / (k * ASP[view]) / 2, 0.5 - dot(d, u) / k / 2]; }
const out = {};
for (const view of ['wide', 'tall']) { out[view] = []; LABELS.forEach((set, i) => { for (const [name, p, only] of set) { if (only && only !== view) continue; const t0 = i * STEP + (i ? 1.1 : 0.3), t1 = Math.min(DUR, (i + 1) * STEP - (i === 0 ? 1.2 : i === 5 ? 0 : 0.3)), at = []; for (let k = 0; t0 + k / 10 <= t1 + 1e-6; k++) at.push(...project(p, t0 + k / 10, view).map((v) => Math.round(v * 1000))); out[view].push({ name, t0, at }); } }); }
const file = path.join(here, '../../public/how/gas-simple-cycle/film/labels.json'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out) + '\n'); console.log(file, fs.statSync(file).size);
for (const v of ['wide', 'tall']) for (const l of out[v]) console.log(v, l.name.padEnd(14), l.t0, l.at.slice(0, 2), l.at.slice(-2));
