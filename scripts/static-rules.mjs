// Reads an app's public/_headers and public/_redirects the way Cloudflare applies them to files, for the tests.
// Covers what this repo uses: exact paths, one trailing or inner "*" and ":splat". Exact redirects win over "*" ones.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const lines = (dir, name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), 'utf8').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')) : []);
const match = (rule, path) => {
  const m = new RegExp(`^${rule.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('(.*)')}$`).exec(path);
  return m && (m[1] ?? '');
};

// The headers a file at `path` is sent with, names in lower case. A later rule that names the same header adds to it.
export function headersFor(dir, path = '/') {
  const out = {};
  let on = false;
  for (const line of lines(dir, '_headers')) {
    if (/^\S/.test(line)) { on = match(line.trim(), path) !== null; continue; }
    if (!on) continue;
    const [, name, value] = /^\s+([^:]+):\s*(.*)$/.exec(line), key = name.toLowerCase();
    out[key] = out[key] ? `${out[key]}, ${value}` : value;
  }
  return out;
}

// Where `path` is sent: { status, to }, or null when no rule names it. Status 200 serves `to` at the same address.
export function redirectFor(dir, path) {
  const rules = lines(dir, '_redirects').map((l) => l.trim().split(/\s+/));
  for (const [from, to, status = '302'] of [...rules.filter(([f]) => !f.includes('*')), ...rules.filter(([f]) => f.includes('*'))]) {
    const rest = match(from, path);
    if (rest !== null) return { status: Number(status), to: to.replace(':splat', rest) };
  }
  return null;
}
