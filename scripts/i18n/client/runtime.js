// Translated pages only. The page arrives already translated; this covers the words its scripts write afterwards
// (chapter titles, lessons, button labels, the hour), by looking each one up as it appears.
const ATTRS = ['aria-label', 'aria-valuetext', 'title'];

export function start(words) {
  const patterns = Object.entries(words).filter(([en]) => /\{\d\}/.test(en)).map(([en, to]) => {
    const order = [...en.matchAll(/\{(\d)\}/g)].map((m) => m[1]);
    const re = new RegExp(`^${en.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(\\d+(?:[.,]\\d+)*)')}$`);
    // {1+} and {1-} turn a pm or am clock figure into the 24-hour one, for languages that write time that way.
    return (text) => { const m = re.exec(text); return m && to.replace(/\{(\d)([+-]?)\}/g, (_, n, half) => {
      const figure = m[order.indexOf(n) + 1];
      return half ? String((Number(figure) % 12) + (half === '+' ? 12 : 0)) : figure;
    }); };
  });
  const look = (text, drawn) => {
    const key = text.replace(/\s+/g, ' ').trim();
    if (!key) return null;
    // A word broken over two lines of a drawing can also be a word elsewhere, so a drawing has its own entries.
    let to = drawn && Object.hasOwn(words, `svg:${key}`) ? words[`svg:${key}`] : Object.hasOwn(words, key) ? words[key] : null;
    for (let i = 0; to == null && i < patterns.length; i++) to = patterns[i](key);
    return to == null || to === key ? null : to;
  };
  const text = (node) => { const to = look(node.data, node.parentNode?.namespaceURI === 'http://www.w3.org/2000/svg'); if (to != null) node.data = to; };
  const attr = (el, name) => { const v = el.getAttribute(name), to = v && look(v); if (to) el.setAttribute(name, to); };
  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return text(node);
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script, style')) return;
    ATTRS.forEach((a) => attr(node, a));
    node.childNodes.forEach(walk);
  };
  new MutationObserver((changes) => {
    for (const c of changes) {
      if (c.type === 'childList') c.addedNodes.forEach(walk);
      else if (c.type === 'characterData') text(c.target);
      else attr(c.target, c.attributeName);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributeFilter: ATTRS });
  walk(document.body);
}
