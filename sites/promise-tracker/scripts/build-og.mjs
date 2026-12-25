// Builds one 1200x630 share card per person the site shows: SVG -> PNG with resvg, in
// Public Sans. Output: public/og/<id>.png (served as a
// static asset; pages point og:image / twitter:image at it).
// Runs as part of `npm run build`, so cards refresh on every deploy.
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DATA_DIR, ROOT, loadPoliticianFiles } from './validate.mjs';
import { ruleScore, stagedScore } from '../src/score.js';
import { countPhrase } from '../src/render.js';
import { publicPeople } from '../src/visible.js';
import { ensureTtf } from './woff2-to-ttf.mjs';

export const OG_W = 1200;
export const OG_H = 630;
const OUT_DIR = join(ROOT, 'public', 'og');
const FONT = 'Public Sans';
const CHECKS = join(ROOT, 'data', 'checks.json');
// Light values from public/tokens.css (the card is always light).
const C = { bg: '#f7f6f2', ink: '#16181c', ink2: '#3a3e45', fill: '#e4e2da' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };

/** The card as an SVG string (pure; exported for tests). p is the public view of a person (src/visible.js). */
export function ogSvg(p, { photoDataUri = null } = {}) {
  const nameSize = p.name.length > 22 ? 64 : 84;
  const parts = [];
  parts.push(`<rect width="${OG_W}" height="${OG_H}" fill="${C.bg}"/>`);
  parts.push(`<text x="80" y="104" font-size="30" font-weight="600" fill="${C.ink}">Policy Receipts</text>`);
  parts.push(`<rect x="80" y="132" width="${photoDataUri ? 700 : 1040}" height="2" fill="${C.ink}"/>`);
  parts.push(`<text x="80" y="210" font-size="32" fill="${C.ink2}">${esc(p.office)}</text>`);
  const y = 210 + nameSize + 12;
  parts.push(`<text x="80" y="${y}" font-size="${nameSize}" font-weight="600" letter-spacing="-1.5" fill="${C.ink}">${esc(p.name)}</text>`);
  const s = p.closed ? stagedScore(p) : null;
  const big = p.closed ? (s.score == null ? 'Closed record' : `${s.score.toFixed(1)} out of 10`) : countPhrase(p.items);
  const rs = p.closed ? null : ruleScore(p.items);
  const small = p.closed ? `${countPhrase(p.items)} on file. Term ended ${short(p.termEnd)}.` : rs.score == null ? 'Each has a written rule.' : `Each has a written rule. Score ${rs.score.toFixed(1)} out of 10.`;
  parts.push(`<text x="80" y="${y + 110}" font-size="64" font-weight="600" letter-spacing="-1" fill="${C.ink}">${esc(big)}</text>`);
  parts.push(`<text x="80" y="${y + 160}" font-size="28" fill="${C.ink2}">${esc(small)}</text>`);
  parts.push(`<text x="80" y="582" font-size="24" fill="${C.ink2}">cityhall.hatethespurs.com · ${p.closed ? 'closed record' : (p.lastChecked ? `last checked ${esc(short(p.lastChecked))}` : 'each status dated')}</text>`);
  if (photoDataUri) {
    parts.push(`<defs><clipPath id="ph"><rect x="840" y="80" width="280" height="350" rx="4"/></clipPath></defs>`);
    parts.push(`<rect x="840" y="80" width="280" height="350" rx="4" fill="${C.fill}"/>`);
    parts.push(`<image href="${photoDataUri}" x="840" y="80" width="280" height="350" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph)"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}" font-family="${FONT}">${parts.join('')}</svg>`;
}

export function renderOgPng(svg, fontFile) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_W },
    font: { fontFiles: [fontFile], loadSystemFonts: false, defaultFontFamily: FONT },
  });
  return resvg.render().asPng();
}

/** One card per person the site shows; cards for anyone else are removed. */
export async function buildOg({ dirs = [DATA_DIR], outDir = OUT_DIR, checks = JSON.parse(readFileSync(CHECKS, 'utf8')), today = new Date().toISOString().slice(0, 10) } = {}) {
  const fontFile = await ensureTtf(join(ROOT, 'public', 'fonts', 'public-sans-var.woff2'));
  mkdirSync(outDir, { recursive: true });
  const written = [];
  const people = publicPeople(dirs.flatMap((d) => loadPoliticianFiles(d)).map((f) => f.data), checks, today);
  for (const p of people) {
    const src = p.photo?.thumb?.src || p.photo?.src;
    const photoPath = src ? join(ROOT, 'public', src) : null;
    const photoDataUri = photoPath && existsSync(photoPath) ? `data:image/jpeg;base64,${readFileSync(photoPath).toString('base64')}` : null;
    const png = renderOgPng(ogSvg(p, { photoDataUri }), fontFile);
    const out = join(outDir, `${p.id}.png`);
    const compact = await sharp(png).png({ palette: true, quality: 80, compressionLevel: 9 }).toBuffer();
    // Write only on a change, so a rebuild with the same data leaves the working tree clean.
    if (!existsSync(out) || !readFileSync(out).equals(compact)) writeFileSync(out, compact);
    written.push(out);
  }
  for (const f of readdirSync(outDir)) if (f.endsWith('.png') && !written.includes(join(outDir, f))) rmSync(join(outDir, f));
  return written;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildOg().then((w) => console.log(`og: ${w.length} card(s) -> ${w.map((f) => relative(ROOT, f)).join(', ')}`)).catch((e) => { console.error(e); process.exit(1); });
}
