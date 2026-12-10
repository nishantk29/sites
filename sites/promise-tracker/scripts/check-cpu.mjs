#!/usr/bin/env node
// In-process stand-in for the Workers free-plan 10 ms CPU budget.
// Renders a borough president, a Council member, the sourced mayor page and
// the home page, and fails if any sample is over the budget. This is wall time
// on the build machine, so the limit is set a little under 10 ms.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderTracker, renderIndex } from '../src/render.js';
import { mergePeople, rosterToPerson } from '../src/member-page.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET_MS = 8;

function load(p) { return JSON.parse(readFileSync(p, 'utf8')); }

function timeMs(fn) {
  const t0 = performance.now();
  fn();
  return performance.now() - t0;
}

export function run() {
  const members = load(join(ROOT, 'data', 'roster', 'members.json'));
  const picks = {
    borough: members.find((m) => m.chamber === 'nyc-borough-president'),
    council: members.find((m) => m.chamber === 'nyc-city-council'),
    mayor: members.find((m) => m.id === 'zohran-mamdani'),
  };
  const missing = Object.entries(picks).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`missing roster fixtures: ${missing.join(', ')}`);

  const mayorPol = load(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'));
  const cases = [
    ['borough president', rosterToPerson(picks.borough)],
    ['council', rosterToPerson(picks.council)],
    ['mayor', rosterToPerson(picks.mayor, { politician: mayorPol })],
  ];
  const people = cases.map(([, p]) => p);
  const filters = { q: '', status: '', topic: '', section: '' };

  // Warm once so the budget measures request work, not first-import costs.
  for (const [, person] of cases) renderTracker(person, filters, { politicians: people });
  const roster = mergePeople([mayorPol], members);
  renderIndex(roster, { zips: ['11372'] });

  const results = [];
  for (const [label, person] of cases) {
    const samples = [];
    for (let i = 0; i < 5; i++) samples.push(timeMs(() => renderTracker(person, filters, { politicians: people })));
    const median = [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)];
    results.push({ label, id: person.id, ms: Number(median.toFixed(2)), ok: median <= BUDGET_MS });
  }
  const cold = [];
  // Cold: a fresh array each time, so the per-isolate score/sort cache is rebuilt (first request).
  for (let i = 0; i < 5; i++) { const fresh = [...roster]; cold.push(timeMs(() => renderIndex(fresh, { zips: ['11372'], q: 'brooklyn', office: 'council' }))); }
  const coldMs = [...cold].sort((a, b) => a - b)[2];
  results.push({ label: `home, cold (${roster.length} people, search + filter)`, id: '/', ms: Number(coldMs.toFixed(2)), ok: coldMs <= BUDGET_MS });
  const warm = [];
  for (let i = 0; i < 5; i++) warm.push(timeMs(() => renderIndex(roster, { zips: ['11372'] })));
  const warmMs = [...warm].sort((a, b) => a - b)[2];
  results.push({ label: `home, warm (${roster.length} people)`, id: '/', ms: Number(warmMs.toFixed(2)), ok: warmMs <= BUDGET_MS });

  const failed = results.filter((r) => !r.ok);
  return { budgetMs: BUDGET_MS, results, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { budgetMs, results, failed } = run();
  for (const r of results) console.log(`${r.ok ? 'ok' : 'FAIL'}  ${r.label} ${r.id}  ${r.ms}ms  (budget ${budgetMs}ms)`);
  if (failed.length) {
    console.error(`CPU check failed: ${failed.length} render(s) over the ${budgetMs}ms free-plan budget (10ms limit, ${budgetMs}ms headroom).`);
    process.exit(1);
  }
}
