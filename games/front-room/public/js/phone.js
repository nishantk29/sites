// A phone in a room: the lobby (the Host picks the game here), then whatever the game asks this player to do.
// The room and its rules are on the server; this file draws what it is sent and sends back taps.
import { joinUrl } from '../rooms/client.js';
import { lobbyView } from '../rooms/views.js';
import { roomBar } from '../rooms/lobby.js';
import { awake } from '../rooms/device.js';
import { h, btn, heard, scenes } from './ui.js';
import { winnersLine } from './stage.js';
import { mountMenu } from './play.js';
import { CATALOG, info } from './games/catalog.js';
import { GAMES } from './room.js';
import { phoneScene as lines } from './games/lines-phone.js';
import { phoneScene as hands } from './games/hands-phone.js';
import { phoneScene as words } from './games/words-phone.js';

const GAME_SCENES = { lines, hands, words };
const MENU = { items: ['home', 'help', 'end'], room: true, labels: { end: 'Back to the lobby' },
  extra: [{ id: 'skip', label: 'Skip ahead', hint: 'Move on without waiting for the clock' }],
  confirm: { end: { title: 'Back to the lobby?', body: 'This game ends for everyone. The room and its players stay.', ok: 'End this game' } } };

export function runPhone(app, { client, stack, onLeft }) {
  const stage = scenes(app);
  awake(true);
  const leave = () => { client.leave(); stop(); onLeft(); };

  // The bar at the top of every in-game screen: who you are and what you have. The game's own menu items go in the
  // top bar's menu (Skip ahead and Back to the lobby for the Host).
  function bar() {
    const v = client.S.view;
    const el = h('div', { class: 'fr-bar' },
      h('span', { class: 'fr-bar__name' }, v.me?.name || ''),
      client.S.net === 'online' ? null : h('span', { class: 'fr-bar__net', role: 'status' }, 'Reconnecting'),
      v.game?.score != null ? h('span', { class: 'fr-bar__score' }, String(v.game.score)) : null);
    mountMenu({ mount: el, config: MENU, stack, ctx: () => ({ host: !!client.S.view?.me?.host, inProgress: true, roundOver: true }),
      on: { home: leave, end: () => client.send({ type: 'lobby' }), skip: () => client.send({ type: 'skip' }) } });
    return el;
  }

  const ctx = {
    send: (m) => client.send(m),
    bar,
    winners: winnersLine,
    ranks: (rows, mine) => h('ol', { class: 'fr-ranks fr-ranks--phone' }, rows.map((r, i) => h('li', { class: `fr-rank${r.id === mine ? ' is-me' : ''}`, style: `--i:${i}` },
      h('span', { class: 'fr-rank__place' }, String(r.place)), h('span', { class: 'fr-rank__name' }, r.name), h('span', { class: 'fr-rank__score' }, String(r.score))))),
    watching: (v, why = 'You joined partway through. You play from the next game.') => ({ key: `watching:${why}`, make: () => ({ el: h('main', { class: 'fr-phone', id: 'main' }, bar(),
      h('h1', {}, 'Watching this one'), h('p', { class: 'fr-lede' }, why)) }) }),
  };

  function settings(v) {
    const s = v.lobby.settings;
    const set = (patch) => client.send({ type: 'settings', settings: patch });
    const games = CATALOG.length < 2 ? null : h('fieldset', { class: 'fr-set' }, h('legend', {}, 'Game'),
      h('div', { class: 'fr-options' }, CATALOG.map((g) => btn(g.name, () => set({ game: g.id }), 'secondary', { 'aria-pressed': String(s.game === g.id) }))));
    const rounds = h('fieldset', { class: 'fr-set' }, h('legend', {}, 'Length'),
      h('div', { class: 'fr-options fr-options--3' }, ['Short', 'Medium', 'Long'].map((label, i) => btn(label, () => set({ rounds: i + 1 }), 'secondary', { 'aria-pressed': String(s.rounds === i + 1) }))));
    return h('div', { class: 'fr-settings' }, games, rounds);
  }

  function lobbyScene() {
    return { key: 'lobby', make() {
      const el = h('main', { class: 'fr-phone fr-phone--lobby', id: 'main' });
      return { el, update(v) {
        const g = info(v.lobby.settings.game);
        el.replaceChildren(h('h1', { class: 'fr-lobbyname' }, g.name), h('p', { class: 'fr-lede' }, g.line),
          lobbyView({
            code: v.lobby.code, url: joinUrl(v.lobby.code), gameName: 'Front Room', showCode: !v.tv,
            players: v.lobby.players.map((p) => ({ id: p.id, name: p.name, host: p.host, me: p.id === v.me?.id, away: !p.connected })),
            min: Math.max(v.lobby.min, GAMES[v.lobby.settings.game]?.min || 0), max: v.lobby.max, isHost: !!v.me?.host, settings: v.me?.host ? settings(v) : null,
            blurb: v.tv ? 'You are in. Watch the TV: your phone is your controller.' : 'No TV in the room, so everything shows on the phones.',
            bar: roomBar(client), error: client.S.error, roundWord: 'game',
            onStart: () => client.send({ type: 'start' }),
            onRemove: (p) => client.send({ type: 'kick', id: p.id }),
            onLeave: leave,
          }));
      } };
    } };
  }

  function draw() {
    const v = client.S.view;
    if (!v) return;
    heard(v.now);
    const playing = v.phase === 'play' && v.stage && GAME_SCENES[v.stage.id];
    document.body.dataset.game = playing ? v.stage.id : 'lobby';
    stage.show(playing ? GAME_SCENES[v.stage.id](v, ctx) : lobbyScene(), v, playing ? v.stage.id : 'lobby');
  }
  function stop() { stage.clear(); awake(false); delete document.body.dataset.game; }

  return { draw, stop, leave };
}
