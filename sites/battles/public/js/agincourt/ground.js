// What the field remembers. It starts the day dark with rain, furrows and puddles unbroken, and turns to mud where men and
// horses have been: a small map holds the first moment each patch was trodden and how heavily, so the mud spreads with the
// clock (and draws back when the slider does). tempera.js paints the field from it.
import { poseAt, rng } from '../engine/timeline.js';
import { PICTURE, woodEdge } from './country.js';
import { read, standing } from './moves.js';

const GRAIN = 1.5, WIDE = PICTURE.x * 2 * GRAIN, TALL = (PICTURE.foot - PICTURE.hinge) * GRAIN;

export function trodden(army, tables, duration) {
  const first = new Float32Array(WIDE * TALL).fill(Infinity), weight = new Float32Array(WIDE * TALL);
  army.forEach((u, i) => {
    const reach = u.kind === 'knight' || u.kind === 'rider' ? 2 : 1;
    for (let t = u.from ?? 0; t <= duration; t += 0.5) {
      const pose = poseAt(u.keys, t);
      if (read(tables[i].speed, t) < 0.15 && !(pose.wild > 0.25 && pose.z > -20 && u.kind !== 'servant')) continue;
      for (const f of u.figures) {
        if (t > f.falls) continue;
        const [x, z] = standing(pose, f, u.kind), cx = Math.round((x + PICTURE.x) * GRAIN), cz = Math.round((z - PICTURE.hinge) * GRAIN);
        for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) {
          const px = cx + a, pz = cz + b, k = pz * WIDE + px;
          if (px < 0 || pz < 0 || px >= WIDE || pz >= TALL) continue;
          if (t < first[k]) first[k] = t;
          weight[k] += reach;
        }
      }
    }
  });
  // Soften both maps: trodden ground has no straight edges, though the men who trod it stood in ranks.
  // For the first moment, only near neighbours in time count, or a later crossing would hold back an early one.
  const soft = (src, early) => {
    const out = new Float32Array(src.length), R = [-3, -1, 0, 1, 3], near = [];
    for (let z = 0; z < TALL; z++) for (let x = 0; x < WIDE; x++) {
      near.length = 0; let least = Infinity, sum = 0, n = 0;
      for (const b of R) for (const a of R) { const px = x + a, pz = z + b; if (px < 0 || pz < 0 || px >= WIDE || pz >= TALL) continue; const v = src[pz * WIDE + px]; near.push(v); if (v < least) least = v; }
      for (const v of near) if (!early || v < least + 6) { sum += v; n++; }
      out[z * WIDE + x] = least === Infinity ? Infinity : sum / n;
    }
    return out;
  };
  const when = soft(first, true), heavy = soft(weight);
  // Ground nobody reached borrows its neighbour's moment, so that the edge of the mud is drawn by its weight alone.
  for (let pass = 0; pass < 5; pass++) { const now = when.slice(); for (let k = WIDE; k < when.length - WIDE; k++) if (now[k] === Infinity) when[k] = Math.min(now[k - 1], now[k + 1], now[k - WIDE], now[k + WIDE]); }
  const edge = (k) => Math.min(1, Math.max(0, (Math.floor(k / WIDE) / GRAIN - 3) / 34)) ** 1.5; // lighter towards the far end of the page, where the French only stood
  const map = new Uint8Array(WIDE * TALL * 2);
  for (let k = 0; k < WIDE * TALL; k++) { map[k * 2] = when[k] === Infinity ? 255 : Math.round((when[k] / duration) * 254); map[k * 2 + 1] = Math.round(255 * (1 - Math.exp(-(heavy[k] / 12) * edge(k)))); }
  return { map, wide: WIDE, tall: TALL };
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Standing water: long puddles down the furrows that were always there (white), and small ones that only fill once feet
// have broken the ground (grey).
export function paintWater(scale) {
  const c = canvas(PICTURE.x * 2 * scale, (PICTURE.foot - PICTURE.hinge) * scale), g = c.getContext('2d'), rand = rng(88);
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(scale, 0, 0, scale, PICTURE.x * scale, -PICTURE.hinge * scale);
  // Each pool is laid in rings, deeper towards the middle, so its edge is a slope the shader can cut cleanly at any size.
  const pool = (x, z, r, long, tone) => { for (let ring = 0; ring < 6; ring++) { const k = 1.35 - ring * 0.17; g.fillStyle = `rgba(${tone},${tone},${tone},.34)`; g.beginPath(); for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, q = k * (0.85 + 0.2 * Math.sin(a * 3 + x) * Math.cos(a * 2 + z)); g.lineTo(x + Math.cos(a) * r * q, z + Math.sin(a) * r * long * q); } g.fill(); } };
  for (let i = 0; i < 900; i++) { const z = -32 + rand() * 66, x = (rand() - 0.5) * 84; if (Math.abs(x) < woodEdge(z, x < 0 ? 0 : 1) - 2) pool(x, z, 0.18 + rand() * 0.34, 0.7 + rand() * 0.6, 118); }
  for (let i = 0; i < 170; i++) { const z = -30 + rand() * 62, x = Math.round(((rand() + rand() - 1) * 40) / 1.5) * 1.5 + 0.1; pool(x, z, 0.16 + rand() * 0.34, 3 + rand() * 6, 255); }
  for (let i = 0; i < 26; i++) { const z = 36 + rand() * 24, x = (rand() - 0.5) * 70; pool(x, z, 0.4 + rand() * 0.7, 0.7, 255); }
  return c;
}

