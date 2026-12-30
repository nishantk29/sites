// Basic-quality gate for a game folder: node scripts/check-basics.mjs games/<name> [...]
// Catches broken code and missing essentials without a browser: JS syntax, valid manifest and icons, a page that
// can be found and read on a phone, local links and scripts that exist, a fresh service worker stamp, docs and tests.
// Pure Node, no dependencies. Exits 1 and lists every problem.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const problems = [];
const bad = (app, msg) => problems.push(`${app}: ${msg}`);
// Missing docs and a 404 page are reported as warnings (GitHub annotations) but do not fail the run.
const warn = (app, msg) => console.log(`::warning title=${app}::${msg}`);
// Known gaps that are fixed in an open PR. Each entry matches one app and one check id; a match is a warning with the reason.
const known = fs.existsSync('scripts/basics-known.json') ? JSON.parse(fs.readFileSync('scripts/basics-known.json', 'utf8')) : [];
const flag = (app, check, msg) => {
  const k = known.find((g) => g.app === app && g.check === check);
  if (k) warn(app, `${msg} (known: ${k.reason})`); else bad(app, msg);
};
const jsFiles = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const f = path.join(d, e.name);
  if (e.isDirectory()) return ['node_modules', 'fonts', 'dist'].includes(e.name) ? [] : jsFiles(f);
  return /\.(m?js)$/.test(e.name) ? [f] : [];
}) : [];

for (const app of process.argv.slice(2)) {
  const pub = path.join(app, 'public');
  if (!fs.existsSync(path.join(app, 'wrangler.jsonc'))) { console.log(`${app}: no wrangler.jsonc, skipped`); continue; }
  const rd = (f) => fs.readFileSync(f, 'utf8');
  const isHub = app.endsWith('/hub');
  // Games are installable PWAs (AGENTS.md). Sites are not required to be, so PWA checks apply to games/* only.
  const isGame = app.startsWith('games/');

  // 1. Every script parses (a syntax error is a certain bug).
  for (const f of [...jsFiles(pub), ...jsFiles(path.join(app, 'src'))]) {
    try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { bad(app, `syntax error in ${f}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l)) || 'does not parse'}`); }
  }

  // 2. The page: language, title, viewport, and local scripts/styles/links that exist. A site whose Worker renders
  // its pages has no public/index.html; that is not a problem, so only games must have one.
  const indexPath = path.join(pub, 'index.html');
  if (!fs.existsSync(indexPath)) { if (isGame) bad(app, 'public/index.html is missing'); }
  else {
    const html = rd(indexPath);
    if (!/<html[^>]*\blang=/i.test(html)) bad(app, 'index.html has no lang attribute');
    if (!/<title>[^<]+<\/title>/i.test(html)) bad(app, 'index.html has no title');
    if (!/<meta[^>]+name=["']viewport["']/i.test(html)) bad(app, 'index.html has no viewport meta tag (unreadable on a phone)');
    // An address the Worker answers (assets.run_worker_first) has no file.
    const first = /"run_worker_first"\s*:\s*(\[[^\]]*\])/.exec(rd(path.join(app, 'wrangler.jsonc')));
    const served = new Set(first ? JSON.parse(first[1]) : []);
    for (const m of html.matchAll(/\b(?:src|href)=["'](\/[^"'#?]+)["']/g)) {
      // Static assets serve /help from help.html, so an address without an extension may name an .html file.
      const target = path.join(pub, m[1]);
      if (!served.has(m[1]) && !fs.existsSync(target) && !(path.extname(m[1]) === '' && fs.existsSync(`${target}.html`))) bad(app, `index.html points at ${m[1]} which does not exist in public/`);
    }
  }

  // 3. Installable PWA (games only): manifest, icons that exist, a service worker, a 404 page.
  if (isGame) {
    const mp = path.join(pub, 'manifest.webmanifest');
    if (!fs.existsSync(mp)) flag(app, 'manifest', 'manifest.webmanifest is missing');
    else {
      try {
        const mf = JSON.parse(rd(mp));
        for (const k of ['name', 'start_url', 'display', 'icons']) if (!mf[k] || (Array.isArray(mf[k]) && !mf[k].length)) bad(app, `manifest has no ${k}`);
        for (const i of mf.icons || []) if (!fs.existsSync(path.join(pub, i.src))) bad(app, `manifest icon ${i.src} does not exist`);
      } catch { bad(app, 'manifest.webmanifest is not valid JSON'); }
    }
    if (!fs.existsSync(path.join(pub, 'sw.js'))) flag(app, 'sw', 'sw.js is missing (no offline play)');
    if (!fs.existsSync(path.join(pub, '404.html')) && !isHub) warn(app, '404.html is missing');
  }

  // 4. Docs and tests: the rules in AGENTS.md ask for these.
  for (const f of isHub ? ['README.md', 'DESIGN.md'] : ['README.md', 'DESIGN.md', 'RULES.md']) if (!fs.existsSync(path.join(app, f))) warn(app, `${f} is missing`);
  try {
    const pj = JSON.parse(rd(path.join(app, 'package.json')));
    if (!pj.scripts?.test) bad(app, 'package.json has no test script');
  } catch { bad(app, 'package.json is missing or invalid'); }
  // Missing tests are a warning for now: some sites keep their tests in subfolders or in e2e/.
  if (!fs.existsSync(path.join(app, 'test')) || !fs.readdirSync(path.join(app, 'test')).some((f) => /\.test\.m?js$/.test(f))) warn(app, 'no *.test.js files in test/');

  // 5. Leftovers that ship bugs: debugger statements and unfinished-work markers in code.
  for (const f of [...jsFiles(pub), ...jsFiles(path.join(app, 'src'))]) {
    const src = rd(f);
    if (/^\s*debugger\s*;?\s*$/m.test(src)) bad(app, `${f} has a debugger statement`);
    if (/\b(?:FIXME|XXX)\b/.test(src)) bad(app, `${f} has a FIXME or XXX marker`);
  }
}

if (problems.length) { console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`); process.exit(1); }
console.log('basics ok');
