// Bluff Dice in a room: everyone plays on their own phone. The room screens (make, join, lobby, room bar, Play
// again, phone settings) come from ../rooms; this file draws the table and sends moves. The server checks every
// move with the same rules (room.js), so this page only offers what the rules allow.
import { codeFromLink, roomClient } from '../rooms/client.js';
import { againRow, lobbyScreen, roomBar, roomMenu, roomsScreen, settingsPanel, waitingNote } from '../rooms/lobby.js';
import * as device from '../rooms/device.js';
import { bidLegal, suggestedBid } from './rules.js';
import { bidWords, diceHtml, dieHtml, esc, faceName } from './dice.js';

let showing = false;
let linkCode = null;
let pick = null;
let menu = false;
let shownKey = '';
let wasMyTurn = false;
let redraw = () => {};

// The phone settings that matter here: Bluff Dice has no timer, so no sound.
const SETTINGS = ['fx', 'buzz', 'awake'];

const client = roomClient({ key: 'bluff-dice', onChange: () => redraw() });

// rules.js works on full cups; a phone only knows how many dice each cup holds, which is all bidLegal needs.
function asState(g) {
  const dice = {};
  for (const p of g.players) dice[p.id] = Array(g.counts[p.id]).fill(0);
  return { players: g.players, dice, bid: g.bid, phase: g.phase };
}

const total = (g) => Object.values(g.counts).reduce((a, b) => a + b, 0);
const nameIn = (g, id) => g.players.find((p) => p.id === id)?.name || 'Player';

function node(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
}

function main(lead, side, play = false) {
  const m = document.createElement('main');
  m.id = 'main';
  m.className = play ? 'f-wrap f-wrap--play under-head' : 'f-wrap under-head';
  const l = document.createElement('div');
  l.className = 'f-pane f-pane--lead rm';
  const s = document.createElement('div');
  s.className = 'f-pane f-pane--side rm';
  l.append(...[].concat(lead).filter(Boolean));
  s.append(...[].concat(side).filter(Boolean));
  m.append(l, s);
  return m;
}

function close() {
  showing = false;
  linkCode = null;
  pick = null;
  menu = false;
  device.awake(false);
  redraw();
}

function entry() {
  const s = client.S;
  const back = () => { client.pause(); close(); };
  if (!s.view && s.net !== 'idle' && client.saved()?.playerId) {
    return main(
      node(`<section class="f-hero"><h1 class="screen-title" tabindex="-1">Rejoining room ${esc(s.code)}</h1><p class="lede">Reconnecting this phone to the game.</p></section>`),
      node('<div class="spacer"></div><div class="dock"><button type="button" class="f-btn f-btn--secondary" data-act="on-back">Back</button></div>'),
    );
  }
  return main(
    node(`<section class="f-hero"><h1 class="screen-title" tabindex="-1">${linkCode ? 'Join the table' : 'Play on everyone’s phones'}</h1>
      <p class="lede">${linkCode ? 'Type your name to take a seat. Your dice show only on your phone.' : 'Host a game and share the room code. 2 to 4 players can join, and each phone shows only its own dice.'}</p></section>`),
    roomsScreen(client, { code: linkCode, onBack: back, hostNote: 'You play too. Everyone needs an internet connection.' }),
  );
}

function lobby() {
  const screen = lobbyScreen(client, {
    startLabel: 'Deal the dice',
    blurb: 'Turns go in the order people joined, starting with a random player. Each phone shows only its own dice.',
    onLeave: close,
  });
  return main(screen.querySelector('.rm-lead'), [screen.querySelector('.rm-side'), settingsPanel({ only: SETTINGS })]);
}

function counts(g) {
  const items = g.players.map((p) => {
    const now = g.phase === 'bid' && p.id === g.turn;
    return `<li${now ? ' class="now"' : ''}>${esc(p.name)} <b>${g.counts[p.id]}</b></li>`;
  }).join('');
  return `<ul class="counts" aria-label="Dice left">${items}</ul>`;
}

function bidder(g) {
  const state = asState(g);
  if (!pick) pick = suggestedBid(state) || { qty: 1, face: 2 };
  const max = total(g);
  const opening = g.bid ? '' : '<p class="bid-now">No bid yet. Open with any face.</p>';
  const faces = [1, 2, 3, 4, 5, 6].map((face) => `<button type="button" class="f-btn f-btn--secondary face${pick.face === face ? ' on' : ''}" data-act="on-face" data-face="${face}" aria-pressed="${pick.face === face ? 'true' : 'false'}">${dieHtml(face, { small: true, hidden: true })}${esc(faceName(2, face))}</button>`).join('');
  return `<div class="bidder">
    ${opening}
    <div class="stepper">
      <button type="button" class="f-btn f-btn--secondary mini" data-act="on-qty" data-delta="-1" ${pick.qty <= 1 ? 'disabled' : ''} aria-label="Fewer dice">Fewer</button>
      <b>${pick.qty}</b>
      <button type="button" class="f-btn f-btn--secondary mini" data-act="on-qty" data-delta="1" ${pick.qty >= max ? 'disabled' : ''} aria-label="More dice">More</button>
    </div>
    <div class="faces" role="group" aria-label="Face">${faces}</div>
  </div>`;
}

