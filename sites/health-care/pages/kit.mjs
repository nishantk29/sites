// Small shared pieces: the source line under a section, and a band of full colour.
export const src = (...links) => `<p class="hc-src">Sources: ${links.map(([name, url]) => `<a href="${url}">${name}</a>`).join(', ')}</p>`;

export const band = (tone, id, title, body) => `<section class="hc-band hc-${tone}" id="${id}" aria-labelledby="${id}-h"><div class="hc-in">
<h2 id="${id}-h">${title}</h2>
${body}
</div></section>`;

export const defs = (items) => `<dl class="hc-defs">${items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;

export const steps = (items) => `<ol class="hc-steps">${items.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;

export const table = (head, rows, caption) => `<div class="hc-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
