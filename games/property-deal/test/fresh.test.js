// A new build replaces an old copy by itself on the front page, and never while someone is playing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { keepFresh } from '../public/js/fresh.js';

const target = () => { const on = {}; return { addEventListener: (k, f) => { on[k] = f; }, fire: (k) => on[k]?.() }; };
function phone({ controller = {}, waiting = null } = {}) {
  const reg = Object.assign(target(), { waiting, installing: null, updates: 0, update: async () => { reg.updates += 1; } });
  const serviceWorker = Object.assign(target(), { controller });
  const document = Object.assign(target(), { visibilityState: 'visible' });
  const win = { navigator: { serviceWorker }, document, reloads: 0, location: { reload: () => { win.reloads += 1; } } };
  return { win, reg, sw: serviceWorker, registration: Promise.resolve(reg) };
}
const worker = () => Object.assign(target(), { state: 'installing', sent: [], postMessage(m) { this.sent.push(m.type); } });
const settle = () => new Promise((r) => setTimeout(r));

test('a build that finished downloading is asked to take over', async () => {
  const w = worker();
  const { win, reg, registration } = phone();
  keepFresh({ registration, win });
  await settle();
  reg.installing = w;
  reg.fire('updatefound');
  assert.deepEqual(w.sent, []);
  w.state = 'installed';
  w.fire('statechange');
  assert.deepEqual(w.sent, ['skip-waiting']);
});

test('one that was already waiting takes over at once', async () => {
  const w = worker();
  const { win, registration } = phone({ waiting: w });
  keepFresh({ registration, win });
  await settle();
  assert.deepEqual(w.sent, ['skip-waiting']);
});

test('the front page loads the new build; a game on the table is left alone', () => {
  for (const [idle, reloads] of [[true, 1], [false, 0]]) {
    const { win, sw, registration } = phone();
    keepFresh({ registration, win, idle: () => idle });
    sw.fire('controllerchange');
    assert.equal(win.reloads, reloads);
  }
});

test('the first visit does not reload when its own worker arrives', () => {
  const { win, sw, registration } = phone({ controller: null });
  keepFresh({ registration, win, idle: () => true });
  sw.fire('controllerchange');
  assert.equal(win.reloads, 0);
});

test('a tab left open looks for a new build when it is looked at again', async () => {
  let t = 0;
  const { win, reg, registration } = phone();
  keepFresh({ registration, win, now: () => t });
  await settle();
  t = 10_000;
  win.document.fire('visibilitychange');
  assert.equal(reg.updates, 0);
  t = 3_600_000;
  win.document.fire('visibilitychange');
  assert.equal(reg.updates, 1);
});

test('a refused worker is fine', async () => { keepFresh({ registration: Promise.reject(new Error('refused')), win: phone().win }); await settle(); });
