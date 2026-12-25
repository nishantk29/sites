// A phone that opens a join link can tap Join before the room's socket is open. The join must wait for the socket and
// then go out once; it used to be dropped, which left the phone on "Joining" for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const start = src.indexOf('function wsTransport');
const fn = src.slice(start, src.indexOf('\n}\n', start) + 2);

function transport(S) {
  const sockets = [];
  class FakeSocket { constructor() { this.readyState = 0; this.sent = []; sockets.push(this); } send(m) { this.sent.push(JSON.parse(m)); } close() {} }
  const names = {
    S, WebSocket: FakeSocket, location: { protocol: 'https:', host: 'x' }, store: { get: () => null, set() {}, del() {} }, KEY: 'k',
    wakeReconnect: () => () => {}, render() {}, toast(m) { S.toasts.push(m); },
  };
  const make = new Function(...Object.keys(names), `${fn}; return wsTransport;`)(...Object.values(names));
  return { sockets, make };
}

const state = () => ({ ui: { autoJoin: null }, toasts: [], render() {}, toast(m) { this.toasts.push(m); } });
const openRoom = (make, S) => make('ABCDEF', () => { const n = S.ui.autoJoin; S.ui.autoJoin = null; return n ? { type: 'hello', join: n } : null; });
const tapJoin = (S, t) => { S.ui.autoJoin = 'Ben'; t.hello(); };

test('a join made before the socket opens is sent once it does, and only once', () => {
  const S = state(); const { sockets, make } = transport(S);
  const t = openRoom(make, S); const ws = sockets[0];
  tapJoin(S, t);
  assert.deepEqual(ws.sent, []);
  ws.readyState = 1; ws.onopen();
  assert.deepEqual(ws.sent.map((m) => [m.type, m.join]), [['hello', 'Ben']]);
  ws.onopen();
  assert.equal(ws.sent.length, 1);
  assert.deepEqual(S.toasts, []);
});

test('a join made on an open socket goes out at once', () => {
  const S = state(); const { sockets, make } = transport(S);
  const t = openRoom(make, S); const ws = sockets[0];
  ws.readyState = 1; ws.onopen();
  assert.deepEqual(ws.sent, []);
  tapJoin(S, t);
  assert.deepEqual(ws.sent.map((m) => [m.type, m.join]), [['hello', 'Ben']]);
});

test('the join form uses it instead of a send that can be dropped', () => {
  assert.match(src, /S\.ui\.autoJoin = name; S\.transport\?\.hello\(\); return;/);
});
