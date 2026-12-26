import { writeFileSync } from 'node:fs';
import { page } from './src/page.mjs';

writeFileSync(new URL('./public/index.html', import.meta.url), page());
