#!/usr/bin/env node
// In-process stand-in for the Workers free-plan 10 ms CPU budget.
// Renders a Senator, House member, delegate, Council member, and the
// sourced mayor page, including official votes/bills, and fails if any
// sample is over the budget. This is wall time on the build machine, so
// the limit is set a little under 10 ms.

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderTracker, renderIndex } from '../src/render.js';
import { rosterToPerson } from '../src/member-page.js';
import { votesForMember } from '../src/roster-data.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET_MS = 8;

function load(p) { return JSON.parse(readFileSync(p, 'utf8')); }

function pickMembers() {
  const members = load(join(ROOT, 'data', 'roster', 'members.json'));
  const senator = members.find((m) => m.chamber === 'senate');
  const house = members.find((m) => m.chamber === 'house' && m.chamberRole !== 'delegate');
  const delegate = members.find((m) => m.chamberRole === 'delegate');
  const council = members.find((m) => m.chamber === 'nyc-city-council');
  const mayor = members.find((m) => m.id === 'zohran-mamdani');
  return { senator, house, delegate, council, mayor };
}

function loadShard(dir, id) {
  const p = join(dir, `${id}.json`);
  return existsSync(p) ? load(p) : null;
}

const allVotes = existsSync(join(ROOT, 'data', 'congress', 'votes.json'))
  ? load(join(ROOT, 'data', 'congress', 'votes.json'))
  : [];

function pageData(id) {
  const pos = loadShard(join(ROOT, 'data', 'congress', 'votes-by-member'), id) || {};
  const publicBills = loadShard(join(ROOT, 'public', 'data', 'congress', 'bills-for-member'), id);
  const votes = votesForMember(allVotes, { [id]: pos }, id);
  return { votes, bills: publicBills || { sponsor: [], cosponsor: [] } };
}

function timeMs(fn) {
  const t0 = performance.now();
  fn();
  return performance.now() - t0;
}

export function run() {
  const picks = pickMembers();
  const missing = Object.entries(picks).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`missing roster fixtures: ${missing.join(', ')}`);

  const mayorPol = load(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'));
  const people = [
    rosterToPerson(picks.senator),
    rosterToPerson(picks.house),
    rosterToPerson(picks.delegate),
    rosterToPerson(picks.council),
    rosterToPerson(picks.mayor, { politician: mayorPol }),
  ];

  const results = [];
  const cases = [
    ['senator', people[0]],
    ['house', people[1]],
    ['delegate', people[2]],
    ['council', people[3]],
    ['mayor', people[4]],
  ];
  // Warm once so the budget measures request work, not first-import costs.
  for (const [, person] of cases) {
    const extra = pageData(person.id);
    renderTracker(person, { q: '', status: '', topic: '', section: '' }, { politicians: people, votes: extra.votes, bills: extra.bills });
  }
  renderIndex(people, { zips: ['11372'] });

  for (const [label, person] of cases) {
    const extra = pageData(person.id);
    const samples = [];
    for (let i = 0; i < 5; i++) {
      samples.push(timeMs(() => renderTracker(person, { q: '', status: '', topic: '', section: '' }, { politicians: people, votes: extra.votes, bills: extra.bills })));
    }
    const median = [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)];
    results.push({ label, id: person.id, votes: (extra.votes || []).length, bills: (extra.bills?.sponsor?.length || 0) + (extra.bills?.cosponsor?.length || 0), ms: Number(median.toFixed(2)), ok: median <= BUDGET_MS });
  }
  const home = [];
  for (let i = 0; i < 5; i++) home.push(timeMs(() => renderIndex(people, { zips: ['11372'] })));
  const homeMs = [...home].sort((a, b) => a - b)[2];
  results.push({ label: 'home (sample of 5 people)', id: '/', votes: 0, bills: 0, ms: Number(homeMs.toFixed(2)), ok: homeMs <= BUDGET_MS });

  const failed = results.filter((r) => !r.ok);
  return { budgetMs: BUDGET_MS, results, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { budgetMs, results, failed } = run();
  for (const r of results) {
    console.log(`${r.ok ? 'ok' : 'FAIL'}  ${r.label} ${r.id}  ${r.ms}ms  (votes ${r.votes}, bills ${r.bills}, budget ${budgetMs}ms)`);
  }
  if (failed.length) {
    console.error(`CPU check failed: ${failed.length} render(s) over the ${budgetMs}ms free-plan budget (10ms limit, ${budgetMs}ms headroom).`);
    process.exit(1);
  }
}
