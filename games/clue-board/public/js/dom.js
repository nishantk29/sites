// Tiny DOM helpers. Text always goes in as text, never as HTML, so a player's name cannot inject markup.
export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
};

const SVG = 'http://www.w3.org/2000/svg';
// The flat mark: a 3 x 3 board of tiles, one lit. Drawn on a 48 x 48 grid like the hub's marks.
export function mark(cls = 'mark') {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<rect x="4" y="6" width="12" height="10" rx="2"/><rect x="18" y="6" width="12" height="10" rx="2"/><rect x="32" y="6" width="12" height="10" rx="2"/><rect x="4" y="19" width="12" height="10" rx="2" opacity=".55"/><rect x="18" y="19" width="12" height="10" rx="2"/><rect x="32" y="19" width="12" height="10" rx="2" opacity=".55"/><rect x="4" y="32" width="12" height="10" rx="2"/><rect x="18" y="32" width="12" height="10" rx="2" opacity=".55"/><rect x="32" y="32" width="12" height="10" rx="2"/>';
  return s;
}

// Drafts keep what someone is typing alive when a new state redraws the screen.
export const drafts = {};
export function field(id, attrs = {}) {
  const el = h('input', { id, ...attrs });
  if (id in drafts) el.value = drafts[id];
  el.addEventListener('input', () => { drafts[id] = el.value; });
  return el;
}
export function keepFocus(render) {
  const a = document.activeElement;
  const id = a && a.id && a.tagName === 'INPUT' ? a.id : null;
  const pos = id ? [a.selectionStart, a.selectionEnd] : null;
  render();
  if (id) {
    const el = document.getElementById(id);
    if (el) { el.focus(); try { el.setSelectionRange(...pos); } catch { /* number inputs have no selection */ } }
  }
}

// What the player counts as a new screen: another screen, or the next step of a game. A redraw of the same one (a name
// added, a setting changed, a buzz) keeps the scroll where it is.
export const screenKey = (name, game) => [name, game?.phase, game?.round, game?.cur?.col, game?.cur?.row].join(':');

// Every screen is the kit's frame (docs/design-standard.md): a lead pane and a side pane that stack on a phone and sit
// side by side on a laptop or a phone held sideways. A play screen has a row across the top and gives the lead pane
// (the board, the clue) the wider column.
export function screen(lead, side, { play = false, top = null, h1 = true, cls = '' } = {}) {
  const heading = h1 ? h('h1', { class: 'f-sr-only' }, 'Top Rung') : null;
  return h('main', { id: 'main', class: `f-wrap${play ? ' f-wrap--play' : ''}${cls ? ` ${cls}` : ''}` },
    top ? h('div', { class: 'play-top' }, heading, top) : null,
    h('div', { class: 'f-pane f-pane--lead' }, top ? null : heading, lead),
    h('div', { class: 'f-pane f-pane--side' }, side));
}

// A closed panel (Host tools, Phone settings) is only filled when someone opens it: every move redraws the screen, and
// building panels nobody is looking at made a new question hitch on a slow phone.
export function panel(label, fill) {
  let filled = false;
  const box = h('details', { class: 'tools' }, h('summary', { onclick: () => { if (!filled) { filled = true; box.append(...[fill()].flat()); } } }, label));
  return box;
}

// The in-game screens are a scene and what to press: the scene is the night-blue wall the ladders lean on, running straight
// on from the top bar; the buttons are on the page below it, or beside it on a laptop. `more` is what is seldom needed.
export function scene(stage, ground, { cls = '', more = null } = {}) {
  return h('main', { id: 'main', class: `tr${ground ? '' : ' no-ground'}${cls ? ` ${cls}` : ''}` },
    h('div', { class: 'tr-stage' }, h('h1', { class: 'f-sr-only' }, 'Top Rung'), stage),
    ground ? h('div', { class: 'tr-ground' }, ground) : null,
    more ? h('div', { class: 'tr-more' }, more) : null);
}
// The player climbing: a plain playing piece, drawn in the CSS.
export const pawn = () => h('span', { class: 'tr-pawn', 'data-id': 'climber', 'aria-hidden': 'true' });
