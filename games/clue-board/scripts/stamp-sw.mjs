// Rewrites VERSION in public/sw.js to the content hash of everything in public/. Run after any change in public/.
import fs from 'node:fs';
import { computeVersion } from './sw-version.mjs';
const p = 'public/sw.js';
fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${computeVersion()}'`));
console.log('sw.js stamped', computeVersion());
