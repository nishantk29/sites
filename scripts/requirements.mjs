// The requirements ledger: every standing rule or owner ask, one file each in docs/requirements/, named by the date it was
// added and a few words (2026-12-26-front-page-sections.json). One file per rule, so two branches that each add a rule never
// touch the same file. docs/requirements.md is built from them and is not committed.
//
//   npm run build-requirements                     write docs/requirements.md (ignored by git) to read
//   npm run check-requirements                     exit 1 if an entry is malformed or an enforced check path is missing
//   node scripts/requirements.mjs --add "<rule>" --source "<who/when>" [--scope all] [--check <path>] [--status gap|manual|enforced] [--note "<text>"]
//                                                  write a new entry file (status defaults to enforced when --check is given, else gap)
//
// Entry: { rule, source, scope (all | sites | games | an app folder), check (a path in the repo, or null),
//          status: "enforced" | "gap" | "manual", note }. Its id is the file name. Rules from before one-file-each also keep
//          their old number as "id" (R-001), so references to them still resolve; new rules get no number.
//   enforced  a test or script fails when the rule breaks; check must be a path that a GitHub workflow runs
//   manual    a person checks it (review, looking at the live page); check may name the nearest script
//   gap       nothing checks it yet; always listed in the .md and counted in the check output
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runner } from './check-runs.mjs';

export const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const DIR = 'docs/requirements';
export const OLD_FILE = 'docs/requirements.json';
export const MD_FILE = 'docs/requirements.md';
export const STATUSES = ['enforced', 'gap', 'manual'];
export const LAST_NUMBERED = 296;
const NAME = /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.json$/;
const FIELDS = ['rule', 'source', 'scope', 'check', 'status', 'note'];

// Numbered rules first, in number order, then the rest by file name (so by date).
const number = (id) => (/^R-\d+$/.test(id) ? Number(id.slice(2)) : Infinity);

export function load(base = root) {
  const dir = join(base, DIR);
  const entries = (existsSync(dir) ? readdirSync(dir) : []).sort().map((file) => {
    let e;
    try { e = JSON.parse(readFileSync(join(dir, file), 'utf8')); } catch (err) { throw new Error(`${DIR}/${file}: ${err.message}`); }
    return { ...e, id: e.id ?? file.replace(/\.json$/, ''), file };
  });
  return { entries: entries.sort((a, b) => number(a.id) - number(b.id) || (a.file < b.file ? -1 : 1)) };
}

export function validate(data, base = root) {
  const problems = [];
  const es = data?.entries;
  if (!Array.isArray(es)) return ['entries must be an array'];
  const ids = new Set();
  const runs = existsSync(join(base, '.github/workflows')) ? runner(base) : () => true;
  es.forEach((e, i) => {
    const at = e?.id || `entry ${i + 1}`;
    if (!NAME.test(e?.file || '')) problems.push(`${at}: the file name must be a date and a few words, like 2026-12-26-front-page-sections.json`);
    else if (e.id !== e.file.slice(0, -5) && !(/^R-\d{3}$/.test(e.id) && number(e.id) <= LAST_NUMBERED)) problems.push(`${at}: a new rule has no "id"; the file name is its id`);
    if (ids.has(e.id)) problems.push(`${at}: duplicate id`);
    ids.add(e.id);
    for (const k of ['rule', 'source', 'scope']) if (typeof e[k] !== 'string' || !e[k].trim()) problems.push(`${at}: ${k} is required`);
    if (typeof e.note !== 'string') problems.push(`${at}: note must be a string (may be empty)`);
    if (!e.status) problems.push(`${at}: status is required`);
    else if (!STATUSES.includes(e.status)) problems.push(`${at}: status must be one of ${STATUSES.join(', ')}`);
    if (e.check !== null && typeof e.check !== 'string') problems.push(`${at}: check must be a path or null`);
    if (e.status === 'enforced' && !e.check) problems.push(`${at}: enforced needs a check path`);
    if (e.status === 'gap' && e.check) problems.push(`${at}: a gap has no check; use manual or enforced`);
    if (e.check && e.status !== 'gap' && !existsSync(join(base, e.check))) problems.push(`${at}: check path does not exist: ${e.check}`);
    else if (e.status === 'enforced' && e.check && !runs(e.check)) problems.push(`${at}: no workflow runs ${e.check}, so this is "manual", not "enforced"`);
  });
  return problems;
}