// The line at the top of the table: what is happening and whose move it is, from this phone's seat.
function sayLine(v, g) {
  const me = v.me?.id;
  if (g.phase === 'reveal') {
    const r = g.reveal;
    const caller = nameIn(g, r.challengerId);
    const out = g.counts[r.loserId] - 1 <= 0;
    let loss;
    if (r.loserId === me) loss = out ? 'You lose your last die and are out.' : 'You lose a die.';
    else loss = out ? `${nameIn(g, r.loserId)} loses their last die and is out.` : `${nameIn(g, r.loserId)} loses a die.`;
    const counted = `${r.actual} ${faceName(r.actual, r.bid.face)}${r.bid.face === 1 ? '' : ', counting ones'}`;
    return {
      say: r.bidTrue ? `${caller} called liar. The bid was right.` : `${caller} called liar. The bid was too high.`,
      note: `${nameIn(g, r.bid.playerId)} bid ${bidWords(r.bid)}. The table has ${counted}. ${loss}`,
    };
  }
  if (v.me?.waiting) return { say: `${nameIn(g, g.turn)} is bidding.`, note: '' };
  if (g.turn === me) return { say: g.bid ? 'Your turn. Bid higher or call liar.' : 'Your turn. Make the first bid.', note: '' };
  if (g.mine && !g.mine.length) return { say: `${nameIn(g, g.turn)} is bidding.`, note: 'You’re out. You can watch the rest.' };
  return { say: `${nameIn(g, g.turn)} is bidding.`, note: 'Only you can see your dice.' };
}

function menuSheet() {
  const sheet = node(`<section class="f-box sheet" aria-label="Menu">
      <h2>Quick rules</h2>
      <ul class="rules">
        <li>Bid more dice, or the same number of a higher face.</li>
        <li>Ones are wild, unless the bid is ones.</li>
        <li>Call liar to show every cup. If the bid was too high, the bidder loses a die. If not, the caller does.</li>
      </ul>
    </section>`);
  const s = sheet.querySelector('.sheet');
  s.append(roomMenu(client, { onLeave: close }), settingsPanel({ only: SETTINGS }));
  return sheet;
}

