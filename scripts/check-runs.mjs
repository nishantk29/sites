// Which files in the repo a GitHub workflow really runs, so the requirements ledger can't call a rule "enforced" when
// nothing runs its check. A file counts when a workflow (or a script one of them runs) names it, when the root
// `npm test` matches it, or when it matches its own app's `npm test`, which CI runs for every changed app.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';

const read = (base, f) => (existsSync(join(base, f)) ? readFileSync(join(base, f), 'utf8') : '');
const comments = (text) => text.replace(/^\s*(#|\/\/).*$/gm, '');
const glob = (g) => new RegExp(`^${g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '(?:.*/)?')}$`);

// The files a package's `npm test` hands to the test runner, as patterns from the repo root.
function testPatterns(base, dir) {
  const script = JSON.parse(read(base, posix.join(dir, 'package.json')) || '{}').scripts?.test || '';
  // With no files named, vitest and `node --test` take every *.test.* and *.spec.* file; browser suites under e2e/ are
  // left to Playwright, which runs only when a workflow names it.
  if (/\bvitest\b|\bnode --test\s*$/.test(script)) return [new RegExp(`^${dir}/(?!.*e2e).*\\.(test|spec)\\.[mc]?[jt]s$`)];
  return script.split(/\s+/).map((w) => w.replace(/["']/g, '')).filter((w) => /\.(m?js|ts)$|\*/.test(w)).map((w) => glob(posix.join(dir, w)));
}

// Every path named by the workflows, and by the scripts those name.
export function named(base) {
  const dir = join(base, '.github/workflows');
  const workflows = existsSync(dir) ? readdirSync(dir).map((f) => comments(read(base, `.github/workflows/${f}`))).join('\n') : '';
  const seen = new Set();
  const queue = [['', workflows]];
  while (queue.length) {
    const [from, text] = queue.pop();
    for (const [word] of text.matchAll(/[\w./-]+\.(?:mjs|cjs|js|ts)\b/g)) {
      const found = [word.replace(/^\.\//, ''), posix.join(posix.dirname(from || '.'), word), posix.join('scripts', word)].find((p) => existsSync(join(base, p)));
      if (found && !seen.has(found)) { seen.add(found); queue.push([found, comments(read(base, found))]); }
    }
  }
  return { seen, workflows };
}

export function runner(base) {
  const { seen, workflows } = named(base);
  const root = /\bnpm test\b/.test(workflows) ? testPatterns(base, '.') : [];
  return (check) => {
    if (check.startsWith('.github/workflows/')) return existsSync(join(base, check)); // a workflow runs itself
    if (seen.has(check) || root.some((re) => re.test(check))) return true;
    // A workflow loop: `for t in new-game moved; do node "dir/$t.e2e.mjs"`.
    const [file, at] = [posix.basename(check), posix.dirname(check)];
    if (workflows.split('\n').some((l) => l.includes(`${at}/$`) && new RegExp(`\\bfor \\w+ in [^;]*(?<![\\w-])${file.split('.')[0]}(?![\\w-])`).test(l))) return true;
    const app = check.match(/^(games|sites|packages)\/[^/]+/)?.[0];
    return !!app && app.split('/')[0] !== 'packages' && testPatterns(base, app).some((re) => re.test(check));
  };
}
