// Plain DOM helpers shared by the screens.
export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
export const svgHtml = (html, cls = 'wd-avwrap') => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; return s; };
