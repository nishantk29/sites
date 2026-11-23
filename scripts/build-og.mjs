// Builds one 1200x630 share card per politician: SVG -> PNG with resvg, using
// the design system's Inter font. Output: public/og/<id>.png (served as a
// static asset; pages point og:image / twitter:image at it).
// Runs as part of `npm run build`, so cards refresh on every deploy.
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DATA_DIR, ROOT, loadPoliticianFiles } from './validate.mjs';
import { promiseScore, STATUS_ORDER } from '../src/score.js';
import { ensureTtf } from './woff2-to-ttf.mjs';

export const OG_W = 1200;
export const OG_H = 630;
const OUT_DIR = join(ROOT, 'public', 'og');
// Light theme tokens from public/ds/css/tokens.css (the card is always light).
const C = { bg: '#ffffff', bgAlt: '#f5f5f7', ink: '#1d1d1f', ink2: '#6e6e73', fill: '#e8e8ed', hair: '#d2d2d7', accent: '#c8102e',
  kept: '#1a7f37', in_progress: '#5fae6e', stalled: '#b7791f', broken: '#c8102e', not_started: '#c7c7cc' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };

/** The card as an SVG string (pure; exported for tests). */
export function ogSvg(p, { photoDataUri = null } = {}) {
  const s = promiseScore(p);
  const hasItems = p.items.length > 0;
  const textW = photoDataUri ? 700 : 1040;
  const nameSize = p.name.length > 22 ? 64 : 84;
  let y = 0;
  const parts = [];
  parts.push(`<rect width="${OG_W}" height="${OG_H}" fill="${C.bg}"/>`);
  parts.push(`<text x="80" y="104" font-size="30" font-weight="600" fill="${C.ink}">Promise Tracker</text>`);
  parts.push(`<text x="80" y="200" font-size="32" fill="${C.ink2}">${esc(p.office)}</text>`);
  parts.push(`<text x="80" y="${200 + nameSize + 12}" font-size="${nameSize}" font-weight="500" letter-spacing="-2" fill="${C.ink}">${esc(p.name)}</text>`);
  y = 200 + nameSize + 12;
  if (hasItems) {
    const scoreTxt = s.score == null ? 'Not enough data yet' : s.score.toFixed(1);
    if (s.score == null) {
      parts.push(`<text x="80" y="${y + 110}" font-size="56" font-weight="500" fill="${C.ink}">${scoreTxt}</text>`);
    } else {
      parts.push(`<text x="80" y="${y + 150}" font-size="150" font-weight="500" letter-spacing="-6" fill="${C.ink}">${scoreTxt}<tspan font-size="48" font-weight="400" letter-spacing="0" fill="${C.ink2}" dx="12">/ 10</tspan></text>`);
    }
    parts.push(`<text x="80" y="${y + 196}" font-size="28" fill="${C.ink2}">Promise score · ${s.total} promises · ${s.counts.kept} done · ${s.counts.in_progress} being worked on</text>`);
    // status bar
    const bx = 80, by = 520, bw = textW, bh = 18;
    let x = bx;
    const total = s.total || 1;
    for (const st of STATUS_ORDER) {
      const n = s.counts[st]; if (!n) continue;
      const w = (n / total) * bw;
      parts.push(`<rect x="${x.toFixed(1)}" y="${by}" width="${Math.max(w - 3, 1).toFixed(1)}" height="${bh}" fill="${C[st]}"/>`);
      x += w;
    }
  } else {
    parts.push(`<text x="80" y="${y + 110}" font-size="40" fill="${C.ink2}">Promises not sourced yet</text>`);
  }
  parts.push(`<text x="80" y="590" font-size="24" fill="${C.ink2}">promises.hatethespurs.com · checked through ${esc(short(p.reviewedThrough))}</text>`);
  if (photoDataUri) {
    parts.push(`<defs><clipPath id="ph"><rect x="840" y="80" width="280" height="350" rx="18"/></clipPath></defs>`);
    parts.push(`<rect x="840" y="80" width="280" height="350" rx="18" fill="${C.fill}"/>`);
    parts.push(`<image href="${photoDataUri}" x="840" y="80" width="280" height="350" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph)"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}" font-family="Inter">${parts.join('')}</svg>`;
}

export function renderOgPng(svg, fontFile) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_W },
    font: { fontFiles: [fontFile], loadSystemFonts: false, defaultFontFamily: 'Inter' },
  });
  return resvg.render().asPng();
}

export async function buildOg({ dirs = [DATA_DIR], outDir = OUT_DIR } = {}) {
  const fontFile = await ensureTtf(join(ROOT, 'public', 'ds', 'fonts', 'inter-latin-wght-normal.woff2'));
  mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const { data: p } of dirs.flatMap((d) => loadPoliticianFiles(d))) {
    const src = p.photo?.thumb?.src || p.photo?.src;
    const photoPath = src ? join(ROOT, 'public', src) : null;
    const photoDataUri = photoPath && existsSync(photoPath) ? `data:image/jpeg;base64,${readFileSync(photoPath).toString('base64')}` : null;
    const png = renderOgPng(ogSvg(p, { photoDataUri }), fontFile);
    const out = join(outDir, `${p.id}.png`);
    const compact = await sharp(png).png({ palette: true, quality: 80, compressionLevel: 9 }).toBuffer();
    writeFileSync(out, compact);
    written.push(out);
  }
  return written;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildOg().then((w) => console.log(`og: ${w.length} card(s) -> ${w.map((f) => relative(ROOT, f)).join(', ')}`)).catch((e) => { console.error(e); process.exit(1); });
}
