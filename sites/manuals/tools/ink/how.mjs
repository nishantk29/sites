// Writes the still of each "how it works" drawing to public/art. Run `npm run build-ink`; `npm test` fails if stale.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { espresso, SIZE } from '../../public/ink/how-espresso.js';

const file = (w, h, pen) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path id="ink" d="${pen.path}"/></svg>\n`;

export const howStills = () => ({ 'how-espresso': file(...SIZE, espresso(0, 0)) });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, svg] of Object.entries(howStills())) await writeFile(new URL(`../../public/art/${name}.svg`, import.meta.url), svg);
}
