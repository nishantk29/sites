// Take over as host and hand over, end to end over real sockets (no browser).
//   BASE=http://127.0.0.1:8787 node test/e2e/host-takeover.e2e.mjs   # against `npm run dev`
// It waits out the 15 second take over delay once, so it runs for about 20 seconds.
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const WS = BASE.replace(/^http/, 'ws');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, label, info = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${info ? ' (' + info + ')' : ''}`); };

function phone(code, hello) {
  const ws = new WebSocket(`${WS}/ws/${code}`);
  const p = { ws, msgs: [], view: null, last: (type) => p.msgs.filter((m) => m.type === type).at(-1), send: (m) => ws.send(JSON.stringify(m)) };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); p.msgs.push(m); if (m.type === 'view') p.view = m.view; };
  ws.onopen = () => p.send({ type: 'hello', ...hello });
  return p;
}

const { code, hostKey } = await (await fetch(`${BASE}/api/create`, { method: 'POST' })).json();
const host = phone(code, { hostKey }); await wait(400);
host.send({ type: 'addSeat', name: 'Host', isHost: true }); await wait(200);
const ann = phone(code, { join: 'Ann', mid: 'join-ann-0001' }); await wait(400);
const cal = phone(code, { join: 'Cal', mid: 'join-cal-0001' }); await wait(400);
host.send({ type: 'start' }); await wait(400);
check(ann.view?.phase === 'turns' && ann.view.hostAway === null, 'the game started and the host phone is here');

ann.send({ type: 'claimHost' }); await wait(300);
check(/still here/.test(ann.last('error')?.error || ''), 'no take over while the host phone is here');

host.ws.close(); await wait(800);
check(typeof ann.view.hostAway === 'number', 'players see that the host phone dropped', String(ann.view.hostAway));
ann.send({ type: 'claimHost' }); await wait(300);
check(/few seconds/.test(ann.last('error')?.error || ''), 'no take over in the first few seconds');

await wait(15_200);
ann.send({ type: 'claimHost' }); await wait(500);
const key = ann.last('host')?.hostKey;
check(!!key && key !== hostKey, 'Ann takes over and gets a new host key');
check(ann.view?.me.host === true && ann.view.seats.find((s) => s.name === 'Host').where === 'local', 'Ann runs the seats from the host phone');
check(cal.view?.hostAway === null, 'Cal sees a host again');

const old = phone(code, { hostKey }); await wait(500);
check(/Another phone is the Host/.test(old.last('fatal')?.error || ''), 'the old host key no longer works');

const calId = ann.view.seats.find((s) => s.name === 'Cal').id;
ann.send({ type: 'handover', seat: calId }); await wait(600);
check(!!cal.last('host')?.hostKey && cal.view?.me.host === true, 'Ann hands the table to Cal');
check(/Cal is the Host now/.test(ann.last('fatal')?.error || ''), 'Ann’s phone is told Cal is the Host now');
check(cal.view.seats.every((s) => s.where === 'local'), 'every seat is on Cal’s phone');

for (const p of [ann, cal, old]) try { p.ws.close(); } catch { /* closed */ }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
