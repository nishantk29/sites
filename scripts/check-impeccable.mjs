// Design-detector gate for changed apps: node scripts/check-impeccable.mjs games/<name> [...]
// Runs the Impeccable detector (pinned) on each app's public/ folder, from inside the app, so an app's own
// .impeccable/config.json (choices recorded on purpose, each with its reason) applies. Every finding is a GitHub warning annotation.
// Apps listed in scripts/ci-strict.json fail the run when they have any finding (same ratchet as the browser smoke test).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const VERSION = '4.13.2';
const STRICT = new Set(JSON.parse(fs.readFileSync(new URL('./ci-strict.json', import.meta.url), 'utf8')).apps);
let failed = 0;

for (const app of process.argv.slice(2)) {
  const pub = path.join(app, 'public');
  if (!fs.existsSync(pub)) { console.log(`${app}: no public/ folder, skipped`); continue; }
  let out;
  try {
    out = execFileSync('npx', ['--yes', `impeccable@${VERSION}`, 'detect', '--json', 'public'], {
      cwd: app, encoding: 'utf8', env: { ...process.env, IMPECCABLE_NO_TELEMETRY: '1', DO_NOT_TRACK: '1' }, maxBuffer: 64 << 20,
    });
  } catch (e) {
    // The detector exits non-zero when it finds issues; the findings are still on stdout.
    out = e.stdout || '';
    if (!out.trim().startsWith('[')) {
      console.log(`::error title=${app}::the design detector failed to run: ${String(e.stderr || e.message).slice(0, 300)}`);
      failed++;
      continue;
    }
  }
  const findings = JSON.parse(out || '[]');
  for (const f of findings) {
    const file = path.relative(process.cwd(), path.resolve(app, f.file));
    console.log(`::warning file=${file},line=${Math.max(1, f.line || 1)},title=${app}: ${f.antipattern}::${f.description} (${f.snippet ?? ''})`);
  }
  console.log(`${app}: ${findings.length} design finding(s)${STRICT.has(app) ? ' (strict: fails the run)' : ''}`);
  if (STRICT.has(app) && findings.length > 0) failed++;
}

if (failed) { console.log(`${failed} app(s) failed the design gate`); process.exit(1); }
