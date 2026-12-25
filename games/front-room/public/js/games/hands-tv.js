// Show of Hands on the TV. One scene for a whole statement: the words stay put on the right while the left goes from
// clock, to clock, to the hands going up one at a time. Then the names.
import { h, secondsLeft, everyFrame, calm, timeLine } from '../ui.js';
import { strip, chips, standingsList, winnersLine } from '../stage.js';
import { T, PTS } from './hands.js';
import { handRow, counting, names } from './hands-row.js';

const NAME = 'Show of Hands';
const frame = (cls, view, field, side) => h('section', { class: `fr-split ${cls}` }, h('div', { class: 'fr-field' }, field), h('div', { class: 'fr-side' }, strip(view, NAME), side));

const LONG = 5; // more names than this in one group and they run in two columns

function group(title, list) {
  return h('div', { class: `hd-group${list.length > LONG ? ' is-long' : ''}` }, h('h2', {}, title),
    h('ul', {}, list.length ? list.map((x) => h('li', {}, x.name)) : h('li', { class: 'is-none' }, 'Nobody')));
}

function outcome(g) {
  const exact = g.results.filter((r) => r.off === 0), near = g.results.filter((r) => r.off === 1), odd = g.results.filter((r) => r.odd);
  const row = (what, rows, pts) => (rows.length ? h('li', {}, h('b', {}, what), h('span', {}, names(rows.map((r) => r.name))), h('b', { class: 'hd-pts' }, `+${pts}`)) : null);
  const yes = g.hands.filter((x) => x.yes), no = g.hands.filter((x) => !x.yes);
  const size = Math.max(yes.length, no.length) > LONG ? ' is-lopsided' : g.hands.length <= 5 ? ' is-few' : '';
  return h('div', { class: 'hd-outcome' },
    h('p', { class: 'fr-kicker' }, `Statement ${g.round} of ${g.rounds}`),
    h('h1', {}, g.statement),
    h('div', { class: `hd-groups${size}` }, group('Said yes', yes), group('Said no', no)),
    h('ul', { class: 'hd-scored' },
      exact.length ? row('Guessed it', exact, PTS.exact) : h('li', {}, h('b', {}, 'Guessed it'), h('span', {}, 'Nobody this time')),
      row('One away', near, PTS.near), row('Odd one out', odd, PTS.odd)));
}

function statementScene(view) {
  const first = view.game;
  return { key: `hands:${first.round}`, make() {
    const kicker = h('p', { class: 'fr-kicker' });
    const num = h('p', { class: 'fr-giant', 'aria-hidden': 'true' });
    const row = handRow();
    const line = timeLine('Time left');
    const task = h('div', { class: 'hd-task' });
    const who = chips('Who is done');
    const words = h('div', { class: 'hd-words' }, h('p', { class: 'fr-kicker' }, `Statement ${first.round} of ${first.rounds}`), h('h1', {}, first.statement), task, who.el);
    const body = h('div', { class: 'hd-body' }, words);
    const el = frame('hd-statement', view, [kicker, num, row.el, line.el], body);
    let now = view, phase = null, shown = false;

    // The names come in only after the last hand, so nobody reads ahead of the count.
    function showNames() {
      shown = true;
      words.classList.add('is-leaving');
      setTimeout(() => body.replaceChildren(outcome(now.game)), calm() ? 0 : 160);
    }
    const stop = everyFrame(() => {
      const g = now.game;
      if (g.phase !== 'reveal') { num.textContent = String(secondsLeft(g.until)); line.tick(g.until - T[g.phase], g.until); return; }
      const { up, done } = counting(g);
      if (num.textContent !== String(up)) num.textContent = String(up);
      row.set(g.of, g.of, up);
      if (done && !shown) { kicker.textContent = `Said yes, out of ${g.of}`; showNames(); }
    });
    return { el, stop, update(v) {
      now = v;
      const g = v.game;
      if (g.phase !== phase) {
        phase = g.phase;
        kicker.textContent = phase === 'reveal' ? 'Hands up' : 'Seconds left';
        if (phase === 'reveal') { num.textContent = '0'; line.el.firstChild.style.transform = 'scaleX(1)'; who.el.hidden = true; }
        task.replaceChildren(phase === 'answer' ? h('p', { class: 'fr-lede' }, 'True for you? Tap Yes or No on your phone. Your answer stays secret until the count.')
          : h('p', { class: 'hd-question' }, `How many of the ${g.of} said yes?`));
      }
      if (phase === 'reveal') return;
      if (phase === 'answer') row.set(g.playing.length, g.done.length); else row.set(g.of, g.of);
      words.classList.toggle('is-crowd', g.playing.length > 5);
      who.update(g.players.filter((p) => g.playing.includes(p.id)), (p) => g.done.includes(p.id));
    } };
  } };
}

// The whole game in one picture: a bar for each statement, as tall as the share of the room that said yes.
function recap(history) {
  if (!history.length) return null;
  const most = history.reduce((a, b) => (b.yes / b.of > a.yes / a.of ? b : a));
  return h('div', { class: 'hd-recap' },
    h('p', { class: 'fr-kicker' }, 'Hands up, statement by statement'),
    h('ul', { class: 'hd-shares', 'aria-label': 'Hands up for each statement' }, history.map((x, i) => h('li', { style: `--i:${i};--h:${Math.max(0.03, x.yes / x.of)}` },
      h('span', { class: 'hd-shares__bar', 'aria-hidden': 'true' }), h('span', { class: 'hd-shares__n' }, String(x.yes))))),
    h('p', {}, h('b', {}, 'Most hands up'), h('br'), `${most.statement}: ${most.yes} of ${most.of}.`));
}

function overScene(view) {
  const g = view.game;
  return { key: 'hands:over', make() {
    const host = view.lobby.players.find((p) => p.host);
    const el = frame('hd-over', view, [h('h1', { class: 'fr-winner' }, winnersLine(g.standings)), recap(g.history)],
      [h('p', { class: 'fr-kicker' }, 'Final scores'), standingsList(g.standings),
        h('p', { class: 'fr-lede' }, host ? `${host.name} can start another game from their phone.` : 'Start another game from a phone.')]);
    return { el };
  } };
}

export const tvScene = (view) => (view.game.phase === 'over' ? overScene(view) : statementScene(view));