export const counts = (data) => Object.fromEntries(STATUSES.map((s) => [s, data.entries.filter((e) => e.status === s).length]));
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function render(data) {
  const c = counts(data);
  const L = ['# Requirements ledger', '',
    'BUILT from the files in `docs/requirements/` by `npm run build-requirements`. Not committed: edit the entry files, not this.',
    'Add a rule: `node scripts/requirements.mjs --add "<rule>" --source "owner ask <date>" --check <path>`. Rules for agents: AGENTS.md, "Requirements ledger".', '',
    `**${data.entries.length} entries: ${c.enforced} enforced, ${c.manual} manual, ${c.gap} gap (nothing checks these yet).**`, ''];
  const gaps = data.entries.filter((e) => e.status === 'gap');
  L.push('## Gaps', '');
  if (!gaps.length) L.push('None.', '');
  else { for (const e of gaps) L.push(`- **${e.id}** (${e.scope}) ${e.rule}${e.note ? ` ${e.note}` : ''}`); L.push(''); }
  L.push('## All entries', '', '| ID | Rule | Source | Scope | Status | Check | Note |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const e of data.entries) L.push(`| ${e.id} | ${cell(e.rule)} | ${cell(e.source)} | ${cell(e.scope)} | ${e.status} | ${e.check ? '`' + e.check + '`' : ''} | ${cell(e.note)} |`);
  return L.join('\n') + '\n';
}

export function check(base = root) {
  const data = load(base);
  const problems = validate(data, base);
  if (existsSync(join(base, OLD_FILE))) problems.push(`${OLD_FILE} is the old one-file ledger: after merging main, run npm run regen -- --resolve`);
  return { data, problems };
}

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').split(/[^a-z0-9]+/).filter(Boolean);

// A free file name for a rule: the date and its first words, more of them if two rules start alike.
export function fileName(rule, date, taken) {
  const words = slug(rule);
  for (let n = Math.min(6, words.length); n <= words.length; n++) {
    const name = `${date}-${words.slice(0, n).join('-').slice(0, 80).replace(/-$/, '')}.json`;
    if (!taken.has(name)) return name;
  }
  for (let i = 2; ; i++) { const name = `${date}-${words.slice(0, 6).join('-') || 'rule'}-${i}.json`; if (!taken.has(name)) return name; }
}

const today = () => new Date().toISOString().slice(0, 10);

export function add(data, { rule, source, scope = 'all', check: chk = null, status, note = '', date = today() }) {
  const file = fileName(rule, date, new Set(data.entries.map((e) => e.file)));
  const e = { id: file.slice(0, -5), file, rule, source, scope, check: chk, status: status || (chk ? 'enforced' : 'gap'), note };
  return { ...data, entries: [...data.entries, e] };
}

export function write(entry, base = root) {
  const body = {};
  if (entry.id !== entry.file.slice(0, -5)) body.id = entry.id;
  for (const k of FIELDS) if (k in entry) body[k] = entry[k];
  mkdirSync(join(base, DIR), { recursive: true });
  writeFileSync(join(base, DIR, entry.file), JSON.stringify(body, null, 2) + '\n');
}

// A branch from before one-file-each still has its changes in docs/requirements.json. Carry what the branch added, edited or
// removed (against the merge base) into the entry files that came from main. Nothing is written if any change clashes.
export function carryOver(baseText, branchText, root_ = root) {
  const [was, mine] = [baseText, branchText].map((t) => JSON.parse(t || '{"entries":[]}').entries);
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const now = load(root_).entries;
  const old = new Map(was.map((e) => [e.id, e]));
  const current = new Map(now.map((e) => [e.id, e]));
  const rules = new Set(now.map((e) => e.rule));
  let data = { entries: now };
  const writes = [], removes = [], added = [], clashes = [];
  for (const e of mine) {
    const before = old.get(e.id);
    if (!before) {
      if (rules.has(e.rule)) continue;
      const date = e.source.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? today();
      data = add(data, { ...e, date });
      const entry = data.entries.at(-1);
      writes.push(entry);
      added.push(`${e.id} -> ${entry.file}`);
      continue;
    }
    if (same(e, before)) continue;
    const main = current.get(e.id);
    if (!main) { clashes.push(`${e.id} (edited here, removed on main)`); continue; }
    const out = { ...main };
    for (const k of FIELDS) {
      if (same(e[k], before[k]) || same(e[k], main[k])) continue;
      if (!same(main[k], before[k])) clashes.push(`${e.id} ${k}`);
      else out[k] = e[k];
    }
    writes.push(out);
  }
  const kept = new Set(mine.map((e) => e.id));
  for (const [id, before] of old) {
    const main = current.get(id);
    if (kept.has(id) || !main) continue;
    if (FIELDS.some((k) => !same(main[k], before[k]))) clashes.push(`${id} (removed here, edited on main)`);
    else removes.push(main.file);
  }
  if (!clashes.length) {
    for (const e of writes) write(e, root_);
    for (const f of removes) rmSync(join(root_, DIR, f));
  }
  return { added, clashes, files: clashes.length ? [] : [...writes.map((e) => e.file), ...removes].map((f) => `${DIR}/${f}`) };
}

function main(argv) {
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  if (argv.includes('--add')) {
    const rule = opt('--add'), source = opt('--source');
    if (!rule || !source) { console.error('usage: --add "<rule>" --source "<who/when>" [--scope] [--check] [--status] [--note]'); return 1; }
    const data = add(load(), { rule, source, scope: opt('--scope'), check: opt('--check') ?? null, status: opt('--status'), note: opt('--note') });
    const problems = validate(data);
    if (problems.length) { console.error(problems.join('\n')); return 1; }
    const entry = data.entries.at(-1);
    write(entry);
    console.log(`Added ${DIR}/${entry.file} (${entry.status}).`);
    return 0;
  }
  if (argv.includes('--check')) {
    const { data, problems } = check();
    const c = counts(data);
    console.log(`Requirements ledger: ${data.entries.length} entries, ${c.enforced} enforced, ${c.manual} manual, ${c.gap} GAP (unchecked; npm run build-requirements lists them).`);
    if (problems.length) { console.log(problems.map((p) => `- ${p}`).join('\n')); return 1; }
    return 0;
  }
  const data = load();
  const problems = validate(data);
  if (problems.length) { console.error(problems.join('\n')); return 1; }
  writeFileSync(join(root, MD_FILE), render(data));
  console.log(`Wrote ${MD_FILE} (${data.entries.length} entries).`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
