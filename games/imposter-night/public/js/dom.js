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

const NS = 'http://www.w3.org/2000/svg';
export const s = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v);
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
};

// The mark: a canvas with one wobbly line and a star sticker, drawn on the hub's 48 x 48 grid.
export function mark(cls = 'mark') {
  return s('svg', { viewBox: '0 0 48 48', class: cls, 'aria-hidden': 'true' },
    s('rect', { x: 5, y: 7, width: 38, height: 34, rx: 3, class: 'mk-paper' }),
    s('path', { d: 'M10 33C16 18 22 36 28 22S36 16 38 14', class: 'mk-line' }),
    s('path', { d: 'M33 31l2 4.5 4.8.6-3.5 3.3.9 4.8-4.2-2.4-4.2 2.4.9-4.8-3.5-3.3 4.8-.6z', transform: 'translate(-1 -4) scale(.9)' }));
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
    if (el) { el.focus(); try { el.setSelectionRange(...pos); } catch { /* ignore */ } }
  }
}
