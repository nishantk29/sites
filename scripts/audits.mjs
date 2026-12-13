// Report-only audits for the audits job in ci.yml (docs/deploying.md, "Audits"). Never fails: it writes JSON to $OUT and a
// Markdown summary to $GITHUB_STEP_SUMMARY.
//   1. unslop-anything (pinned) over each app's source: findings grouped by rule; rules in scripts/unslop-known.json are
//      counted as known noise.
//   2. Lighthouse (pinned), mobile and desktop, against each app started with `wrangler dev --local`, in the cached Playwright
//      Chromium: performance, accessibility, best practices, SEO, LCP, CLS, TBT, against scripts/audit-budgets.json.
// usage: OUT=dir CHROME_PATH=... node scripts/audits.mjs games/hub sites/power ...
//        SKIP_LIGHTHOUSE=1 / SKIP_UNSLOP=1 to run one half.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const UNSLOP = 'unslop-anything@4.0.0';
export const LIGHTHOUSE = 'lighthouse@13.8.0';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = resolve(process.env.OUT || join(root, '.audits'));
const apps = process.argv.slice(2).filter((a) => existsSync(join(root, a, 'wrangler.jsonc')));
const known = JSON.parse(readFileSync(join(root, 'scripts/unslop-known.json'), 'utf8')).noisy;
const budgets = JSON.parse(readFileSync(join(root, 'scripts/audit-budgets.json'), 'utf8'));
const md = [];

// The detector's JSON shape is not pinned down here, so take any object that names a rule and a file.
export function findings(json) {
  const found = [];
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    const rule = v.rule ?? v.ruleId ?? v.rule_id ?? (v.id && (v.file || v.path || v.line) ? v.id : undefined);
    if (typeof rule === 'string' && (v.file || v.path || v.location || v.line)) found.push({ rule, file: v.file || v.path || '' });
    else Object.values(v).forEach(walk);
  };
  walk(json);
  return found;
}

function unslop() {
  md.push(`### unslop-anything (${UNSLOP}, report-only)`, '');
  const dirs = apps.map((a) => (existsSync(join(root, a, 'public')) ? join(a, 'public') : a));
  if (!dirs.length) { md.push('No apps to scan.', ''); return; }
  const r = spawnSync('npx', ['--yes', UNSLOP, 'detect', '--json', ...dirs], { cwd: root, encoding: 'utf8', maxBuffer: 256 << 20, timeout: 180_000 });
  writeFileSync(join(out, 'unslop.json'), r.stdout || '');
  let json;
  try { json = JSON.parse(r.stdout); } catch { md.push(`The detector did not return JSON (exit ${r.status}). ${String(r.stderr || '').slice(0, 300)}`, ''); return; }
  const all = findings(json);
  const rules = new Map();
  for (const f of all) {
    const app = apps.find((a) => f.file.includes(a)) || '';
    const e = rules.get(f.rule) || { n: 0, apps: new Set() };
    e.n++; if (app) e.apps.add(app); rules.set(f.rule, e);
  }
  const rows = [...rules].sort((a, b) => b[1].n - a[1].n);
  const real = rows.filter(([r]) => !known[r]).reduce((s, [, e]) => s + e.n, 0);
  md.push(`${all.length} finding(s) over ${apps.length} app(s): ${real} outside the known-noise list (scripts/unslop-known.json). Delta vs main: not computed yet.`, '');
  if (rows.length) {
    md.push('| Rule | Findings | Known noise | Apps |', '|---|---:|---|---|');
    for (const [rule, e] of rows) md.push(`| ${rule} | ${e.n} | ${known[rule] ? 'yes' : ''} | ${[...e.apps].join(', ')} |`);
  }
  md.push('');
}

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function start(app) {
  const port = await freePort();
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd: join(root, app), stdio: 'ignore', detached: true });
  const base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 160; i++) {
    try { if ((await fetch(base)).status < 500) return { base, stop: () => { try { process.kill(-child.pid); } catch {} } }; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  try { process.kill(-child.pid); } catch {}
  return null;
}

function lighthouse(url, form, file) {
  const flags = ['--yes', LIGHTHOUSE, url, '--quiet', '--output=json', `--output-path=${file}`, '--only-categories=performance,accessibility,best-practices,seo',
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage'];
  if (form === 'desktop') flags.push('--preset=desktop');
  const r = spawnSync('npx', flags, { cwd: root, encoding: 'utf8', timeout: 120_000, env: process.env });
  if (r.status !== 0 || !existsSync(file)) return null;
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const c = (k) => j.categories?.[k]?.score;
  const a = (k) => j.audits?.[k]?.numericValue;
  return { performance: c('performance'), accessibility: c('accessibility'), 'best-practices': c('best-practices'), seo: c('seo'),
    lcp_ms: a('largest-contentful-paint'), cls: a('cumulative-layout-shift'), tbt_ms: a('total-blocking-time') };
}

async function lighthouseAll() {
  md.push(`### Lighthouse (${LIGHTHOUSE}, report-only; budgets in scripts/audit-budgets.json, a miss is marked *)`, '');
  if (!process.env.CHROME_PATH) { md.push('Skipped: no CHROME_PATH.', ''); return; }
  md.push('| App | Form | Perf | A11y | Best | SEO | LCP ms | CLS | TBT ms |', '|---|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const app of apps) {
    const s = await start(app);
    if (!s) { md.push(`| ${app} | | wrangler dev did not start | | | | | | |`); continue; }
    try {
      for (const form of ['mobile', 'desktop']) {
        const res = lighthouse(s.base, form, join(out, `lighthouse-${app.replace('/', '-')}-${form}.json`));
        if (!res) { md.push(`| ${app} | ${form} | lighthouse failed | | | | | | |`); continue; }
        const b = budgets[form];
        const score = (k) => (res[k] == null ? '' : `${Math.round(res[k] * 100)}${res[k] < b[k] ? '*' : ''}`);
        const num = (k, d = 0) => (res[k] == null ? '' : `${res[k].toFixed(d)}${res[k] > b[k] ? '*' : ''}`);
        md.push(`| ${app} | ${form} | ${score('performance')} | ${score('accessibility')} | ${score('best-practices')} | ${score('seo')} | ${num('lcp_ms')} | ${num('cls', 3)} | ${num('tbt_ms')} |`);
      }
    } finally { s.stop(); }
  }
  md.push('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = Date.now();
  mkdirSync(out, { recursive: true });
  try {
    if (!process.env.SKIP_UNSLOP) unslop();
    if (!process.env.SKIP_LIGHTHOUSE) await lighthouseAll();
  } catch (e) { md.push(`Audit error: ${e.message}`); }
  md.push(`Apps: ${apps.join(' ') || '(none)'}. ${((Date.now() - t) / 1000).toFixed(0)} s.`);
  const text = `## Audits (report-only)\n\n${md.join('\n')}\n`;
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  process.exit(0);
}
