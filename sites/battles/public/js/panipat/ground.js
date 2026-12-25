// The page the battle is painted on: burnished buff paper, a picture inside ruled lines, and the ground of the
// plain. One square canvas covers the field and its margin; the renderer lays it flat under the figures.
// The margins are left plain, as they are in the copies of Babur's memoir made in the 1590s. Painted flower
// borders belong to the next two reigns.
import { INK, P } from './sprites.js';

export const SPAN = 92; // the canvas covers -SPAN..SPAN in x and z
export const PAGE = { x: 88, z: 86 };
export const PICTURE = { x: 78, z: 76 };
const SKY = -67; // north of this line the picture is hills and a gold sky

// Where the carts and the wooden screens stand: about 700 carts, drawn as far fewer. Gaps are left for the guns
// and for horsemen to ride out.
export function cartLine({ from, to, z, gaps }, pitch = 4.4) {
  const out = [];
  for (let x = from + pitch / 2; x < to; x += pitch) {
    const open = gaps.some((g) => Math.abs(x - g) < 2.9);
    if (!open) out.push({ kind: 'cart', x, z });
    if (!open && x + pitch < to && !gaps.some((g) => Math.abs(x + pitch - g) < 2.9)) out.push({ kind: 'mantlet', x: x + pitch / 2, z: z - 1.2, tied: true });
  }
  return out;
}

