// Writes, for each "how it works" drawing, its still, its parts one by one, and the boxes the page frames them in.
// Run `npm run build-ink`; `npm test` fails if any of it is stale.
import { readdirSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const slugs = readdirSync(new URL('../../src/how/', import.meta.url)).map((f) => f.replace('.js', '')).sort();
export const drawings = await Promise.all(slugs.map(async (slug) => ({ slug, ...await import(`../../public/ink/how-${slug}.js`) })));

// The box [left, top, right, bottom] round everything a drawing inked. The pen writes moves from where it is in small
// letters, so the path is walked to find where it goes.
function bounds(path) {
  const xs = [], ys = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, cmd, rest] of path.matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = (rest.match(/-?(\d+(\.\d+)?|\.\d+)/g) || []).map(Number), rel = cmd !== cmd.toUpperCase();
    if (cmd === 'z' || cmd === 'Z') { [x, y] = [sx, sy]; continue; }
    const size = { m: 2, l: 2, q: 4, c: 6 }[cmd.toLowerCase()];
    for (let i = 0; i < n.length; i += size) {
      const [ox, oy] = rel ? [x, y] : [0, 0];
      for (let k = 0; k < size; k += 2) { xs.push(ox + n[i + k]); ys.push(oy + n[i + k + 1]); }
      [x, y] = [xs.at(-1), ys.at(-1)];
      if (cmd.toLowerCase() === 'm') [sx, sy] = [x, y];
    }
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
const around = (boxes) => [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...boxes.map((b) => b[i])));

// A close look: 3 by 2, with a little room.
function closeUp(path) {
  const [left, top, right, bottom] = bounds(path), across = right - left, down = bottom - top;
  const wide = Math.max(across, down * 1.5, 110) + 14;
  return [left + across / 2 - wide / 2, top + down / 2 - wide / 3, wide, wide / 1.5].map(Math.round).join(' ');
}
// The whole drawing: room for its numbers and for where its parts go while it plays.
function whole({ draw, MARKS }) {
  const [left, top, right, bottom] = around([...[0, 0.25, 0.5, 0.75].map((t) => bounds(draw(t, 0).path)), ...MARKS.map(([x, y]) => [x - 21, y - 21, x + 21, y + 21])]);
  return [left - 6, top - 6, right - left + 12, bottom - top + 12].map(Math.round).join(' ');
}

const svg = ([w, h], inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inside}</svg>\n`;

// Every file this makes, by its path in the app.
export function howFiles() {
  const files = {}, frames = {};
  for (const d of drawings) {
    const parts = d.MARKS.map((_, i) => d.draw(0, 0, i).path);
    files[`public/art/how-${d.slug}.svg`] = svg(d.SIZE, `<path id="ink" d="${d.draw(0, 0).path}"/>`);
    files[`public/art/how-${d.slug}-parts.svg`] = svg(d.SIZE, `<defs>${parts.map((p, i) => `<path id="p${i + 1}" d="${p}"/>`).join('')}</defs>`);
    frames[d.slug] = { marks: d.MARKS, view: whole(d), close: parts.map(closeUp) };
  }
  files['src/generated/how-frames.js'] = `// Written by tools/ink/how.mjs (npm run build-ink). Do not edit.\nexport const FRAMES = ${JSON.stringify(frames, null, 1)};\n`;
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(howFiles())) await writeFile(new URL(`../../${name}`, import.meta.url), text);
}
