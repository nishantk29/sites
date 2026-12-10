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
// The flat mark: a 2 x 2 set of tiles with one turned out. Drawn on a 48 x 48 grid like the hub's marks.
export function mark(cls = 'mark') {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  for (const [x, y, extra] of [[5, 5, {}], [27, 5, {}], [5, 27, {}], [27, 27, { transform: 'rotate(14 35 35)', class: 'mark-odd' }]]) {
    const r = document.createElementNS(SVG, 'rect');
    for (const [k, v] of Object.entries({ x, y, width: 16, height: 16, rx: 3, ...extra })) r.setAttribute(k, v);
    s.append(r);
  }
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