export function paintGround(rand, { CARTS, DITCH }, lettering, size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.scale(size / (2 * SPAN), size / (2 * SPAN)); c.translate(SPAN, SPAN);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const line = (d, colour, width) => { c.lineWidth = width; c.strokeStyle = colour; c.stroke(new Path2D(d)); };
  const disc = (x, z, r, fill) => { c.beginPath(); c.arc(x, z, r, 0, 7); c.fillStyle = fill; c.fill(); };

  // Paper, with fibres and a sprinkle of gold.
  c.fillStyle = '#e8d9b8'; c.fillRect(-SPAN, -SPAN, 2 * SPAN, 2 * SPAN);
  for (let i = 0; i < 2600; i++) {
    const x = (rand() - 0.5) * 2 * SPAN, z = (rand() - 0.5) * 2 * SPAN, a = rand() * 3.2;
    line(`M${x} ${z} l${Math.cos(a) * (0.5 + rand())} ${Math.sin(a) * (0.5 + rand())}`, 'rgba(120,90,50,0.10)', 0.07);
  }
  for (let i = 0; i < 1100; i++) disc((rand() - 0.5) * 2 * SPAN, (rand() - 0.5) * 2 * SPAN, 0.06 + rand() * 0.13, 'rgba(201,161,59,0.75)');

  c.save();
  c.beginPath(); c.rect(-PICTURE.x, -PICTURE.z, 2 * PICTURE.x, 2 * PICTURE.z); c.clip();

  // The plain: one soft green, broken into washes of buff and sage so it is never flat.
  c.fillStyle = '#bac7a2'; c.fillRect(-PICTURE.x, -PICTURE.z, 2 * PICTURE.x, 2 * PICTURE.z);
  for (let i = 0; i < 34; i++) {
    const x = (rand() - 0.5) * 2 * PICTURE.x, z = SKY + rand() * (PICTURE.z - SKY), r = 14 + rand() * 24;
    const wash = c.createRadialGradient(x, z, 0, x, z, r), hue = pick(['214,202,160', '201,211,174', '171,189,150', '219,200,164', '190,204,170']);
    wash.addColorStop(0, `rgba(${hue},0.6)`); wash.addColorStop(1, `rgba(${hue},0)`);
    c.fillStyle = wash; c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }

  // Sky and far hills along the north edge, the high horizon of the painters.
  // Two flat bands, blue over gold, with a ruled line between, and curling clouds across both.
  c.fillStyle = '#e0c15e'; c.fillRect(-PICTURE.x, -PICTURE.z, 2 * PICTURE.x, SKY + 5 + PICTURE.z);
  c.fillStyle = '#3f6aa6'; c.fillRect(-PICTURE.x, -PICTURE.z, 2 * PICTURE.x, 4.2);
  line(`M${-PICTURE.x} ${-PICTURE.z + 4.2} L${PICTURE.x} ${-PICTURE.z + 4.2}`, INK, 0.12);
  for (let i = 0; i < 9; i++) {
    const x = -70 + i * 17 + rand() * 6, z = -72.6 + (i % 2) * 1.5 + rand(), lobes = [[0, 1.7], [2.2, 1.3], [-2.2, 1.4], [4, 0.9], [-4, 0.8], [1, 1.2, -1.1]];
    for (const [dx, r, dz = 0] of lobes) disc(x + dx, z + dz, r + 0.14, 'rgba(53,37,26,0.75)');
    for (const [dx, r, dz = 0] of lobes) disc(x + dx, z + dz, r, i % 3 ? '#f3ecdc' : '#f1d9cf');
    for (const [dx, r, dz = 0] of lobes) line(`M${x + dx - r * 0.5} ${z + dz + 0.1} c0.1 ${-r * 0.8} ${r} ${-r * 0.8} ${r} 0 c0 ${r * 0.5} ${-r * 0.6} ${r * 0.5} ${-r * 0.6} 0.1`, '#8fa0b4', 0.13);
    line(`M${x - 4.6} ${z + 0.6} c-1.4 0.2 -2.2 1 -3 0.4 M${x + 4.8} ${z + 0.5} c1.2 0.3 2 1.1 3.2 0.2`, 'rgba(53,37,26,0.7)', 0.14);
  }
  const hues = ['#b9a6c9', '#dcb3a8', '#d9bd84', '#9fb2c0', '#c7c0a0', '#c79aa6', '#a9bfa6'];
  for (const [base, tall, step] of [[SKY - 1.5, 5.2, 6.5], [SKY + 1, 4.2, 5.2], [SKY + 3.4, 3, 4.4]]) {
    for (let x = -PICTURE.x - 4; x < PICTURE.x + 4; x += step * (0.7 + rand() * 0.6)) {
      const w = step * (0.9 + rand() * 0.7), h = tall * (0.55 + rand() * 0.7), hue = pick(hues), z = base + rand();
      const d = `M${x - w} ${z + 2} C${x - w} ${z - h * 0.7} ${x - w * 0.5} ${z - h} ${x} ${z - h} C${x + w * 0.6} ${z - h} ${x + w} ${z - h * 0.6} ${x + w} ${z + 2} Z`;
      c.fillStyle = hue; c.fill(new Path2D(d)); line(d, INK, 0.1);
      for (let k = 1; k < 3; k++) line(`M${x - w * 0.6 + k * 0.5} ${z - h * 0.28 * k} C${x - w * 0.2} ${z - h * (0.34 + 0.2 * k)} ${x + w * 0.2} ${z - h * (0.34 + 0.2 * k)} ${x + w * 0.5 - k * 0.4} ${z - h * 0.24 * k}`, 'rgba(53,37,26,0.28)', 0.09);
    }
  }
  const foot = c.createLinearGradient(0, SKY + 2.5, 0, SKY + 9);
  foot.addColorStop(0, 'rgba(186,199,162,0)'); foot.addColorStop(0.5, 'rgba(186,199,162,1)'); foot.addColorStop(1, 'rgba(186,199,162,0)');
  c.fillStyle = foot; c.fillRect(-PICTURE.x, SKY + 2.5, 2 * PICTURE.x, 6.5);

  // The standing water south of the Sultan's camp, in silver that has gone grey, as the painters' silver has.
  const water = 'M44 84 C52 70 66 66 86 50';
  line(water, INK, 9.4); line(water, '#8f9a9e', 9); line(water, '#a7b0b2', 5.6);
  for (let i = 0; i < 26; i++) {
    const u = i / 25, m = 1 - u;
    const x = m * m * m * 44 + 3 * m * m * u * 52 + 3 * m * u * u * 66 + u * u * u * 86 + (rand() - 0.5) * 5;
    const z = m * m * m * 84 + 3 * m * m * u * 70 + 3 * m * u * u * 66 + u * u * u * 50 + (rand() - 0.5) * 5;
    line(`M${x - 1} ${z} c0.3 -1.3 2 -1.3 2 0 c0 0.8 -1.1 0.8 -1.1 0.1`, i % 2 ? '#e9ecea' : '#5f6a70', 0.16);
  }

  // A stream down the west side of the plain, past the town, and the road out of the town gate.
  const stream = 'M-49 -76 C-45 -58 -40 -44 -47 -30 C-52 -18 -47 -8 -54 6 C-62 22 -70 30 -66 48 C-63 60 -72 68 -76 78';
  line(stream, INK, 2.9); line(stream, '#8f9a9e', 2.6); line(stream, '#b4bdbf', 1.5);
  for (let i = 0; i < 40; i++) { const z = -64 + i * 3.4, x = -47 - Math.max(0, z + 20) * 0.3 + Math.sin(z * 0.2) * 3; line(`M${x - 0.6} ${z} c0.2 -0.8 1.2 -0.8 1.2 0 c0 0.5 -0.7 0.5 -0.7 0.1`, i % 2 ? '#e9ecea' : '#5f6a70', 0.12); }
  const road = 'M-57 -20 C-58 -6 -62 20 -60 44 C-59 58 -50 70 -44 80';
  line(road, 'rgba(120,92,56,0.35)', 2.5); line(road, '#dccb9f', 2.2);
  for (let i = 0; i < 70; i++) { const u = rand(), x = -57 - 5 * Math.sin(u * 3) + (rand() - 0.5) * 1.6 + u * u * 12, z = -20 + u * 96; disc(x, z, 0.09, 'rgba(120,92,56,0.5)'); }
  // Ploughed plots by the town, in the ruled furrows a painter gives a field.
  for (const [x, z, w, d, hue] of [[-74, -8, 10, 8, '#c9b888'], [-75, 2, 11, 7, '#aebf8e'], [-36, -40, 12, 7, '#c9b888'], [60, 6, 9, 12, '#b5c596'], [58, 40, 12, 9, '#cdbd90']]) {
    c.fillStyle = hue; c.fillRect(x, z, w, d); c.lineWidth = 0.1; c.strokeStyle = 'rgba(53,37,26,0.6)'; c.strokeRect(x, z, w, d);
    for (let k = 0.8; k < d; k += 0.8) line(`M${x + 0.3} ${z + k} L${x + w - 0.3} ${z + k}`, 'rgba(90,110,70,0.45)', 0.08);
  }

  // Worn earth where the carts stand.
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(216,198,152,0.2)'; c.beginPath(); c.ellipse(0, CARTS.z - 1, 40 - i * 1.4, 6.4 - i * 0.9, 0, 0, 7); c.fill(); }

  // Grass, flowers and stones.
  for (let i = 0; i < 1700; i++) {
    const x = (rand() - 0.5) * 2 * PICTURE.x, z = SKY + 6 + rand() * (PICTURE.z - SKY - 6), n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) line(`M${x + (k - n / 2) * 0.12} ${z} l${(k - (n - 1) / 2) * 0.22} ${-0.5 - rand() * 0.5}`, rand() < 0.3 ? 'rgba(74,104,62,0.85)' : 'rgba(97,128,80,0.8)', 0.09);
  }
  for (let i = 0; i < 190; i++) {
    const x = (rand() - 0.5) * 2 * PICTURE.x, z = SKY + 7 + rand() * (PICTURE.z - SKY - 8), bloom = pick([P.vermilion, '#f4eee0', P.saffron, '#8a63a0', '#d9667a']);
    line(`M${x} ${z} c0.1 -0.5 -0.1 -0.9 0.1 -1.3 M${x} ${z - 0.4} l-0.45 -0.35 M${x} ${z - 0.6} l0.45 -0.35`, 'rgba(63,94,58,0.9)', 0.09);
    for (const [dx, dz] of [[0.1, -1.4], [-0.5, -0.85], [0.5, -1.05]]) { disc(x + dx, z + dz, 0.2, 'rgba(53,37,26,0.6)'); disc(x + dx, z + dz, 0.15, bloom); }
  }
  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 2 * PICTURE.x, z = SKY + 7 + rand() * (PICTURE.z - SKY - 8), rx = 0.28 + rand() * 0.4;
    c.beginPath(); c.ellipse(x, z, rx, rx * 0.55, 0, 0, 7); c.fillStyle = pick(['#c9c2c4', '#d3c6b4', '#bfc4c0', '#d2c8a6']); c.fill(); c.lineWidth = 0.07; c.strokeStyle = 'rgba(53,37,26,0.6)'; c.stroke();
  }

  // The rawhide ropes that tie each cart to the next.
  for (const spot of cartLine(CARTS)) if (spot.tied) {
    const d = `M${spot.x - 2.2} ${CARTS.z + 0.2} Q${spot.x} ${CARTS.z + 1.1} ${spot.x + 2.2} ${CARTS.z + 0.2}`;
    line(d, INK, 0.42); line(d, P.rope, 0.26);
    const low = `M${spot.x - 2.2} ${CARTS.z + 0.7} Q${spot.x} ${CARTS.z + 1.9} ${spot.x + 2.2} ${CARTS.z + 0.7}`;
    line(low, INK, 0.36); line(low, '#b99a62', 0.2);
  }

  // The ditch on Babur's left, and the cut branches heaped along it.
  const run = [];
  for (let x = DITCH.from; x < DITCH.to; x += 2) run.push([x, DITCH.z + (rand() - 0.5) * 0.9]);
  for (let z = DITCH.z; z >= DITCH.back; z -= 2) run.push([DITCH.to + (rand() - 0.5) * 0.9, z]);
  const ditch = `M${run.map((p) => p.join(' ')).join(' L')}`;
  line(ditch, 'rgba(214,196,150,0.9)', 4.6); line(ditch, INK, 2.5); line(ditch, '#6a4a2e', 2.2); line(ditch, '#3f2b1b', 1.1);
  run.forEach(([x, z], i) => {
    const out = i < (DITCH.to - DITCH.from) / 2 ? [0, 1] : [1, 0];
    for (let k = 0; k < 3; k++) {
      const bx = x + out[0] * 2 + (rand() - 0.5) * 1.6, bz = z + out[1] * 2 + (rand() - 0.5) * 1.6, a = rand() * 6.3, len = 1.3 + rand() * 1.4;
      const ex = bx + Math.cos(a) * len, ez = bz + Math.sin(a) * len;
      line(`M${bx} ${bz} L${ex} ${ez} M${(bx + ex) / 2} ${(bz + ez) / 2} l${Math.cos(a + 0.9) * 0.8} ${Math.sin(a + 0.9) * 0.8} M${bx + (ex - bx) * 0.7} ${bz + (ez - bz) * 0.7} l${Math.cos(a - 0.9) * 0.7} ${Math.sin(a - 0.9) * 0.7}`, '#5b3d24', 0.16);
      for (let q = 0; q < 4; q++) disc(bx + (ex - bx) * (0.4 + q * 0.2) + (rand() - 0.5) * 0.8, bz + (ez - bz) * (0.4 + q * 0.2) + (rand() - 0.5) * 0.8, 0.22, q % 2 ? '#5d8a4a' : '#3f6d3f');
    }
  });

  // Names in red ink, as a scribe would add them, and a text panel in the corner. Persian was the language of the
  // court copies, written in the nasta'liq hand. Only drawn once the lettering font has loaded.
  if (lettering) {
    c.textAlign = 'center'; c.direction = 'rtl';
    c.fillStyle = '#a82f24'; c.font = `4.6px ${lettering}`;
    c.fillText('بابر', 0, -44); c.fillText('ابراهیم', 0, 74.4);
    c.fillStyle = '#f5ebd1'; c.fillRect(41, -75.2, 35, 12.4);
    c.lineWidth = 0.5; c.strokeStyle = P.gold; c.strokeRect(41.6, -74.6, 33.8, 11.2);
    c.lineWidth = 0.1; c.strokeStyle = INK; c.strokeRect(41, -75.2, 35, 12.4); c.strokeRect(42.1, -74.1, 32.8, 10.2);
    c.fillStyle = '#241a14'; c.font = `6.4px ${lettering}`; c.fillText('پانی پت', 63.4, -66.6);
    c.fillStyle = '#a82f24'; c.font = `4.4px ${lettering}`; c.fillText('۹۳۲', 48.6, -66.8);
  }
  c.restore();

  // The ruled lines round the picture: ink, gold, blue, red, gold.
  const rule = (out, colour, width) => { c.lineWidth = width; c.strokeStyle = colour; c.strokeRect(-PICTURE.x - out, -PICTURE.z - out, 2 * (PICTURE.x + out), 2 * (PICTURE.z + out)); };
  rule(0.7, P.gold, 1.1); rule(0.1, INK, 0.14); rule(1.3, INK, 0.12); rule(2.1, P.lapis, 0.42); rule(2.9, P.vermilion, 0.22); rule(3.8, P.gold, 0.34); rule(4.05, INK, 0.08);
  return canvas;
}
