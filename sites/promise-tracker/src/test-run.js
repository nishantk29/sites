// Test-only trigger: runs the weekly job for ONE politician on demand and
// returns its run log, so a person can check that each source returned data
// without waiting for Monday's cron. It uses the same INGEST_TOKEN check as
// /ingest, writes only candidate records to the QUEUE review namespace, and
// skips the link check and photo search to keep the run small.
// POST /ingest/test-run  Authorization: Bearer <INGEST_TOKEN>  body: { "politician": "<id>" }
import { runJob } from './job.js';
import { checkIngestToken } from './ingest.js';

const NO_STORE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...NO_STORE },
  });
}

export async function handleTestRun(request, env = {}, politicians = []) {
  if (request.method !== 'POST') {
    return new Response('method not allowed', { status: 405, headers: { allow: 'POST', ...NO_STORE } });
  }
  const denied = await checkIngestToken(request, env);
  if (denied) return denied;
  if (!env.QUEUE) return json(503, { error: 'kv is not configured' });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'invalid json' });
  }
  const id = body && typeof body.politician === 'string' ? body.politician : '';
  const one = politicians.filter((p) => p.id === id);
  if (one.length !== 1) return json(400, { error: 'politician must be one known id' });

  const result = await runJob({ env, politicians: one, linkCheck: false, photoSearch: false });
  return json(200, { startedAt: result.startedAt, runs: result.runs });
}
