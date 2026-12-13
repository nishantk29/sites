// Shared by the ledger-gap checks (banned-names, secrets, logo-distinct, coyg, skip-link): the repo's tracked files and every app folder.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BINARY = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.ogg', '.wav', '.mp4', '.webm', '.pdf', '.zip', '.gz', '.avif', '.heic']);

// Tracked, non-binary, non-archived, non-lockfile files (repo-relative paths). `git ls-files` plus untracked-not-ignored files, so a
// scratch copy or a new file is scanned before it is committed.
export function trackedFiles(base = ROOT) {
  const git = (...a) => execFileSync('git', a, { cwd: base, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0');
  const all = new Set([...git('ls-files', '-z'), ...git('ls-files', '-z', '--others', '--exclude-standard')]);
  return [...all].filter((f) => f && !BINARY.has(extname(f).toLowerCase()) && !f.startsWith('archive/') && !/(^|\/)package-lock\.json$/.test(f) && existsSync(join(base, f)) && statSync(join(base, f)).isFile());
}
export const read = (base, f) => readFileSync(join(base, f), 'utf8');

// Every games/<x> or sites/<x> with a wrangler.jsonc, as 'games/<x>' / 'sites/<x>'.
export function apps(base = ROOT) {
  const out = [];
  for (const top of ['games', 'sites']) {
    const dir = join(base, top);
    if (!existsSync(dir)) continue;
    for (const n of readdirSync(dir).sort()) if (existsSync(join(dir, n, 'wrangler.jsonc'))) out.push(`${top}/${n}`);
  }
  return out;
}
