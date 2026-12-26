// Last Word on the TV: one poster per opener. The opener stays put on the game's colour for the whole round while the
// words beside it change: who has handed in, then every ending unsigned, then whose they were. The best ending finishes
// the sentence in the big type.
import { h, secondsLeft, everyFrame, calm, timeLine } from '../ui.js';
import { strip, chips, standingsList, winnersLine } from '../stage.js';

const NAME = 'Last Word';
const names = (list) => (list.length < 2 ? list[0] || 'Someone' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const votes = (n) => `${n} vote${n === 1 ? '' : 's'}`;

// The largest type that fits: try each size (words.css, [data-size]) until `el` is no taller than `box` and no word is
// wider than its line. Only a word too long for every size is allowed to break. `el` is never the zoomed element itself:
// browsers disagree on how big one of those says it is.
function fit(el, box, sizes) {
  const blocks = [el, ...el.querySelectorAll('h1, p')];
  for (const wrap of ['normal', 'anywhere']) {
    el.style.overflowWrap = wrap;
    for (const size of sizes) {
      el.dataset.size = size;
      if (el.getBoundingClientRect().height <= box.getBoundingClientRect().height + 1 && blocks.every((b) => b.scrollWidth <= b.clientWidth + 1)) return;
    }
  }
}

function roundScene(view) {
  const g = view.game;
  return { key: `words:round:${g.round}`, make() {
    const opener = h('div', { class: 'wd-open wd-type' }, h('h1', { class: 'wd-big' }, g.opener));
    const middle = h('div', { class: 'wd-middle' }, opener);
    const note = h('p', { class: 'wd-note', role: 'status' });
    const line = timeLine('Time left');
    const body = h('div', { class: 'wd-body' });
    const el = h('section', { class: 'fr-split wd-round' },
      h('div', { class: 'fr-field' }, h('p', { class: 'fr-kicker' }, `${g.round} of ${g.rounds}`), middle, note, line.el),
      h('div', { class: 'fr-side' }, strip(view, NAME), body));
    let now = view, phase = null, part = null, timers = [];
    const later = (fn) => { if (calm()) fn(); else timers.push(setTimeout(fn, 160)); };

    const writing = () => {
      const num = h('p', { class: 'fr-giant', 'aria-hidden': 'true' });
      const who = chips('Who has handed in');
      return { el: h('div', { class: 'wd-write' }, num, h('p', { class: 'fr-lede' }, 'Finish the sentence on your phone. Then everyone picks a favorite.'), who.el),
        frame(v) { num.textContent = String(secondsLeft(v.game.until)); },
        update(v) { const w = v.game.write; who.update(v.game.players.filter((p) => w.playing.includes(p.id)), (p) => w.done.includes(p.id)); } };
    };
    const voting = (v) => {
      const list = h('div', {}, h('ul', { class: 'wd-lines wd-big', 'aria-label': 'Endings' }, v.game.vote.lines.map((text, i) => h('li', { style: `--i:${i}` }, h('p', {}, text)))));
      return { el: list, sizes: [44, 40, 34, 28, 25, 22, 20], update(u) { note.textContent = `Pick your favorite on your phone. ${u.game.vote.voted} of ${u.game.vote.voters} picked.`; } };
    };
    // One or two best lines go up in the big type to finish the sentence; the rest stay in the list. When more than two
    // tie there is no single line to put up, so they all stay in the list, marked in the game's colour.
    const revealing = (v) => {
      const all = v.game.reveal.lines;
      const best = all.filter((l) => l.best);
      const up = best.length <= 2 ? best : [];
      const rest = all.filter((l) => !up.includes(l));
      const row = (l, i) => h('li', { class: l.best ? 'is-best' : '', style: `--i:${rest.length - 1 - i}` },
        h('p', {}, h('span', { class: 'wd-text' }, l.text), h('span', { class: 'wd-gap' }, ' '), h('span', { class: 'wd-by' }, names(l.by))), h('span', { class: 'wd-votes' }, votes(l.votes)));
      if (up.length) {
        const win = h('div', { class: 'wd-win wd-type', style: `--i:${rest.length + 1}` },
          h('p', { class: 'wd-win__opener' }, v.game.opener),
          up.map((l) => h('div', { class: 'wd-win__line' }, h('p', { class: 'wd-win__text wd-big' }, l.text), h('p', { class: 'wd-win__by' }, `${names(l.by)}, ${votes(l.votes)}`))));
        later(() => { middle.replaceChildren(win); fit(win, middle, up.length > 1 ? [44, 40, 34, 28, 22] : [90, 77, 64, 44, 40, 28]); });
        opener.classList.add('is-leaving');
      }
      const lead = v.game.standings.filter((r) => r.place === 1);
      note.textContent = v.game.round >= v.game.rounds ? 'Final scores next.'
        : !lead[0]?.score ? '' : lead.length === 1 ? `${lead[0].name} leads with ${lead[0].score}.` : `${lead.length} players tie for the lead with ${lead[0].score}.`;
      const why = !all.length ? 'Nobody finished this one.' : all.length === 1 ? 'Only one ending this time, so there is no vote.' : !best.length ? 'No votes this time.' : up.length ? '' : `${best.length} endings tie for the best.`;
      return { el: h('div', { class: 'wd-result' }, why ? h('p', { class: 'fr-lede' }, why) : null, h('ol', { class: 'wd-lines wd-big is-signed' }, rest.map(row))), sizes: [40, 34, 28, 25, 22, 20] };
    };

    const refit = () => {
      if (opener.isConnected) fit(opener, middle, [90, 77, 64, 44]);
      const win = middle.querySelector('.wd-win');
      if (win) fit(win, middle, win.querySelectorAll('.wd-win__line').length > 1 ? [44, 40, 34, 28, 22] : [90, 77, 64, 44, 40, 28]);
      if (part?.sizes) fit(part.el, body, part.sizes);
    };
    const show = (v) => {
      const old = part;
      phase = v.game.phase;
      note.textContent = '';
      el.dataset.phase = phase;
      part = phase === 'write' ? writing() : phase === 'vote' ? voting(v) : revealing(v);
      const next = part;
      const put = () => { if (next !== part) return; body.replaceChildren(next.el); refit(); };
      if (!old) { put(); return; }
      old.el.classList.add('is-leaving');
      later(put);
    };
    document.fonts?.ready.then(refit);
    const stop = everyFrame(() => {
      const u = now.game;
      part?.frame?.(now);
      const ms = u.write?.ms || u.vote?.ms;
      if (ms) line.tick(u.until - ms, u.until);
    });
    return { el, stop() { stop(); timers.forEach(clearTimeout); }, update(v) {
      now = v;
      if (v.game.phase !== phase) show(v);
      part.update?.(v);
    } };
  } };
}

// The winner's name as big as it goes; a crowd at the top is counted, not listed.
function winnerTitle(rows) {
  const first = rows.filter((r) => r.place === 1);
  const text = first.length > 3 ? `${first.length} players tie` : winnersLine(rows);
  return h('div', { 'data-size': text.length <= 16 && text.split(' ').every((w) => w.length <= 9) ? '90' : '64' }, h('h1', { class: 'wd-winner wd-big' }, text));
}

function overScene(view) {
  const g = view.game;
  return { key: 'words:over', make() {
    const best = g.best && h('div', { class: 'wd-best wd-type' }, h('p', { class: 'wd-best__label' }, 'Best line of the night'),
      h('p', { class: 'wd-win__opener' }, g.best.opener), h('p', { class: 'wd-win__text wd-big' }, g.best.ending), h('p', { class: 'wd-win__by' }, `${names(g.best.by)}, ${votes(g.best.votes)}`));
    const room = best && h('div', { class: 'wd-bestbox' }, best);
    const host = view.lobby.players.find((p) => p.host);
    const el = h('section', { class: 'fr-split wd-over' },
      h('div', { class: 'fr-field' }, winnerTitle(g.standings), room),
      h('div', { class: 'fr-side' }, strip(view, NAME), h('p', { class: 'fr-kicker' }, 'Final scores'), standingsList(g.standings),
        h('p', { class: 'fr-lede' }, host ? `${host.name} can start another game from their phone.` : 'Start another game from a phone.')));
    const size = () => { if (best) fit(best, room, [44, 40, 34, 28, 22]); };
    document.fonts?.ready.then(size);
    let sized = false;
    return { el, update() { if (!sized) { sized = true; size(); } } };
  } };
}

export const tvScene = (view) => (view.game.phase === 'over' ? overScene(view) : roundScene(view));
