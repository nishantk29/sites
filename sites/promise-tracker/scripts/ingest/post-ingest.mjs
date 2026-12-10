#!/usr/bin/env node
// POST the built NYC roster to the Worker's /ingest endpoint (no Congress data).
// Reads INGEST_TOKEN and INGEST_URL from the environment (repo secret in CI,
// never written to files). Usage:
//   INGEST_TOKEN=... INGEST_URL=https://receipts.hatethespurs.com/ingest \
//     node scripts/ingest/post-ingest.mjs

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildIndexes } from '../roster/indexes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'));
}

/** NYC officials only. Members of Congress are never posted. */
export function rosterPayload(dir = join(ROOT, 'data', 'roster')) {
  const members = loadJson(join(dir, 'members.json')).filter((m) => String(m.chamber || '').startsWith('nyc-'));
  const seats = loadJson(join(dir, 'seats.json')).filter((s) => String(s.seatId || '').startsWith('nyc-'));
  const byChamber = {};
  for (const m of members) byChamber[m.chamber] = (byChamber[m.chamber] || 0) + 1;
  return {
    kind: 'roster',
    builtAt: new Date().toISOString(),
    members,
    seats,
    vacancies: [],
    indexes: buildIndexes({ members, seats, vacancies: [] }),
    coverage: { members: members.length, byChamber },
    sources: loadJson(join(dir, 'sources.json')),
  };
}

export async function postIngest({ url, token, payload, fetchFn = fetch }) {
  if (!token) throw new Error('INGEST_TOKEN is not set');
  if (!url) throw new Error('INGEST_URL is not set');
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok) throw new Error(`ingest HTTP ${res.status}: ${text.slice(0, 400)}`);
  return body;
}

async function main() {
  const result = await postIngest({ url: process.env.INGEST_URL, token: process.env.INGEST_TOKEN, payload: rosterPayload() });
  console.log(JSON.stringify(result));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
