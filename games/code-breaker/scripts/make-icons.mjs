// Draws the PNG icons (no image library needed) from the same four-peg mark as public/icons/favicon.svg.
// usage: node scripts/make-icons.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

const BG = [0x1B, 0x14, 0x10];
const GOLD = [0xE0, 0xAE, 0x52];

const inRoundRect = (x, y, x0, y0, w, h, r) => {
  const cx = Math.min(Math.max(x, x0 + r), x0 + w - r), cy = Math.min(Math.max(y, y0 + r), y0 + h - r);
  return x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h && (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};
const inTri = (x, y, a, b, c) => {
  const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const p = [x, y], d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
// Mark in a 32 x 32 box. Returns an rgb array or null.
const mark = (x, y) => {
  if ((x - 10) ** 2 + (y - 10) ** 2 <= 4.4 ** 2) return [0xF2, 0x60, 0x5F];
  if (inRoundRect(x, y, 17.6, 5.6, 8.8, 8.8, 2)) return [0x5B, 0x97, 0xFF];
  if (inTri(x, y, [10, 17.4], [14.6, 26], [5.4, 26])) return [0x43, 0xC7, 0x83];
  const d = Math.hypot(x - 22, y - 22);
  if (d <= 5.6 && d >= 3.2) return GOLD;
  return null;
};

function render(size, { rounded, scale }) {
  const SS = 4, px = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) for (let pxl = 0; pxl < size; pxl++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const u = ((pxl + (sx + .5) / SS) / size) * 32, v = ((py + (sy + .5) / SS) / size) * 32;
      if (rounded && !inRoundRect(u, v, 0, 0, 32, 32, 8)) continue;
      const m = mark((u - 16) / scale + 16, (v - 16) / scale + 16) || BG;
      r += m[0]; g += m[1]; b += m[2]; a += 255;
    }
    const n = SS * SS, i = (py * size + pxl) * 4;
    const cov = a / 255;
    px[i] = cov ? Math.round(r / cov) : 0; px[i + 1] = cov ? Math.round(g / cov) : 0; px[i + 2] = cov ? Math.round(b / cov) : 0; px[i + 3] = Math.round(a / n);
  }
  return px;
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
function png(size, opts) {
  const raw = render(size, opts), rows = [];
  for (let y = 0; y < size; y++) rows.push(Buffer.concat([Buffer.from([0]), raw.subarray(y * size * 4, (y + 1) * size * 4)]));
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync('public/icons', { recursive: true });
const out = {
  'icon-192.png': png(192, { rounded: true, scale: 1 }),
  'icon-512.png': png(512, { rounded: true, scale: 1 }),
  'icon-maskable-512.png': png(512, { rounded: false, scale: 0.78 }),
  'apple-touch-icon.png': png(180, { rounded: false, scale: 0.9 }),
  'favicon-32.png': png(32, { rounded: true, scale: 1 }),
};
for (const [name, buf] of Object.entries(out)) { fs.writeFileSync(`public/icons/${name}`, buf); console.log(name, buf.length, 'bytes'); }
// The favicon is the light and dark tile (`npm run sync-logos` writes favicon-dark.svg beside it for Safari).
fs.writeFileSync('public/icons/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32">
<!-- Code Breaker mark: four pegs (circle, square, triangle, ring) on a walnut tile (lifted in dark). Same art as scripts/make-icons.mjs. -->
<style>.t{fill:#1B1410}@media (prefers-color-scheme:dark){.t{fill:#3a2e25}}</style>
<rect class="t" width="32" height="32" rx="7"/>
<circle cx="10" cy="10" r="4.4" fill="#F2605F"/>
<rect x="17.6" y="5.6" width="8.8" height="8.8" rx="2" fill="#5B97FF"/>
<path d="M10 17.4 14.6 26H5.4z" fill="#43C783"/>
<circle cx="22" cy="22" r="4.4" fill="none" stroke="#E0AE52" stroke-width="2.4"/>
</svg>
`);
