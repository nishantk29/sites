// Creates an uncommitted .dev.vars with a random local REVIEW_TOKEN for
// `wrangler dev`, unless one already exists. Never used in production.
import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', '.dev.vars');
if (existsSync(file)) {
  console.log('.dev.vars already exists; leaving it alone');
} else {
  writeFileSync(file, `REVIEW_TOKEN="${randomBytes(16).toString('hex')}"\n`, { mode: 0o600 });
  console.log('wrote .dev.vars with a random local REVIEW_TOKEN');
}
