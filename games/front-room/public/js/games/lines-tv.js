// Line by Line on the TV: who is still drawing, each drawing played back as it was drawn, who named it and when, scores.
import { h, serverNow, secondsLeft, everyFrame, calm, seconds, sentence, timeLine } from '../ui.js';
import { strip, chips, standingsList, winnersLine, stageScale } from '../stage.js';
import { sheet } from '../ink.js';
import { worth } from './lines.js';

const NAME = 'Line by Line';
const frame = (cls, view, field, side) => h('section', { class: `fr-split ${cls}` }, h('div', { class: 'fr-field' }, field), h('div', { class: 'fr-side' }, strip(view, NAME), side));

function drawScene(view) {
  const g = view.game;
  return { key: `lines:draw:${g.round}`, make() {
    const num = h('p', { class: 'fr-giant', 'aria-hidden': 'true' });
    const who = chips('Who has handed in');
    const line = timeLine('Drawing time left');
    const el = frame('ln-draw', view,
      [h('p', { class: 'fr-kicker' }, 'Seconds left'), num, line.el],
      [h('p', { class: 'fr-kicker' }, `Round ${g.round} of ${g.rounds}`),
        h('h1', {}, 'Draw what your phone says'),
        h('p', { class: 'fr-lede' }, 'The TV plays your drawing back in the order you drew it. Start with the part that gives it away.'),
        who.el]);
    let now = view;
    const stop = everyFrame(() => {
      const u = now.game.until;
      num.textContent = String(secondsLeft(u));
      line.tick(u - now.game.draw.ms, u);
    });
    return { el, stop, update(v) { now = v; who.update(v.game.players, (p) => v.game.draw.done.includes(p.id)); } };
  } };
}

function showScene(view) {
  const g = view.game;
  return { key: `lines:show:${g.round}:${g.show.at}`, make() {
    const sh = sheet(`${g.show.artistName}'s drawing`);
    sh.el.dataset.zoom = stageScale();
    const kicker = h('p', { class: 'fr-kicker' });
    const title = h('h1', {});
    const body = h('div', { class: 'ln-body' });
    const value = h('p', { class: 'fr-giant ln-value', 'aria-hidden': 'true' });
    const caption = h('p', { class: 'ln-caption' });
    const who = chips('Who has answered');
    const progress = h('span', { class: 'ln-progress__fill' });
    const guessing = h('div', { class: 'ln-guessing' }, value, caption, who.el);
    body.append(guessing);
    const el = frame('ln-show', view, [h('div', { class: 'ln-easel' }, sh.el), h('div', { class: 'ln-progress', 'aria-hidden': 'true' }, progress)], [kicker, title, body]);
    let now = view, revealed = false;

    const stop = everyFrame(() => {
      const s = now.game.show;
      const t = serverNow() - s.startsAt;
      if (now.game.phase === 'reveal') { sh.draw(s.drawing, 1); progress.style.transform = 'scaleX(1)'; return; }
      let f = Math.max(0, Math.min(1, t / s.replay));
      if (calm()) f = Math.floor(f * 12) / 12; // in steps, not as a moving line
      sh.draw(s.drawing, f);
      progress.style.transform = `scaleX(${f})`;
      if (t < 0) { value.textContent = String(Math.ceil(-t / 1000)); caption.textContent = 'Answer on your phone as soon as you know'; }
      else { value.textContent = String(worth(t)); caption.textContent = t > s.replay ? 'Last chance' : 'points for naming it now'; }
    });

    function reveal(v) {
      revealed = true;
      const r = v.game.reveal, s = v.game.show;
      kicker.textContent = `${s.artistName} drew`;
      title.textContent = sentence(r.item);
      const rows = [...r.results].sort((a, b) => (b.pts - a.pts) || ((a.ms ?? 1e9) - (b.ms ?? 1e9)));
      const list = h('ol', { class: 'ln-results' }, rows.map((x, i) => h('li', { class: x.right ? 'is-right' : 'is-wrong', style: `--i:${i}` },
        h('span', { class: 'ln-results__name' }, x.name),
        h('span', { class: 'ln-results__how' }, x.right ? seconds(x.ms) : x.said ? `said ${x.said}` : 'no answer'),
        h('span', { class: 'ln-results__pts' }, x.right ? `+${x.pts}` : '0'))));
      const foot = h('p', { class: 'ln-artist', style: `--i:${rows.length}` }, rows.length ? `${s.artistName} earns ${r.artistPts}, the room's average.` : `Nobody was here to guess ${s.artistName}'s drawing.`);
      guessing.classList.add('is-leaving');
      setTimeout(() => { guessing.remove(); body.append(list, foot); }, calm() ? 0 : 200);
      el.classList.add('is-revealed');
    }

    return { el, stop, update(v) {
      now = v;
      const s = v.game.show;
      if (v.game.phase === 'show') {
        kicker.textContent = `Drawing ${s.at} of ${s.of}`;
        title.textContent = `What is ${s.artistName} drawing?`;
        who.update(v.game.players.filter((p) => p.id !== s.artist), (p) => s.locked.includes(p.id));
      } else if (!revealed) reveal(v);
    } };
  } };
}

function scoresScene(view) {
  const g = view.game;
  return { key: `lines:scores:${g.round}`, make() {
    const num = h('p', { class: 'fr-giant', 'aria-hidden': 'true' });
    const el = frame('ln-scores', view,
      [h('p', { class: 'fr-kicker' }, 'Next round in'), num],
      [h('p', { class: 'fr-kicker' }, `After round ${g.round} of ${g.rounds}`), h('h1', {}, 'Scores'), standingsList(g.standings)]);
    let now = view;
    const stop = everyFrame(() => { num.textContent = String(secondsLeft(now.game.until)); });
    return { el, stop, update(v) { now = v; } };
  } };
}

function overScene(view) {
  const g = view.game;
  return { key: 'lines:over', make() {
    const field = [h('p', { class: 'fr-kicker' }, NAME), h('h1', { class: 'fr-winner' }, winnersLine(g.standings))];
    let sh = null;
    if (g.best?.drawing) {
      sh = sheet(`${g.best.artistName}'s ${g.best.item}`);
      sh.el.dataset.zoom = stageScale();
      field.push(h('div', { class: 'ln-best' }, h('div', { class: 'ln-easel' }, sh.el),
        h('p', {}, h('b', {}, 'Quickest read'), h('br'), `${g.best.byName} named ${g.best.artistName}'s drawing of ${g.best.item} in ${seconds(g.best.ms)}.`)));
    }
    const host = view.lobby.players.find((p) => p.host);
    const el = frame('ln-over', view, field,
      [h('p', { class: 'fr-kicker' }, 'Final scores'), standingsList(g.standings),
        h('p', { class: 'fr-lede' }, host ? `${host.name} can start another game from their phone.` : 'Start another game from a phone.')]);
    const show = () => sh?.draw(g.best.drawing, 1);
    requestAnimationFrame(show);
    return { el, update: show };
  } };
}

export function tvScene(view) {
  const p = view.game.phase;
  if (p === 'draw') return drawScene(view);
  if (p === 'show' || p === 'reveal') return showScene(view);
  if (p === 'scores') return scoresScene(view);
  return overScene(view);
}