// Churned mud, painted once as a tile: dabs, boot and hoof prints, slots of water. It repeats every MUD units.
const MUD = 15;
export function paintMud(size) {
  const c = canvas(size, size), g = c.getContext('2d'), rand = rng(1415), s = size / MUD;
  g.fillStyle = '#77542f'; g.fillRect(0, 0, size, size); g.scale(s, s); g.lineCap = 'round';
  // Each mark is painted again across the edges, so the tile has no seam.
  const mark = (r, draw) => { const x = rand() * MUD, z = rand() * MUD, turn = rand() * 6.28; for (const dx of [0, -MUD, MUD]) for (const dz of [0, -MUD, MUD]) { if (x + dx < -r || x + dx > MUD + r || z + dz < -r || z + dz > MUD + r) continue; g.save(); g.translate(x + dx, z + dz); g.rotate(turn); draw(); g.restore(); } };
  const blob = (rx, rz, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, rx, rz, 0, 0, 6.3); g.fill(); };
  for (let i = 0; i < 260; i++) { const r = 0.3 + rand() * 0.9, col = ['rgba(62,40,24,.34)', 'rgba(140,101,60,.4)', 'rgba(88,60,36,.4)'][i % 3]; mark(1.3, () => blob(r, r * 0.55, col)); }
  for (let i = 0; i < 230; i++) mark(0.6, () => { blob(0.34, 0.16, 'rgba(46,28,18,.72)'); g.strokeStyle = 'rgba(205,165,108,.7)'; g.lineWidth = 0.06; g.beginPath(); g.ellipse(0, 0.03, 0.37, 0.19, 0, 0.2, 2.9); g.stroke(); });
  for (let i = 0; i < 70; i++) mark(0.6, () => { g.strokeStyle = 'rgba(42,26,18,.75)'; g.lineWidth = 0.12; g.beginPath(); g.arc(0, 0, 0.24, 0.5, 5.2); g.stroke(); });
  for (let i = 0; i < 260; i++) { const l = 0.2 + rand() * 0.5; mark(0.7, () => { g.strokeStyle = i % 3 ? 'rgba(48,30,20,.6)' : 'rgba(214,176,118,.55)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, 0.12, l, 0); g.stroke(); }); }
  return c;
}

// The villages' names, lying on the ground for the reader who has drawn back to see the whole field.
const NAMES = [['Azincourt', -57, 11, 5], ['Tramecourt', 57, 19, 5], ['Maisoncelle', -27, 72, 5]]; // x, z, how tall
export const NAMED = { x: 74, hinge: -64, foot: 80 };
export function paintNames(scale, font) {
  const c = canvas(NAMED.x * 2 * scale, (NAMED.foot - NAMED.hinge) * scale), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, x, z, tall] of NAMES) { g.font = `700 ${tall * scale}px ${font}`; g.fillText(text, (x + NAMED.x) * scale, (z - NAMED.hinge) * scale); }
  return c;
}
