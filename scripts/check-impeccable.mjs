// Design-detector gate for changed apps: node scripts/check-impeccable.mjs [--rendered] games/<name> sites/<name> [...]
// Source scan (always): runs the Impeccable detector (pinned) over each app's public/ folder. The detector reads
// .impeccable/config.json (choices recorded on purpose, each with its reason) from the folder it runs in, so an app with
// its own config runs from inside the app, and every other app runs from the repo root, where the family config applies.
// Rendered scan (--rendered): starts the app with `wrangler dev --local`, loads each page listed for it in
// scripts/impeccable-pages.json (default: the home page) and scans the page as rendered at 1280x800 and 390x844, so computed
// styles count: a colour held in a CSS variable, server-rendered pages, text measure, layout balance. No production network.
// Every finding is a GitHub warning annotation. Apps listed in scripts/ci-strict.json fail the run when they have any finding.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const VERSION = '4.13.2';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STRICT = new Set(JSON.parse(fs.readFileSync(new URL('./ci-strict.json', import.meta.url), 'utf8')).apps);
const PAGES = JSON.parse(fs.readFileSync(new URL('./impeccable-pages.json', import.meta.url), 'utf8'));
const VIEWPORTS = ['1280x800', '390x844'];
const ENV = { ...process.env, IMPECCABLE_NO_TELEMETRY: '1', DO_NOT_TRACK: '1' };

// Runs the detector; it exits 2 when it finds issues (findings still on stdout) and 1 when the scan failed.
function detect(cwd, args) {
  try {
    return { findings: JSON.parse(execFileSync('npx', ['--yes', `impeccable@${VERSION}`, 'detect', '--json', ...args], { cwd, encoding: 'utf8', env: ENV, maxBuffer: 64 << 20 }) || '[]') };
  } catch (e) {
    const out = e.stdout || '';
    if (out.trim().startsWith('[')) return { findings: JSON.parse(out) };
    return { error: String(e.stderr || e.message).slice(0, 300) };
  }
}

function freePort() {
  return new Promise((resolve) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
}

async function startApp(app) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, app, 'package.json'), 'utf8'));
  if (pkg.scripts?.build) execFileSync('npm', ['run', 'build'], { cwd: path.join(ROOT, app), stdio: 'ignore' });
  const port = await freePort();
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())],
    { cwd: path.join(ROOT, app), stdio: 'ignore', detached: true });
  const base = `http://127.0.0.1:${port}`;
  // If wrangler exits (for example `npx wrangler` with no wrangler installed), stop waiting at once instead of after 60 seconds.
  let exited = null;
  child.on('exit', (code) => { exited = code; });
  for (let i = 0; i < 120 && exited === null; i++) {
    try { await fetch(base + '/'); return { base, stop: () => { try { process.kill(-child.pid); } catch {} } }; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  try { process.kill(-child.pid); } catch {}
  throw new Error(exited !== null ? `wrangler dev exited (code ${exited}) before it answered` : 'wrangler dev did not start in 60 seconds');
}

function report(app, cwd, findings, where = '') {
  for (const f of findings) {
    const file = f.file && !/^https?:/.test(f.file) ? path.relative(ROOT, path.resolve(cwd, f.file)) : `${app}`;
    console.log(`::warning file=${file},line=${Math.max(1, f.line || 1)},title=${app}${where}: ${f.antipattern}::${f.description} (${f.snippet ?? ''})`);
  }
}

const args = process.argv.slice(2);
const rendered = args.includes('--rendered');
let failed = 0;

for (const app of args.filter((a) => !a.startsWith('--'))) {
  let total = 0;
  if (!fs.existsSync(path.join(ROOT, app, 'public'))) { console.log(`${app}: no public/ folder, skipped`); continue; }
  const own = fs.existsSync(path.join(ROOT, app, '.impeccable', 'config.json'));
  const cwd = own ? path.join(ROOT, app) : ROOT;
  const src = detect(cwd, [own ? 'public' : path.join(app, 'public')]);
  if (src.error) { console.log(`::error title=${app}::the design detector failed to run: ${src.error}`); failed++; continue; }
  report(app, cwd, src.findings);
  total += src.findings.length;

  if (rendered && fs.existsSync(path.join(ROOT, app, 'wrangler.jsonc'))) {
    let server;
    try { server = await startApp(app); } catch (e) { console.log(`::warning title=${app}::rendered scan skipped: ${e.message}`); }
    if (server) {
      for (const page of PAGES[app] || ['/']) {
        for (const vp of VIEWPORTS) {
          const r = detect(cwd, ['--viewport', vp, server.base + page]);
          if (r.error) { console.log(`::warning title=${app} ${page} ${vp}::rendered scan failed: ${r.error}`); continue; }
          report(app, cwd, r.findings, ` ${page} ${vp}`);
          total += r.findings.length;
        }
      }
      server.stop();
    }
  }
  console.log(`${app}: ${total} design finding(s)${STRICT.has(app) ? ' (strict: fails the run)' : ''}`);
  if (STRICT.has(app) && total > 0) failed++;
}

if (failed) { console.log(`${failed} app(s) failed the design gate`); process.exit(1); }
