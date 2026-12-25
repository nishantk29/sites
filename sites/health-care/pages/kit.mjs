// Small shared pieces: the source line under a section, and a band of full colour.
// More than three fold away, so a long list never outweighs the text it supports.
export const src = (...links) => {
  const list = links.map(([name, url]) => `<a href="${url}">${name}</a>`).join('');
  return links.length > 3 ? `<details class="hc-src"><summary>${links.length} sources</summary><p>${list}</p></details>` : `<p class="hc-src"><span>${links.length > 1 ? 'Sources' : 'Source'}</span>${list}</p>`;
};

export const band = (tone, id, title, body) => `<section class="hc-band hc-${tone}" id="${id}" aria-labelledby="${id}-h"><div class="hc-in">
<h2 id="${id}-h">${title}</h2>
${body}
</div></section>`;

export const defs = (items) => `<dl class="hc-defs">${items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;

export const steps = (items) => `<ol class="hc-steps">${items.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;

export const table = (head, rows, caption) => `<div class="hc-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// The second layer: more detail for people who work in the system, closed until asked for.
export const deep = (title, body) => `<details class="hc-deep"><summary><span><em>Go deeper</em> ${title}</span></summary><div>${body}</div></details>`;

export const opens = (items) => `<div class="hc-opens">${items.map(([t, d, tone]) => `<details${tone ? ` class="${tone}"` : ''}><summary>${t}</summary><div>${d}</div></details>`).join('')}</div>`;

// Plain horizontal bars: [label, value, shown text]. Widths are relative to the largest value unless max is given.
export const bars = (rows, max) => { const top = max || Math.max(...rows.map((r) => r[1])); return `<ul class="hc-bars">${rows.map(([n, v, t, cls]) => `<li${cls ? ` class="${cls}"` : ''}><span>${n}</span><b>${t ?? v}</b><i style="--w:${(v / top * 100).toFixed(1)}" aria-hidden="true"></i></li>`).join('')}</ul>`; };
