// The flat board. ALL drawing lives here; engine.js, ai.js and board-data.js have no DOM. A 3D view can replace this file:
// it only has to offer the same three things (see README.md).
//   const view = createView2D();
//   view.mount(container, store)   store: { meta: { names, kinds }, act(move), isHuman(seat), thinking() }
//   view.render(state)             draw the whole position (call after every move)
//   view.animate(events)           play what state.ev says happened (dice, pieces, flashes); returns a promise
//   view.settled()                 promise that resolves when the pieces stop moving
import { SPACES, SETS, PIECES, GAS, COLOURS } from './board-data.js';
import { legalMoves, currentSeat, rentFor, houseCost, unmortgageCost, ownedBy, netWorth, activeSeats } from './engine.js';
import { describe } from './describe.js';

const SVG = 'http://www.w3.org/2000/svg';
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const svg = (paths, size = 24) => {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '2.4'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  for (const d of paths) { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
};
const ICONS = {
  start: ['M4 12h14', 'M12 5l7 7-7 7'],
  tram: ['M6 4h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M4 11h16', 'M8 21l2-4M16 21l-2-4', 'M9 1.5h6'],
  gas: ['M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 0-4-1-6 2-9.500z'],
  fortune: ['M12 3l2.600 5.600 6 .8-4.400 4.200 1.100 6-5.300-3-5.300 3 1.100-6L3.400 9.400l6-.8z'],
  town: ['M3 9l9-5 9 5', 'M5 9v9M10 9v9M14 9v9M19 9v9', 'M3 20h18'],
  tax: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M14.500 9.500c-.5-1-1.500-1.500-2.500-1.500-1.500 0-2.500.8-2.500 2s1 1.700 2.500 2 2.500.8 2.500 2-1 2-2.500 2c-1 0-2-.5-2.500-1.500', 'M12 6v2M12 16v2'],
  lockup: ['M5 4v16M10 4v16M14 4v16M19 4v16', 'M3 8h18M3 16h18'],
  common: ['M12 21v-7', 'M12 14c-4 0-6-3-6-6 0-3 2.500-5 6-5s6 2 6 5c0 3-2 6-6 6z'],
  sent: ['M5 20V6l11 6-11 8z', 'M19 4v16'],
};
const SHAPE_CLASS = (s) => `rd-shape--${s}`;
const shapeEl = (shape, hex, ink, label, cls = '') => h('span', { class: `rd-shape ${SHAPE_CLASS(shape)} ${cls}`, style: `--hex:${hex};--ink:${ink}`, 'aria-hidden': 'true' }, label);
const piece = (seat) => shapeEl(PIECES[seat].shape, PIECES[seat].hex, PIECES[seat].ink, String(seat + 1), 'rd-piece');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off';

export function createView2D() {
  let root, store, board, tokens, panel, sheet, dice, centreNote, roundEl;
  const shown = []; // where each piece is drawn right now
  let moving = Promise.resolve();
  let lastLog = [];
  const cells = [];

  function buildBoard() {
    board = h('div', { class: 'rd-board', role: 'group', 'aria-label': 'The board' });
    for (const sp of SPACES) {
      const cell = h('button', { type: 'button', class: `rd-cell rd-cell--${sp.kind} rd-cell--${sp.facing}${sp.corner ? ' rd-cell--corner' : ''}`, 'data-i': sp.i,
        style: `grid-row:${sp.row + 1};grid-column:${sp.col + 1};--bar:${sp.hex};--bar-ink:${sp.ink}`, onclick: () => openSheet(sp.i) });
      if (sp.set) {
        cell.append(h('span', { class: 'rd-bar' }, shapeEl(SETS[sp.set].shape, SETS[sp.set].hex, SETS[sp.set].ink, sp.set, 'rd-setmark'), h('span', { class: 'rd-pips' })),
          h('span', { class: 'rd-body' }, h('span', { class: 'rd-price' }, String(sp.price)), h('span', { class: 'rd-name' }, sp.name)));
      } else {
        cell.append(h('span', { class: 'rd-bar rd-bar--icon' }, svg(ICONS[sp.kind], 22)),
          h('span', { class: 'rd-body' }, h('span', { class: 'rd-price' }, sp.price ? String(sp.price) : ''), h('span', { class: 'rd-name' }, sp.name)));
      }
      cell.append(h('span', { class: 'rd-owner' }));
      cells[sp.i] = cell;
      board.append(cell);
    }
    dice = [h('span', { class: 'rd-die' }, '·'), h('span', { class: 'rd-die' }, '·')];
    roundEl = h('p', { class: 'rd-round' });
    centreNote = h('p', { class: 'rd-note', 'aria-live': 'polite' });
    board.append(h('div', { class: 'rd-centre' }, h('p', { class: 'rd-title' }, 'Rent Day'), roundEl, h('div', { class: 'rd-dice', 'aria-label': 'Dice' }, ...dice), centreNote));
    tokens = h('div', { class: 'rd-tokens' });
    board.append(tokens);
    return board;
  }

  // ---------- the sheet for one space ----------
  function openSheet(i) {
    const s = store.state(), sp = SPACES[i];
    const o = s.owner[i];
    const rows = [];
    if (sp.set) {
      rows.push(h('p', { class: 'f-text' }, `${SETS[sp.set].name} set, ${sp.price} to buy. Houses cost ${houseCost(i)} each.`));
      const labels = ['Rent', 'With 1 house', 'With 2 houses', 'With 3 houses', 'With 4 houses', 'With a hotel'];
      rows.push(h('dl', { class: 'rd-rents' }, ...sp.rent.flatMap((r, k) => [h('dt', {}, labels[k]), h('dd', { class: k === s.level[i] ? 'rd-rents__now' : '' }, String(r))])));
      rows.push(h('p', { class: 'f-text' }, 'A full set with no houses pays double the plain rent.'));
    } else if (sp.kind === 'tram') rows.push(h('p', { class: 'f-text' }, `${sp.price} to buy. Rent is 40, or 100 if the same player owns both tram stops.`));
    else if (sp.kind === 'gas') rows.push(h('p', { class: 'f-text' }, `${sp.price} to buy. Rent is ten times the dice that landed there.`));
    else rows.push(h('p', { class: 'f-text' }, {
      start: 'Pass or land here to collect 200.', tax: 'Pay 100 to the bank.', fortune: 'Draw a Fortune card.', town: 'Draw a Town Hall card.',
      lockup: 'Just visiting, unless you were sent down. In the Lockup you roll doubles, pay 50 or use a card to leave.', common: 'A rest. Nothing happens.', sent: 'Go straight to the Lockup.',
    }[sp.kind]));
    if (sp.price) rows.push(h('p', { class: 'f-text rd-owned' }, o < 0 ? 'Not owned.' : `Owned by ${store.meta.names[o]}${s.mort[i] ? ', mortgaged (no rent)' : ''}${s.level[i] ? `, ${s.level[i] === 5 ? 'hotel' : `${s.level[i]} house${s.level[i] > 1 ? 's' : ''}`}` : ''}.`));
    sheet.replaceChildren(
      h('div', { class: 'f-sheet__head' }, h('h2', { class: 'f-sheet__title' }, sp.name), h('button', { type: 'button', class: 'f-sheet__close', 'aria-label': 'Close', onclick: () => sheet.close() }, 'Close')), ...rows);
    sheet.showModal();
  }

  // ---------- pieces ----------
  const ringStep = (from, to) => { const out = []; let p = from; while (p !== to) { p = (p + 1) % SPACES.length; out.push(p); } return out; };
  function placeTokens(s) {
    const byCell = new Map();
    s.seats.forEach((p, seat) => { if (!p.out) { const k = shown[seat]; byCell.set(k, [...(byCell.get(k) || []), seat]); } });
    tokens.replaceChildren();
    for (const [i, list] of byCell) {
      list.forEach((seat, k) => {
        const sp = SPACES[i];
        const dx = list.length === 1 ? 0 : ((k % 3) - (Math.min(3, list.length) - 1) / 2) * 0.3;
        const dy = list.length <= 3 ? 0.18 : (Math.floor(k / 3) - 0.5) * 0.34 + 0.18;
        const el = piece(seat);
        el.classList.add('rd-token');
        el.style.left = `${(sp.col + 0.5 + dx) * 12.5}%`;
        el.style.top = `${(sp.row + 0.5 + dy) * 12.5}%`;
        el.dataset.seat = seat;
        el.setAttribute('title', store.meta.names[seat]);
        tokens.append(el);
      });
    }
  }
  async function slidePieces(s) {
    const jobs = [];
    s.seats.forEach((p, seat) => {
      if (shown[seat] === undefined) shown[seat] = p.pos;
      if (shown[seat] === p.pos) return;
      const steps = ringStep(shown[seat], p.pos);
      const forward = steps.length <= 14;
      jobs.push((async () => {
        if (!forward || calm()) { shown[seat] = p.pos; placeTokens(s); return; }
        for (const k of steps) { shown[seat] = k; placeTokens(s); await wait(85); }
      })());
    });
    if (jobs.length) await Promise.all(jobs); else placeTokens(s);
  }

  // ---------- the panel ----------
  const btn = (label, onclick, kind = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} rd-btn`, onclick, ...extra }, label);
  const act = (move) => () => store.act(move);

  function prompt(s, seat) {
    const name = store.meta.names[seat];
    const sp = SPACES[s.seats[s.turn].pos];
    switch (s.phase) {
      case 'roll': return s.dbl ? `${name} rolled doubles. Roll again.` : `${name} to roll.`;
      case 'jail': return `${name} is in the Lockup (try ${s.seats[s.turn].jt + 1} of 3).`;
      case 'buy': return `${name} landed on ${sp.name}. Buy it for ${sp.price}, or it goes to auction.`;
      case 'auction': return `Auction for ${SPACES[s.auction.i].name}. ${s.auction.bidder >= 0 ? `Top bid: ${s.auction.bid} from ${store.meta.names[s.auction.bidder]}.` : 'No bids yet.'}`;
      case 'after': return s.extra ? `${name} rolled doubles. Build if you like, then roll again.` : `${name}, build if you like, then end your turn.`;
      case 'over': return s.winners.length ? `${s.winners.map((w) => store.meta.names[w]).join(' and ')} won.` : 'Game over.';
      default: return '';
    }
  }

  function actions(s, seat) {
    const moves = legalMoves(s, seat);
    const out = [];
    const sec = [];
    for (const m of moves) {
      switch (m.t) {
        case 'roll': out.push(btn(s.phase === 'jail' ? 'Roll for doubles' : 'Roll the dice', act(m), 'primary')); break;
        case 'pay': sec.push(btn('Pay 50 and leave', act(m))); break;
        case 'card': sec.push(btn('Use Out of Lockup card', act(m))); break;
        case 'buy': out.push(btn(`Buy for ${SPACES[s.pend].price}`, act(m), 'primary')); break;
        case 'pass': out.push(btn('Auction it', act(m))); break;
        case 'bid': out.push(btn(`Bid ${m.a}`, act(m), out.length ? 'secondary' : 'primary')); break;
        case 'fold': sec.push(btn('Fold', act(m))); break;
        case 'end': out.push(btn(s.extra ? 'Roll again' : 'End turn', act(m), 'primary')); break;
        default: break;
      }
    }
    const builds = moves.filter((m) => m.t === 'build'), unm = moves.filter((m) => m.t === 'unmortgage');
    const group = (title, list) => list.length ? h('div', { class: 'rd-group' }, h('p', { class: 'rd-group__t' }, title), h('div', { class: 'rd-grid' }, ...list)) : null;
    return [h('div', { class: 'rd-grid rd-grid--main' }, ...out), sec.length ? h('div', { class: 'rd-grid' }, ...sec) : null,
      group('Build', builds.map((m) => btn(`${SPACES[m.i].name}, ${houseCost(m.i)}`, act(m), 'secondary', { 'data-set': SPACES[m.i].set }))),
      group('Pay off a loan', unm.map((m) => btn(`${SPACES[m.i].name}, ${unmortgageCost(m.i)}`, act(m))))];
  }

  function playersBox(s) {
    const now = currentSeat(s);
    return h('section', { class: 'f-box rd-box', 'aria-label': 'Players' }, h('h2', { class: 'rd-h2' }, 'Players'),
      h('ul', { class: 'rd-players' }, ...s.seats.map((p, seat) => {
        const props = ownedBy(s, seat);
        return h('li', { class: `rd-player${seat === now && s.phase !== 'over' ? ' rd-player--now' : ''}${p.out ? ' rd-player--out' : ''}` },
          piece(seat),
          h('div', { class: 'rd-player__main' },
            h('p', { class: 'rd-player__name' }, store.meta.names[seat], store.isHuman(seat) ? '' : ' (computer)'),
            h('p', { class: 'rd-player__sub' }, p.out ? 'Bankrupt' : `Worth ${Math.round(netWorth(s, seat))}${p.jail ? ', in the Lockup' : ''}${p.cards ? `, ${p.cards} free card${p.cards > 1 ? 's' : ''}` : ''}`),
            props.length ? h('p', { class: 'rd-chips' }, ...props.map((i) => h('button', { type: 'button', class: `rd-chip${s.mort[i] ? ' rd-chip--mort' : ''}`, style: `--bar:${SPACES[i].hex};--bar-ink:${SPACES[i].ink}`, 'aria-label': `${SPACES[i].name}${s.level[i] ? `, ${s.level[i]} houses` : ''}`, onclick: () => openSheet(i) }, SPACES[i].set || (SPACES[i].kind === 'tram' ? 'T' : 'G'), s.level[i] ? h('span', { class: 'rd-chip__n' }, s.level[i] === 5 ? 'H' : String(s.level[i])) : null))) : null),
          h('p', { class: 'rd-cash' }, `${Math.round(p.cash)}`));
      })));
  }

  function render(s) {
    const now = currentSeat(s);
    roundEl.textContent = s.phase === 'over' ? 'Game over' : `Round ${Math.min(s.round, s.cap)} of ${s.cap}${s.mode === 'full' ? ' (cap)' : ''}`;
    dice[0].textContent = s.dice[0] || '·'; dice[1].textContent = s.dice[1] || '·';
    // cells
    for (const sp of SPACES) {
      const c = cells[sp.i], o = s.owner[sp.i];
      c.classList.toggle('rd-cell--owned', o >= 0); c.classList.toggle('rd-cell--mort', !!s.mort[sp.i]);
      c.style.setProperty('--own', o >= 0 ? PIECES[o].hex : 'transparent');
      const own = c.querySelector('.rd-owner'); own.replaceChildren();
      if (o >= 0) own.append(shapeEl(PIECES[o].shape, PIECES[o].hex, PIECES[o].ink, '', 'rd-own'));
      const pips = c.querySelector('.rd-pips');
      if (pips) { pips.replaceChildren(); const L = s.level[sp.i]; if (L === 5) pips.append(h('i', { class: 'rd-hotel' })); else for (let k = 0; k < L; k += 1) pips.append(h('i', { class: 'rd-house' })); }
      c.setAttribute('aria-label', `${sp.name}${sp.price ? `, ${sp.price}` : ''}${o >= 0 ? `, owned by ${store.meta.names[o]}` : ''}${s.level[sp.i] ? `, ${s.level[sp.i] === 5 ? 'hotel' : `${s.level[sp.i]} houses`}` : ''}`);
    }
    const human = store.isHuman(now);
    const turnName = store.meta.names[s.turn];
    const head = h('section', { class: 'f-box rd-box rd-turn', 'aria-label': 'Your move' },
      h('h2', { class: 'rd-h2' }, s.phase === 'over' ? 'Game over' : (human ? `${store.meta.names[now]}, your move` : `${store.meta.names[now]} is playing`)),
      h('p', { class: 'f-text rd-prompt', 'aria-live': 'polite' }, prompt(s, s.phase === 'auction' ? now : s.turn)),
      s.phase !== 'over' && human ? actions(s, now) : (s.phase === 'over' ? null : h('p', { class: 'f-text rd-think' }, store.thinking() ? `${turnName} is thinking.` : '')));
    const log = h('section', { class: 'f-box rd-box', 'aria-label': 'What happened' }, h('h2', { class: 'rd-h2' }, 'What happened'),
      h('ol', { class: 'rd-log' }, ...lastLog.slice(-8).reverse().map((t) => h('li', {}, t))));
    panel.replaceChildren(head, playersBox(s), log);
    centreNote.textContent = lastLog.length ? lastLog[lastLog.length - 1] : '';
    moving = moving.then(() => slidePieces(s));
  }

  async function animate(events, s) {
    const names = store.meta.names;
    for (const e of events) {
      const t = describe(e, names);
      if (t) lastLog.push(t);
      if (e.k === 'roll' && !calm()) { for (const d of dice) { d.classList.remove('rd-die--roll'); void d.offsetWidth; d.classList.add('rd-die--roll'); } }
      if (['bought', 'sold', 'build', 'rent'].includes(e.k)) { const c = cells[e.i]; if (c && !calm()) { c.classList.remove('rd-flash'); void c.offsetWidth; c.classList.add('rd-flash'); } }
    }
    lastLog = lastLog.slice(-40);
  }

  return {
    mount(container, st) {
      store = st; root = container; shown.length = 0; lastLog = [];
      panel = h('div', { class: 'rd-panel' });
      sheet = h('dialog', { class: 'f-sheet rd-sheet', 'aria-label': 'Space details' });
      root.replaceChildren(h('div', { class: 'f-wrap f-wrap--play rd-wrap' }, h('div', { class: 'f-pane rd-lead' }, buildBoard()), h('div', { class: 'f-pane rd-side' }, panel)), sheet);
    },
    animate(events, s) { return animate(events, s); },
    render,
    settled: () => moving,
    log: () => lastLog.slice(),
    destroy() { root?.replaceChildren(); },
  };
}
export { GAS, COLOURS, rentFor, activeSeats };
