// Writes every page: runs each file in pages/. A battle adds its own pages/<slug>.mjs and never edits another's.
import { readdirSync } from 'node:fs';
for (const f of readdirSync(new URL('./pages/', import.meta.url)).filter((f) => f.endsWith('.mjs')).sort()) await import(`./pages/${f}`);
