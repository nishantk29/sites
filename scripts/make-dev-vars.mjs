// Access vars for /review live in wrangler.jsonc (ACCESS_TEAM, ACCESS_AUD,
// ACCESS_EMAILS). They are not secrets. This script used to write a local
// REVIEW_TOKEN; that path is gone. It now leaves .dev.vars alone if present
// and otherwise does nothing.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', '.dev.vars');
if (existsSync(file)) {
  console.log('.dev.vars already exists; leaving it alone');
} else {
  console.log('No .dev.vars needed for review auth; ACCESS_* vars come from wrangler.jsonc');
}
