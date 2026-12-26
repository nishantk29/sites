// The browser checks' local server (scripts/start-app.mjs): one more try when it does not come up, then fail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './start-app.mjs';

const fake = (answersOn) => {
  const started = [];
  const launch = async () => { const n = started.push({ stopped: false }); return { base: `server${n}`, stop: () => { started[n - 1].stopped = true; }, exited: () => false, said: () => `log ${n}` }; };
  const ping = async (base) => { if (base !== `server${answersOn}`) throw new Error('refused'); };
  return { started, opts: { launch, ping, waits: 2, gap: 0 } };
};

test('a server that never answers is stopped and started once more', async () => {
  const { started, opts } = fake(2);
  assert.equal((await startApp('app', opts)).base, 'server2');
  assert.deepEqual(started.map((s) => s.stopped), [true, false]);
});

test('two dead starts fail the check', async () => {
  const { started, opts } = fake(0);
  await assert.rejects(startApp('app', opts), /did not start/);
  assert.deepEqual(started.map((s) => s.stopped), [true, true]);
});
