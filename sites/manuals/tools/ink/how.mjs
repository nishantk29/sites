// Writes the still of each "how it works" drawing to public/art. Run `npm run build-ink`; `npm test` fails if stale.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { espresso, MARKS, SIZE } from '../../public/ink/how-espresso.js';

// The whole drawing is #ink; each step's part by itself is #p1 and up.
const file = (w, h, pen, parts) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path id="ink" d="${pen.path}"/><defs>${parts.map((d, i) => `<path id="p${i + 1}" d="${d.path}"/>`).join('')}</defs></svg>\n`;

export const howStills = () => ({ 'how-espresso': file(...SIZE, espresso(0, 0), MARKS.map((_, i) => espresso(0, 0, i))) });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, svg] of Object.entries(howStills())) await writeFile(new URL(`../../public/art/${name}.svg`, import.meta.url), svg);
}
