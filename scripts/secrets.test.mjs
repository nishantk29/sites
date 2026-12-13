// R-057: no secrets committed. Scans every tracked text file for well-known key shapes (OpenAI/Stripe 'sk-', AWS 'AKIA', GitHub,
// Slack and Google tokens, private key blocks), for a quoted high-entropy value assigned to a key/token/secret/password name,
// and for committed env files (.env, .dev.vars, *.pem, id_rsa). False positives go in scripts/secrets-known.json as
// { file, match (a prefix of the hit), reason }; the list may only shrink.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, trackedFiles, read } from './repo-files.mjs';

const SHAPES = [
  /\bsk-[A-Za-z0-9_-]{20,}/g, /\bAKIA[0-9A-Z]{16}\b/g, /-----BEGIN [A-Z ]*PRIVATE KEY-----/g, /\bgh[pousr]_[A-Za-z0-9]{36}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g, /\bxox[abprs]-[A-Za-z0-9-]{10,}/g, /\bAIza[0-9A-Za-z_-]{35}/g, /\bsk_live_[0-9a-zA-Z]{20,}/g,
];
const ASSIGNED = /(?:key|token|secret|password|passwd)["']?\s*[:=]\s*["']([A-Za-z0-9+/_=-]{24,})["']/gi;
const SECRET_FILE = /(^|\/)(\.env(\..+)?|\.dev\.vars(\..+)?|[^/]+\.pem|id_rsa[^/]*)$/;
const SAFE_FILE = /\.(example|sample|template)$/;

const entropy = (s) => { const f = {}; for (const c of s) f[c] = (f[c] || 0) + 1; return -Object.values(f).reduce((a, n) => a + (n / s.length) * Math.log2(n / s.length), 0); };

export function findSecrets(text) {
  const out = [];
  for (const re of SHAPES) for (const m of text.matchAll(re)) out.push(m[0]);
  for (const m of text.matchAll(ASSIGNED)) if (entropy(m[1]) >= 3.5 && !/^[a-z_-]+$/i.test(m[1])) out.push(m[0]);
  return out;
}

export function scan(base = ROOT) {
  const out = [];
  for (const f of trackedFiles(base)) {
    if (SECRET_FILE.test(f) && !SAFE_FILE.test(f)) out.push({ file: f, hit: '(secret-bearing file name)' });
    if (f === 'scripts/secrets.test.mjs') continue; // holds its own fixtures below
    for (const hit of findSecrets(read(base, f))) out.push({ file: f, hit });
  }
  return out;
}

const known = JSON.parse(readFileSync(join(ROOT, 'scripts/secrets-known.json'), 'utf8')).known;
const isKnown = (h) => known.some((k) => k.file === h.file && h.hit.startsWith(k.match));

test('the scanner catches each kind of secret and ignores ordinary text', () => {
  const fake = (p, n) => p + 'aB3'.repeat(n);
  for (const s of [fake('sk-', 10), 'AKIA' + 'ABCDEFGH12345678', '-----BEGIN RSA PRIVATE KEY-----', fake('ghp_', 12), 'apiKey = "Zx9fQ2mK7vLp3NwT8yRb5HcJ1dGs"']) {
    assert.ok(findSecrets(s).length, `should catch: ${s.slice(0, 12)}...`);
  }
  assert.deepEqual(findSecrets('const token = "abcdefghijklmnopqrstuvwxyz"; a risk-free task-list'), []);
});

test('no secret or secret-bearing file is committed, outside the known list', () => {
  const hits = scan();
  const fresh = hits.filter((h) => !isKnown(h)).map((h) => `${h.file}: ${h.hit.slice(0, 16)}...`);
  assert.deepEqual(fresh, [], `Remove the secret (and rotate it), or list a false positive in scripts/secrets-known.json:\n${fresh.join('\n')}`);
  const stale = known.filter((k) => !hits.some((h) => h.file === k.file && h.hit.startsWith(k.match))).map((k) => k.file);
  assert.deepEqual(stale, [], `Matches gone; remove from scripts/secrets-known.json: ${stale.join(', ')}`);
});
