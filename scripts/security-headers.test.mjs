// Repo-level security headers check (docs/design-standard.md, "Security headers"). For every games/* and sites/* app with a
// wrangler.jsonc, find where its response headers are set (worker source under src/ or scripts/, or a _headers file under
// public/) and assert the four baseline headers are there:
//   Strict-Transport-Security, X-Content-Type-Options: nosniff, Referrer-Policy, and a Content-Security-Policy with frame-ancestors.
// The apps that fail today are listed in scripts/security-headers-known.json with a reason. That list may only shrink: a
// listed app that now passes fails this test until it is removed, and a new gap fails it until it is fixed.
// No app's worker is rewritten here; the fix for each app lives in that app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const known = JSON.parse(readFileSync(join(root, 'scripts/security-headers-known.json'), 'utf8')).known;

const CHECKS = {
  'Strict-Transport-Security': (t) => /strict-transport-security/i.test(t),
  'X-Content-Type-Options nosniff': (t) => /x-content-type-options['"]?\s*[:,]\s*['"]?nosniff/i.test(t),
  'Referrer-Policy': (t) => /referrer-policy/i.test(t),
  // the CSP header name and a frame-ancestors directive both appear (a worker may keep the policy string in its own module)
  'Content-Security-Policy frame-ancestors': (t) => /content-security-policy/i.test(t) && /frame-ancestors/i.test(t),
};

// Every app with a wrangler.jsonc, as games/<name> or sites/<name>.
export function apps(base = root) {
  const out = [];
  for (const top of ['games', 'sites']) {
    const dir = join(base, top);
    if (!existsSync(dir)) continue;
    for (const n of readdirSync(dir).sort()) {
      const app = join(dir, n);
      if (statSync(app).isDirectory() && existsSync(join(app, 'wrangler.jsonc'))) out.push(`${top}/${n}`);
    }
  }
  return out;
}

// The files where an app sets its headers: worker source, its build/embed scripts, and any _headers file under public/.
function headerSources(app, base = root) {
  const files = [];
  const walk = (dir, pick) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.') || e.name === 'test' || e.name === 'e2e') continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p, pick);
      else if (pick(p)) files.push(p);
    }
  };
  walk(join(base, app, 'src'), (p) => /\.(m?[jt]s)$/.test(p));
  walk(join(base, app, 'scripts'), (p) => /\.(m?[jt]s)$/.test(p) && !/\.test\./.test(p));
  walk(join(base, app, 'public'), (p) => p.endsWith('_headers'));
  return files.map((f) => readFileSync(f, 'utf8')).join('\n');
}

// Which of the four baseline headers an app sets. Returns the missing names (empty when it passes).
export function missingHeaders(app, base = root) {
  const text = headerSources(app, base);
  return Object.entries(CHECKS).filter(([, ok]) => !ok(text)).map(([name]) => name);
}

const all = apps();

test('every games/* and sites/* app with a wrangler.jsonc is covered, and the known list names real apps', () => {
  assert.ok(all.length >= 20, `expected the repo's apps, found ${all.length}`);
  for (const k of known) assert.ok(all.includes(k.app), `known list names ${k.app}, which is not an app with a wrangler.jsonc`);
});

test('known entries have a reason and the headers they miss', () => {
  for (const k of known) {
    assert.ok(k.reason && k.reason.length > 10, `${k.app} needs a reason`);
    assert.ok(Array.isArray(k.missing) && k.missing.length > 0, `${k.app} lists the headers it misses`);
  }
});

test('every app sets the baseline security headers, or is listed as known with a reason', () => {
  const failing = [];
  for (const app of all) {
    const miss = missingHeaders(app);
    const entry = known.find((k) => k.app === app);
    if (miss.length && !entry) failing.push(`${app} is missing ${miss.join(', ')} (fix it, or list it in scripts/security-headers-known.json with a reason)`);
    if (!miss.length && entry) failing.push(`${app} now sets every baseline header: remove it from scripts/security-headers-known.json`);
    if (miss.length && entry) {
      const stale = entry.missing.filter((m) => !miss.includes(m)).concat(miss.filter((m) => !entry.missing.includes(m)));
      if (stale.length) failing.push(`${app} known entry is out of date for ${stale.join(', ')}: update its missing list`);
    }
  }
  assert.deepEqual(failing, []);
});

test('the Receipts worker (sites/promise-tracker) sets HSTS and a Permissions-Policy that denies camera, microphone, payment and geolocation', () => {
  const src = readFileSync(join(root, 'sites/promise-tracker/src/app.js'), 'utf8');
  assert.match(src, /'strict-transport-security': 'max-age=31536000'/);
  assert.match(src, /'permissions-policy': 'camera=\(\), microphone=\(\), payment=\(\), geolocation=\(\)'/);
});

test('nyc-trains keeps geolocation (its map uses it) and denies camera, microphone and payment', () => {
  const src = readFileSync(join(root, 'sites/nyc-trains/src/worker.js'), 'utf8');
  assert.match(src, /'permissions-policy': 'camera=\(\), microphone=\(\), payment=\(\)'/);
});
