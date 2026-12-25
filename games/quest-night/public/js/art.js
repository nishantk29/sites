// Quest Night's own icons, drawn for this app (original artwork, not taken from any published game).
// 64x64 viewBox, single colour (currentColor) so they take the side colours from CSS.
const A = {
  crown: '<path d="M8 47 12 21l11 12 9-19 9 19 11-12 4 26z"/><rect x="8" y="50" width="48" height="6" rx="2"/><circle cx="12" cy="18" r="3.2"/><circle cx="32" cy="11" r="3.2"/><circle cx="52" cy="18" r="3.2"/><path d="M29 40h6v5h-6z" fill-opacity=".45"/>',
  chalice: '<rect x="14" y="6" width="5" height="52" rx="2"/><path d="M19 9l35 12-35 13z"/><path d="M6 58c3-7 7-10 11-10s8 3 11 10z"/>',
  broken: '<path d="M32 3l4.5 7-2 15-5-1.2L27.5 10z"/><path d="m29.6 27.4 5.6 1.3-1.1 9.6h-6.2z" transform="rotate(8 31 33)"/><rect x="17" y="39" width="30" height="5" rx="2.5"/><rect x="29.5" y="44" width="5" height="11" rx="1.5"/><circle cx="32" cy="58.5" r="3.5"/><path d="M24 24l-5 3 3-6zm16 5 6 1-5-4z" fill-opacity=".6"/>',
  lantern: '<circle cx="32" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M22 14h20l-3 6H25z"/><path d="M24 22h16l3 26H21z" fill-opacity=".35"/><path d="M24 22h16l3 26H21zm3 3-2 20h14l-2-20z" fill-rule="evenodd"/><path d="M32 29c4 5 4 9 0 12-4-3-4-7 0-12z"/><path d="M18 50h28v6H18z"/>',
  good: '<path d="M32 4 54 12v18c0 15-10 25-22 30C20 55 10 45 10 30V12z" fill-opacity=".22"/><path d="M32 4 54 12v18c0 15-10 25-22 30C20 55 10 45 10 30V12zm0 5L14 15v15c0 12 8 21 18 25 10-4 18-13 18-25V15z" fill-rule="evenodd"/><circle cx="32" cy="29" r="6"/><path d="M32 16v5M32 37v5M19 29h5M40 29h5M23 20l3.5 3.5M37.5 34.5 41 38M23 38l3.5-3.5M37.5 23.5 41 20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  evil: '<path d="M32 4 54 12v18c0 15-10 25-22 30C20 55 10 45 10 30V12z" fill-opacity=".22"/><path d="M32 4 54 12v18c0 15-10 25-22 30C20 55 10 45 10 30V12zm0 5L14 15v15c0 12 8 21 18 25 10-4 18-13 18-25V15z" fill-rule="evenodd"/><path d="M36 16a14 14 0 1 0 0 26 11 11 0 1 1 0-26z"/>',
  approve: '<circle cx="32" cy="32" r="27" fill-opacity=".2"/><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="4"/><path d="m19 33 9 9 18-19" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  reject: '<circle cx="32" cy="32" r="27" fill-opacity=".2"/><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="4"/><path d="m21 21 22 22m0-22L21 43" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  table: '<circle cx="32" cy="32" r="20" fill-opacity=".25"/><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width="3"/><g>' + Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<circle cx="${(32 + 27 * Math.cos(a)).toFixed(1)}" cy="${(32 + 27 * Math.sin(a)).toFixed(1)}" r="4"/>`; }).join('') + '</g><path d="M32 18v22m-5-4h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
};
export const art = (name, cls = '') => (A[name] ? `<svg class="ico art ${cls}" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" focusable="false">${A[name]}</svg>` : '');
export const ART_NAMES = Object.keys(A);


// The shield behind each player and the banner behind each quest, drawn once and coloured by CSS.
export const SHIELD = '<svg class="shield" viewBox="0 0 48 54" aria-hidden="true"><path d="M24 2C17 6 10 8 3 8v20c0 12 9 19 21 24 12-5 21-12 21-24V8c-7 0-14-2-21-6z"/></svg>';
export const BANNER = '<svg class="banner-cloth" viewBox="0 0 48 62" preserveAspectRatio="none" aria-hidden="true"><path d="M2 0h44v60L24 48 2 60z"/></svg>';
// The table from above: one wedge for each player, in line with their seat. A wedge turns gold when its player joins the party.
export function tableTop(n, on, lead) {
  const pt = (r, a) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
  const step = (2 * Math.PI) / n; const at = (i) => Math.PI / 2 + (i - 0.5) * step;
  const wedge = (i) => `M${pt(88, at(i))}A88 88 0 0 1 ${pt(88, at(i + 1))}L${pt(50, at(i + 1))}A50 50 0 0 0 ${pt(50, at(i))}z`;
  return `<svg class="table-top" viewBox="0 0 200 200" aria-hidden="true"><circle class="tt-rim" cx="100" cy="100" r="98"/><circle class="tt-wood" cx="100" cy="100" r="92"/>${Array.from({ length: n }, (_, i) => `<path class="tt-w${i % 2 ? ' alt' : ''}${i === lead ? ' lead' : ''}" d="${wedge(i)}"/><path class="tt-on${on[i] ? ' is-on' : ''}" d="${wedge(i)}"/>`).join('')}<circle class="tt-hub" cx="100" cy="100" r="54"/><circle class="tt-ring" cx="100" cy="100" r="49"/></svg>`;
}
// A row of shields with a name under each: the roles in a setup, and who was who at the end.
export const court = (items, label) => `<ul class="court" aria-label="${label}">${items.map((x, i) => `<li class="a-${x.side}" style="--i:${i}"><span class="sh">${SHIELD}${x.icon}</span><b>${x.name}</b>${x.note ? `<small>${x.note}</small>` : ''}</li>`).join('')}</ul>`;
// How everyone plays, as a picture: a phone each, one phone in the middle, or phones and real cards.
const phone = (x, y, k, tilt, cls = '') => `<g class="sa-phone ${cls}" transform="translate(${x} ${y}) rotate(${tilt}) scale(${k})"><rect x="-15" y="-27" width="30" height="54" rx="5"/><path d="M0 -14C-4-12-7-11-10-11v8c0 6 5 10 10 13 5-3 10-7 10-13v-8c-3 0-6-1-10-3z"/></g>`;
const card = (x, y, k, tilt) => `<g class="sa-card" transform="translate(${x} ${y}) rotate(${tilt}) scale(${k})"><rect x="-16" y="-23" width="32" height="46" rx="4"/><path d="M0 -13C-4-11-7-10-10-10v8c0 6 5 10 10 13 5-3 10-7 10-13v-8c-3 0-6-1-10-3z"/></g>`;
export const seatingArt = (kind) => `<svg class="seating-art" viewBox="0 0 300 130" aria-hidden="true">${kind === 'one' ? card(70, 78, 1, -16) + card(108, 70, 1, -8) + card(192, 70, 1, 8) + card(230, 78, 1, 16) + phone(150, 65, 2, 0, 'is-lit')
  : kind === 'mixed' ? card(52, 78, 1.25, -14) + phone(102, 68, 1.35, -7) + card(150, 65, 1.25, 0) + phone(198, 68, 1.35, 7, 'is-lit') + card(248, 78, 1.25, 14)
    : phone(46, 80, 1.3, -16) + phone(97, 69, 1.3, -8) + phone(150, 65, 1.45, 0, 'is-lit') + phone(203, 69, 1.3, 8) + phone(254, 80, 1.3, 16)}</svg>`;
