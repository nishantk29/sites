// Writes the still of every ink drawing to public/art/<name>.svg, so a page shows them with no script.
// Run `npm run build-ink` after a change in public/ink; `npm test` fails if a file is stale.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { DRAWINGS } from '../../public/ink/drawings.js';
import { cameraFrame } from '../../public/ink/camera-parts.js';
import { draw as football } from '../../public/ink/how-football.js';

// The id lets a page <use> the drawing, which then takes the page's own ink colour.
const file = (w, h, pen) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path id="ink" d="${pen.path}"/></svg>\n`;

export function stills() {
  return { hero: file(640, 400, cameraFrame(1, 0)), football: file(640, 400, football(1, 0)), ...Object.fromEntries(Object.entries(DRAWINGS).map(([name, { draw }]) => [name, file(400, 300, draw(1, 0))])) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, svg] of Object.entries(stills())) await writeFile(new URL(`../../public/art/${name}.svg`, import.meta.url), svg);
}