function table(v) {
  const g = v.game;
  const me = v.me?.id;
  const myTurn = g.phase === 'bid' && g.turn === me;
  const line = sayLine(v, g);
  const state = asState(g);
  const canRaise = myTurn && Boolean(suggestedBid(state));
  if (canRaise && !pick) pick = suggestedBid(state);
  const legal = canRaise && pick && bidLegal(state, pick.qty, pick.face);
  const bidLine = g.bid && g.phase === 'bid' ? `<p class="lede">${esc(nameIn(g, g.bid.playerId))} bid ${bidWords(g.bid)}.</p>` : '';
  let dice = '';
  if (g.phase === 'reveal') {
    dice = `<ul class="cups" aria-label="Every cup">${g.players.map((p) => `<li><span>${esc(p.name)}</span>${g.reveal.cups[p.id].length ? diceHtml(g.reveal.cups[p.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  } else if (g.mine?.length) {
    dice = `<p class="progress">Your dice</p><div class="cup-only">${diceHtml(g.mine)}</div>`;
  }
  let dock = '';
  if (myTurn) {
    const raise = canRaise ? `<button type="button" class="f-btn f-btn--primary" data-act="on-bid" ${legal ? '' : 'aria-disabled="true"'}>Bid ${esc(bidWords(pick))}</button>` : '';
    const call = g.bid ? `<button type="button" class="f-btn ${canRaise ? 'f-btn--secondary' : 'f-btn--primary'}" data-act="on-call">Call liar</button>` : '';
    const why = `<p class="why" aria-live="polite">${!canRaise ? 'There is no higher bid. Call liar.' : legal ? '' : 'Go higher than the current bid.'}</p>`;
    dock = `<div class="dock">${why}${raise}${call}</div>`;
  } else if (g.phase === 'reveal' && !v.me?.waiting) {
    dock = '<div class="dock"><button type="button" class="f-btn f-btn--primary" data-act="on-continue">Next round</button></div>';
  }
  const menuButton = `<button type="button" class="f-btn f-btn--secondary mini menu-toggle" data-act="on-menu" aria-expanded="${menu ? 'true' : 'false'}">${menu ? 'Close' : 'Menu'}</button>`;
  const frag = document.createDocumentFragment();
  const side = [roomBar(client), waitingNote(client)];
  if (menu) side.push(menuSheet());
  else side.push(node(`${counts(g)}${line.note ? `<p class="note">${esc(line.note)}</p>` : ''}${myTurn && canRaise ? bidder(g) : ''}<div class="spacer"></div>${dock}`));
  frag.append(main(node(`<div class="round-row"><p class="progress">Round ${g.round}</p>${menuButton}</div><section class="f-hero"><h1 class="say" tabindex="-1">${esc(line.say)}</h1>${bidLine}</section>${dice}`), side, true));
  return frag;
}

function over(v) {
  const g = v.game;
  const winner = g.winnerId === v.me?.id ? 'You win' : `${nameIn(g, g.winnerId)} wins`;
  const cups = `<ul class="cups" aria-label="Final cups">${g.players.map((p) => `<li><span>${esc(p.name)}</span>${g.cups[p.id]?.length ? diceHtml(g.cups[p.id]) : '<span class="out">Out</span>'}</li>`).join('')}</ul>`;
  const scores = v.lobby.players.map((p) => `<li>${esc(p.name)} <b>${p.score}</b></li>`).join('');
  return main(
    node(`<section class="f-hero"><h1 class="wordmark" tabindex="-1">${esc(winner)}</h1><p class="lede">Last cup still standing.</p></section>`),
    [roomBar(client), node(`${cups}<p class="progress">Games won in this room</p><ul class="counts" aria-label="Games won">${scores}</ul><div class="spacer"></div>`),
      againRow(client, { againLabel: 'Play again' }), roomMenu(client, { onLeave: close })],
  );
}

// Which page is showing, so focus moves to the heading only when the page really changes.
function pageKey(v) {
  if (!v) return `entry:${linkCode || ''}`;
  if (v.phase === 'lobby' || !v.game) return 'lobby';
  const g = v.game;
  return `play:${v.round}:${g.round}:${g.phase}:${g.turn}:${menu}`;
}

function focusKey(el) {
  const d = el?.dataset;
  if (d?.act) return `[data-act="${CSS.escape(d.act)}"]${d.face ? `[data-face="${d.face}"]` : ''}${d.delta ? `[data-delta="${d.delta}"]` : ''}`;
  return el?.id ? `#${CSS.escape(el.id)}` : '';
}

function draw(root) {
  const v = client.S.view;
  const key = pageKey(v);
  const focus = focusKey(document.activeElement);
  const myTurn = !!(v?.game && v.game.phase === 'bid' && v.game.turn === v.me?.id);
  if (myTurn && !wasMyTurn) device.buzz([60, 40, 60]);
  wasMyTurn = myTurn;
  if (!myTurn) pick = null;
  let page;
  if (!v) page = [entry()];
  else if (v.phase === 'lobby' || !v.game) page = [lobby()];
  else if (v.over) page = [over(v)];
  else page = [table(v)];
  root.replaceChildren(...page);
  device.awake(!!v && device.get('awake'));
  const changed = key !== shownKey;
  shownKey = key;
  const back = !changed && focus && root.querySelector(focus);
  if (back && !back.disabled) back.focus({ preventScroll: true });
  else if (changed) root.querySelector('h1')?.focus({ preventScroll: true });
}

function onClick(event) {
  const b = event.target.closest('[data-act^="on-"]');
  if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
  const v = client.S.view;
  const g = v?.game;
  const act = b.dataset.act;
  if (act === 'on-back') { client.pause(); close(); return; }
  if (act === 'on-menu') menu = !menu;
  else if (act === 'on-qty' && g) {
    pick = { ...pick, qty: Math.min(total(g), Math.max(1, pick.qty + Number(b.dataset.delta))) };
  } else if (act === 'on-face' && g) pick = { ...pick, face: Number(b.dataset.face) };
  else if (act === 'on-bid' && pick) { client.send({ type: 'bid', qty: pick.qty, face: pick.face }); return; }
  else if (act === 'on-call') { client.send({ type: 'call' }); return; }
  else if (act === 'on-continue') { client.send({ type: 'continue' }); return; }
  else return;
  redraw();
}

export const online = {
  get showing() { return showing; },
  // A game is under way on this phone (not the lobby or the final screen); leave() goes back to the home screen, seat kept.
  get inGame() { const v = client.S.view; return !!v?.game && v.phase !== 'lobby' && !v.over; },
  leave() { client.pause(); close(); },
  // Start listening and pick up a room link or a room this phone was already in. `render` redraws the page.
  init(render) {
    redraw = render;
    device.apply();
    document.addEventListener('click', onClick);
    linkCode = codeFromLink();
    if (linkCode) {
      showing = true;
      const saved = client.saved();
      if (saved?.code === linkCode && saved.playerId) client.resume();
    } else {
      client.resume().then((back) => { if (back) { showing = true; redraw(); } });
    }
  },
  open() {
    showing = true;
    menu = false;
    redraw();
  },
  draw,
};
