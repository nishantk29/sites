// The TV: makes a room by itself (nothing to type), shows the code, then the shared table. It only watches; the phones
// move. It comes back to the same room after a reload.
import { connect } from '../rooms/net.js';
import { joinUrl } from '../rooms/client.js';
import { codeCard } from '../rooms/views.js';
import { awake } from '../rooms/device.js';
import { score } from './engine.js';
import { h, currents, pool, legend, results, winLine, named } from './draw.js';

const KEY = 'slack-tide:tv';
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const keep = (code) => { try { if (code) localStorage.setItem(KEY, code); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

export function runTv(app, { onClose }) {
  let conn = null, view = null, shown = '', drawn = -1, note = '', closed = false;
  awake(true);

  // Nobody reads a footer from a sofa.
  const footer = document.querySelector('.f-footer');
  if (footer) footer.style.display = 'none';
  const stop = () => { closed = true; conn?.close(); awake(false); if (footer) footer.style.display = ''; };

  async function open() {
    let code = stored();
    try {
      if (code && !(await (await fetch(`/api/room/${code}`)).json()).exists) code = null;
      if (!code) {
        const res = await fetch('/api/create', { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        code = data.code;
        keep(code);
      }
    } catch { return fail('A room needs an internet connection.'); }
    if (closed) return;
    conn = connect({
      code,
      hello: () => ({ type: 'screen' }),
      onState: (m) => { view = m; note = ''; draw(); },
      onFatal: () => { keep(null); if (!closed) open(); },
      onStatus: (s) => { note = s === 'offline' ? 'Reconnecting.' : ''; if (view) draw(); },
    });
  }

  function fail(text) {
    app.replaceChildren(h('main', { class: 'sl-tvmain sl-tvwait', id: 'main' }, h('h1', {}, text),
      h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: open }, 'Try again'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { stop(); onClose(); } }, 'Back')));
    app.querySelector('button').focus();
  }

  const away = () => new Set(view.lobby.players.filter((p) => !p.connected).map((p) => p.id));
  const status = () => h('p', { class: 'sl-tvnote', role: 'status' }, note);

  function lobby() {
    const l = view.lobby;
    const size = l.settings.seats || 2;
    const open = Math.max(0, size - l.players.length);
    return h('main', { class: 'sl-tvmain sl-tvlobby', id: 'main' },
      codeCard({ code: l.code, url: joinUrl(l.code), gameName: 'Slack Tide', note: 'Scan to join on your phone.' }),
      h('div', { class: 'sl-tvside' },
        h('h1', {}, l.players.length ? 'Who is in' : 'Get your phones'),
        h('ul', { class: 'sl-tvpeople' }, l.players.map((p) => h('li', {}, p.name, p.host ? h('small', {}, 'starts the game') : null)),
          Array.from({ length: open }, () => h('li', { class: 'is-open' }, 'Computer, unless someone joins'))),
        h('p', {}, l.players.length ? 'The first phone in presses Start.' : 'Two to four play.'),
        legend()),
      status());
  }

  function table(animate) {
    const g = view.game, t = g.table, gone = away();
    const over = t.phase === 'over';
    const last = t.last;
    const said = last ? `${g.names[last.seat]} took ${named(last.kinds)}${last.gained ? `, ${last.gained > 0 ? '+' : ''}${last.gained} point${Math.abs(last.gained) === 1 ? '' : 's'}` : ''}.` : 'The tide is in.';
    const pools = h('div', { class: `sl-tvpools sl-n${t.players.length}` }, t.players.map((p, i) => {
      const person = g.seats[i];
      const turn = !over && t.turn === i;
      return h('section', { class: `sl-tvpool${turn ? ' is-turn' : ''}`, 'aria-label': p.name },
        h('h2', {}, h('span', {}, g.names[i]), h('b', {}, String(score(p.pool).total))),
        h('p', {}, person === null ? 'computer' : gone.has(person) ? 'phone away' : turn ? 'your turn' : ' '),
        pool(p.pool, { label: g.names[i], fresh: animate && last?.seat === i ? last.cells : [] }));
    }));
    if (over) {
      return h('main', { class: 'sl-tvmain sl-tvend', id: 'main' }, h('h1', {}, winLine(t.players)), results(t.players), pools,
        h('p', { class: 'sl-tvsaid' }, 'The first phone in can start another.'), status());
    }
    return h('main', { class: 'sl-tvmain sl-tvplay', id: 'main' },
      h('div', { class: 'sl-tvtop' },
        h('div', {}, h('h1', {}, `${g.names[t.turn]} to take`), h('p', { class: 'sl-tvsaid', role: 'status' }, said)),
        currents(t.currents, { gone: animate ? last?.current : null }),
        h('p', { class: 'sl-tvcode' }, 'Room ', h('b', {}, view.lobby.code))),
      pools, legend(), status());
  }

  function draw() {
    if (closed) return;
    const n = view.game?.n ?? -1;
    const key = JSON.stringify([view.phase, view.game, view.lobby, note]);
    if (key === shown) return;
    shown = key;
    const animate = drawn >= 0 && n === drawn + 1;
    drawn = n;
    app.replaceChildren(view.phase === 'lobby' || !view.game ? lobby() : table(animate));
  }

  app.replaceChildren(h('main', { class: 'sl-tvmain sl-tvwait', id: 'main' }, h('p', { role: 'status' }, 'Opening a room.')));
  open();
  return { stop };
}
