// The TV: makes a room by itself (nothing to type), shows the code, then whatever the game puts on the big screen.
// It only watches; the phones do everything. It comes back to the same room after a reload.
//
// The picture is laid out once, 1280 by 720, and scaled to fit the screen, so a scene looks the same on a laptop and
// on a 4K TV and the type stays on the family scale.
import { connect } from '../rooms/net.js';
import { joinUrl } from '../rooms/client.js';
import { awake } from '../rooms/device.js';
import { qrSvg } from '../rooms/qr.js';
import { h, heard, scenes } from './ui.js';
import { setStageScale } from './stage.js';
import { CATALOG, info } from './games/catalog.js';
import { tvScene as lines } from './games/lines-tv.js';
import { tvScene as hands } from './games/hands-tv.js';
import { tvScene as words } from './games/words-tv.js';

const GAME_SCENES = { lines, hands, words };
const W = 1280, H = 720;

export function runTv(app, { onClose, store }) {
  let conn = null, view = null, closed = false, wake = 0;
  awake(true);
  document.body.classList.add('fr-tv-on');

  const canvas = h('div', { class: 'fr-canvas' });
  const note = h('p', { class: 'fr-tvnote', role: 'status' });
  const full = h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {})) }, 'Full screen');
  const close = h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { stop(); onClose(); } }, 'Close the TV view');
  const tools = h('div', { class: 'fr-tvtools' }, document.documentElement.requestFullscreen ? full : null, close);
  const main = h('main', { class: 'fr-tv', id: 'main' }, canvas, note, tools);
  app.replaceChildren(main);
  const stage = scenes(canvas);

  const fit = () => {
    const scale = Math.min(innerWidth / W, innerHeight / H);
    setStageScale(scale);
    canvas.style.transform = `translate(-50%, -50%) scale(${scale})`;
    for (const c of canvas.querySelectorAll('canvas')) c.dataset.zoom = scale;
    if (view) draw();
  };
  const stir = () => { main.classList.add('is-awake'); clearTimeout(wake); wake = setTimeout(() => main.classList.remove('is-awake'), 3000); };
  addEventListener('resize', fit);
  addEventListener('pointermove', stir);
  addEventListener('keydown', stir);
  const sync = () => { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; };
  document.addEventListener('fullscreenchange', sync);

  function stop() {
    closed = true; conn?.close(); awake(false); stage.clear();
    document.body.classList.remove('fr-tv-on');
    removeEventListener('resize', fit); removeEventListener('pointermove', stir); removeEventListener('keydown', stir);
    document.removeEventListener('fullscreenchange', sync);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  async function open() {
    let code = store.load()?.code || null;
    try {
      if (code && !(await (await fetch(`/api/room/${code}`)).json()).exists) code = null;
      if (!code) {
        const res = await fetch('/api/create', { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        code = data.code;
      }
      store.save({ code });
    } catch { return fail(); }
    if (closed) return;
    conn = connect({
      code,
      hello: () => ({ type: 'screen' }),
      onState: (m) => { heard(m.now); view = m; store.save({ code }); draw(); },
      onFatal: () => { store.clear(); if (!closed) open(); },
      onStatus: (s) => { note.textContent = s === 'offline' ? 'Reconnecting.' : ''; },
    });
  }

  function fail() {
    stage.show({ key: 'fail', make: () => ({ el: h('section', { class: 'fr-wait' }, h('h1', {}, 'A room needs an internet connection'),
      h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: () => { stage.clear(); waiting(); open(); } }, 'Try again')) }) });
  }
  const waiting = () => stage.show({ key: 'wait', make: () => ({ el: h('section', { class: 'fr-wait' }, h('p', { role: 'status' }, 'Opening a room.')) }) });

  function draw() {
    if (closed) return;
    const g = view.phase === 'play' ? view.game : null;
    canvas.dataset.game = g ? g.id : 'lobby';
    const scene = g && GAME_SCENES[g.id] ? GAME_SCENES[g.id](view) : lobbyScene(view);
    stage.show(scene, view, g ? g.id : 'lobby');
  }

  fit(); waiting(); open();
  return { stop };
}

function lobbyScene() {
  return { key: 'lobby', make(view) {
    const l = view.lobby;
    const qr = h('div', { class: 'fr-join__qr' });
    qr.innerHTML = qrSvg(joinUrl(l.code), `QR code to join room ${l.code}`); // our own SVG; the code is letters A to Z
    const people = h('ul', { class: 'fr-people', 'aria-label': 'Players' });
    const title = h('h1', { class: 'fr-lobby__title' });
    const hint = h('p', { class: 'fr-lobby__hint' });
    const pickName = h('b', {});
    const pickLine = h('span', {});
    const games = h('ul', { class: 'fr-picks', 'aria-label': 'Games' });
    const el = h('section', { class: 'fr-split fr-lobby' },
      h('div', { class: 'fr-field fr-join' },
        h('p', { class: 'fr-kicker' }, 'Join on your phone'),
        h('p', { class: 'fr-join__code', 'aria-label': `Room code ${l.code.split('').join(' ')}` }, l.code),
        qr,
        h('p', { class: 'fr-join__how' }, 'Point your camera here, or go to ', h('b', {}, location.host), ' and type the code.')),
      h('div', { class: 'fr-side' },
        h('p', { class: 'fr-kicker' }, 'Front Room'),
        title, people, hint,
        h('div', { class: 'fr-pick' }, h('p', { class: 'fr-kicker' }, 'Up next'), h('p', { class: 'fr-pick__game' }, pickName), h('p', { class: 'fr-pick__line' }, pickLine), CATALOG.length > 1 ? games : null)));
    const made = new Map();
    return { el, update(v) {
      const ps = v.lobby.players;
      title.textContent = ps.length ? (ps.length === 1 ? '1 player is in' : `${ps.length} players are in`) : 'Get your phones out';
      for (const [id, li] of made) if (!ps.some((p) => p.id === id)) { li.remove(); made.delete(id); }
      for (const p of ps) {
        let li = made.get(p.id);
        if (!li) { li = h('li', { class: 'fr-person' }, h('span', {}, p.name)); made.set(p.id, li); people.append(li); }
        li.classList.toggle('is-away', !p.connected);
        li.classList.toggle('is-host', p.host);
      }
      const host = ps.find((p) => p.host);
      const g = info(v.lobby.settings.game);
      const need = v.lobby.min - ps.length;
      hint.textContent = !ps.length ? 'The first phone in picks the game and starts it.'
        : need > 0 ? `Waiting for ${need} more. ${host.name} starts the game.`
          : `${host.name} starts the game when everyone is in.`;
      pickName.textContent = g.name;
      pickLine.textContent = g.line;
      games.replaceChildren(...CATALOG.map((c) => h('li', { class: c.id === g.id ? 'is-on' : '' }, c.name)));
    } };
  } };
}
