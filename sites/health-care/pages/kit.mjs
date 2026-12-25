// Small shared pieces: the source line under a section, a section, and the lists used inside it.
// More than three fold away, so a long list never outweighs the text it supports.
export const src = (...links) => {
  const list = links.map(([name, url]) => `<a href="${url}">${name}</a>`).join('');
  return links.length > 3 ? `<details class="hc-src"><summary>${links.length} sources</summary><p>${list}</p></details>` : `<p class="hc-src"><span>${links.length > 1 ? 'Sources' : 'Source'}</span>${list}</p>`;
};

// A section: heading at the left on a laptop, above on a phone. One ground for the whole page.
export const part = (id, title, body) => `<section class="hc-part" id="${id}" aria-labelledby="${id}-h"><div class="hc-in">
<h2 id="${id}-h">${title}</h2>
${body}
</div></section>`;

// The things seen through, drawn by tools/objects.py: [width, height].
const SIZE = { ambulance: [1252, 586], bill: [1154, 842], glasses: [795, 318], hospital: [1200, 870], microscope: [519, 991], padlock: [621, 760], piggybank: [788, 614], pills: [719, 614], stethoscope: [644, 940], wallet: [1102, 840] };
export const art = (name, now) => `<img class="hc-art" src="/art/${name}.webp" width="${SIZE[name][0]}" height="${SIZE[name][1]}" alt=""${now ? '' : ' loading="lazy"'} decoding="async">`;

// The top of a page: what it is about, in plain words, beside one thing seen through.
export const top = (name, title, lede, more = '') => `<section class="hc-hero"><div class="hc-in hc-top hc-top-${name}"><div class="hc-words"><h1>${title}</h1>
<p class="hc-lede">${lede}</p>${more}</div>
${art(name, true)}</div></section>`;

export const defs = (items) => `<dl class="hc-defs">${items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;

export const steps = (items) => `<ol class="hc-steps">${items.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;

export const table = (head, rows, caption) => `<div class="hc-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// The second layer: more detail for people who work in the system, closed until asked for.
export const deep = (title, body) => `<details class="hc-deep"><summary>${title}</summary><div>${body}</div></details>`;

// Rows that open: [name, the detail, a short note beside the name].
export const opens = (items) => `<div class="hc-opens">${items.map(([t, d, note]) => `<details><summary><b>${t}</b>${note ? `<span${/^[\d.]+%$|^about/.test(note) ? ' class="fig"' : ''}>${note}</span>` : ''}</summary><div>${d}</div></details>`).join('')}</div>`;

