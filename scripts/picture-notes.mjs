// The merge check for the pictures (owner, 2026-12-31): the pull request says, page by page, what its author saw and
// what a second reader who did not make the change saw. One line each, under both headings:
//   - sites/power:calculator: the number sits under its label, nothing is cut off
//   node scripts/picture-notes.mjs <changed.txt> <file with the pull request's description>
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const HEADINGS = ['What I saw', 'Fresh look'];

export function missingNotes(changed, body) {
  const text = String(body || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, '');
  return HEADINGS.flatMap((heading) => {
    const part = text.split(new RegExp(`^## ${heading}[ \\t]*$`, 'm'))[1]?.split(/^## /m)[0] ?? '';
    const noted = new Set(part.split('\n').map((l) => l.match(/^[-*] `?([\w./-]+:[\w-]+)`?:\s+\S.{9,}/)?.[1]));
    return changed.filter((id) => !noted.has(id)).map((id) => ({ heading, id }));
  });
}

function main([list, bodyFile]) {
  const changed = fs.readFileSync(list, 'utf8').split('\n').filter(Boolean);
  const missing = missingNotes(changed, fs.readFileSync(bodyFile, 'utf8'));
  for (const { heading, id } of missing) console.log(`::error title=Pictures::No note for ${id} under "## ${heading}" in the pull request's description`);
  console.log(missing.length ? `\nOpen this run's "pictures" files, write one line per page under "## ${HEADINGS.join('" and "## ')}", then re-run the failed jobs.` : `${changed.length} changed pages, all looked at twice.`);
  return missing.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
