import { mkdirSync, writeFileSync } from 'node:fs';
import { help, missing, page } from './src/page.mjs';

const out = new URL('./public/', import.meta.url);
mkdirSync(new URL('help/', out), { recursive: true });
writeFileSync(new URL('index.html', out), page());
writeFileSync(new URL('help/index.html', out), help());
writeFileSync(new URL('404.html', out), missing());
