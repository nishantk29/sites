// The Gilded Chamber's own icons, drawn for this app (original artwork; nothing taken from any published game).
// 64x64 viewBox, single colour (currentColor), flat poster shapes so they print and recolour cleanly.
const A = {
  // Reform: a raised torch
  torch: '<path d="M32 4c7 7 9 13 6 19-1-4-3-6-6-7 1 4-1 7-4 9-2-5 0-12 4-21z"/><path d="M22 26h20l-3 7H25z"/><path d="M26 35h12l-3 25h-6z"/><path d="M24 26h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  // Decree: a shackle chain
  chain: '<g fill="none" stroke="currentColor" stroke-width="6"><rect x="6" y="22" width="22" height="14" rx="7" transform="rotate(-30 17 29)"/><rect x="21" y="25" width="22" height="14" rx="7" transform="rotate(-30 32 32)"/><rect x="36" y="28" width="22" height="14" rx="7" transform="rotate(-30 47 35)"/></g>',
  // The Boss: a half mask
  mask: '<path d="M6 20c8-5 18-6 26-2 8-4 18-3 26 2-1 15-8 25-17 25-4 0-7-3-9-7-2 4-5 7-9 7-9 0-16-10-17-25zm10 8c2 4 7 5 10 2-3-4-7-4-10-2zm32 0c-3-2-7-2-10 2 3 3 8 2 10-2z" fill-rule="evenodd"/><path d="M32 45v13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="58" r="3"/>',
  // Execution: a dagger
  dagger: '<path d="M32 3l5 9v26h-10V12z"/><path d="M18 38h28v5H18z"/><rect x="28.5" y="43" width="7" height="13" rx="2"/><circle cx="32" cy="59" r="3.5"/>',
  // Peek at the docket: an eye
  eye: '<path d="M2 32C10 18 21 12 32 12s22 6 30 20c-8 14-19 20-30 20S10 46 2 32zm30 13a13 13 0 1 0 0-26 13 13 0 0 0 0 26z" fill-rule="evenodd"/><circle cx="32" cy="32" r="6"/>',
  // Snap election: a ballot box
  ballot: '<path d="M10 30h44v26H10z"/><path d="M20 30V10h24v20" fill="none" stroke="currentColor" stroke-width="4"/><path d="m25 20 5 5 9-10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 37h16v3H24z" fill-opacity=".35"/>',
  // Inquiry: a magnifier
  lens: '<circle cx="26" cy="26" r="17" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="26" cy="26" r="11" fill-opacity=".2"/><path d="m39 39 18 18" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>',
  // The Speaker: a lectern with a gavel
  speaker: '<path d="M14 22h36l-5 8H19z"/><path d="M22 32h20l-2 24H24z"/><path d="M16 58h32v4H16z"/><path d="M36 6l12 7-3 5-12-7z"/><path d="M41 13l-9 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  // The Steward: a seal ring
  seal: '<circle cx="32" cy="30" r="22" fill-opacity=".25"/><circle cx="32" cy="30" r="22" fill="none" stroke="currentColor" stroke-width="5"/><path d="M32 16l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/><path d="M24 52h16l-3 9h-10z"/>',
  aye: '<circle cx="32" cy="32" r="27" fill-opacity=".2"/><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="4"/><path d="m19 33 9 9 18-19" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  nay: '<circle cx="32" cy="32" r="27" fill-opacity=".2"/><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="4"/><path d="m21 21 22 22m0-22L21 43" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  // The chamber: a round table seen from above with a column
  table: '<circle cx="32" cy="32" r="20" fill-opacity=".25"/><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width="3"/><g>' + Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<rect x="${(32 + 27 * Math.cos(a) - 3.5).toFixed(1)}" y="${(32 + 27 * Math.sin(a) - 3.5).toFixed(1)}" width="7" height="7"/>`; }).join('') + '</g><path d="M26 24h12M27 27v12m5-12v12m5-12v12M25 41h14" stroke="currentColor" stroke-width="2.5"/>',
  // Unrest: a cracked column
  unrest: '<path d="M18 8h28v5H18zM18 51h28v5H18z"/><path d="M22 13h20v38H22zm9 4-4 9 6 3-5 9 4 9" fill-rule="evenodd"/><path d="M31 17l-4 9 6 3-5 9 4 9" fill="none" stroke="currentColor" stroke-width="2"/>',
  // Card back sunburst
  sun: '<circle cx="32" cy="32" r="9"/>' + Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; const x1 = 32 + 13 * Math.cos(a); const y1 = 32 + 13 * Math.sin(a); const x2 = 32 + (i % 2 ? 22 : 29) * Math.cos(a); const y2 = 32 + (i % 2 ? 22 : 29) * Math.sin(a); return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="currentColor" stroke-width="${i % 2 ? 2 : 3.5}" stroke-linecap="square"/>`; }).join(''),
};
export const art = (name, cls = '') => (A[name] ? `<svg class="ico art ${cls}" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" focusable="false">${A[name]}</svg>` : '');
export const artInner = (name) => A[name] || '';
export const ART_NAMES = Object.keys(A);
export const ROLE_ART = { reformer: 'torch', cabal: 'chain', pretender: 'mask' };
export const POWER_ART = { investigate: 'lens', special: 'ballot', peek: 'eye', execute: 'dagger' };

// ---- the chamber: cameo portraits round a horseshoe desk ----------------------------------------------------------------
// A cameo is an ivory bust on coloured enamel in a gold oval. The ten sitters differ by hair and collar only, so a face
// never says anything about a role. Colours come from CSS (chamber.css): --enamel, --rim, --ivory, --hair, --robe.
const BUST = '<path class="cm-robe" d="M8 60c2-5 9-6.600 17-7.500h14c8 .9 15 2.500 17 7.500A31.100 40 0 0 1 8 60z"/><path class="cm-skin" d="M26 42h12v12c-3 5-9 5-12 0z"/><ellipse class="cm-skin" cx="32" cy="33" rx="11" ry="13.500"/>';
const HAIR = [
  { hair: '<path d="M20 33c-2-13 4-19 13-19 8 0 13 6 11 19-1-5-3-8-6-9-6 2-12 1-15-1-2 3-3 6-3 10z"/>', neck: '<path d="m25 53 7 8 7-8 4 2-11 14-11-14z"/>' },
  { back: '<circle cx="32" cy="11" r="6.5"/>', hair: '<path d="M20 34c-2-14 4-20 12-20s14 6 12 20c-2-7-6-11-12-11s-10 4-12 11z"/>', neck: '<path d="M22 55c6 6 14 6 20 0l2 4c-7 7-17 7-24 0z"/>' },
  { back: '<path d="M18 32c0-13 6-19 14-19s14 6 14 19c0 9 2 16 4 22H14c2-6 4-13 4-22z"/>', hair: '<path d="M20 34c-1-13 4-20 12-20s13 7 12 20c-2-6-4-10-9-13-4 6-10 9-15 13z"/>', neck: '<path d="m24 54 8 13 8-13 3 1-11 19-11-19z"/>' },
  { back: '<path d="M17 31c0-12 6-18 15-18s15 6 15 18v13H17z"/>', hair: '<path d="M21 31c0-10 4-16 11-16s11 6 11 16v-4H21z"/>', neck: '<path d="M25 53h14v5H25z"/>' },
  { back: '<g><circle cx="21" cy="24" r="7"/><circle cx="43" cy="24" r="7"/><circle cx="26" cy="17" r="7"/><circle cx="38" cy="17" r="7"/><circle cx="32" cy="14" r="7"/><circle cx="19" cy="32" r="5.5"/><circle cx="45" cy="32" r="5.5"/></g>', hair: '<path d="M21 31c1-8 5-11 11-11s10 3 11 11c-3-4-6-5-11-5s-8 1-11 5z"/>', neck: '<path d="M21 56c7 5 15 5 22 0l1 3c-8 6-16 6-24 0z"/>' },
  { hair: '<path d="M21 36c1 9 4 15 11 15s10-6 11-15c-2 3-4 4-6 4-3-2-7-2-10 0-2 0-4-1-6-4z"/><path d="M20 32c0-5 1-8 2-10l2 7zm24 0c0-5-1-8-2-10l-2 7z"/>', neck: '<path d="m24 54 8 7 8-7 4 1-9 15h-6l-9-15z"/>' },
  { back: '<path d="M43 20c9 3 9 15 6 24-4-3-7-9-7-15z"/>', hair: '<path d="M20 33c-2-12 4-19 13-19 8 0 12 6 11 17-3-6-8-9-13-9-4 2-9 5-11 11z"/>', neck: '<path d="M26 53h12l2 6H24z"/>' },
  { hair: '<path d="M18 28c-1-11 6-18 14-18s15 7 14 18c-5-6-9-8-14-8s-9 2-14 8z"/><path class="cm-fold" d="M20 21c6-6 16-8 24 0M22 16c6-3 13-3 19 1" fill="none"/><circle class="cm-pin" cx="32" cy="16" r="2.6"/>', neck: '<path d="m25 53 7 6 7-6 3 2-10 12-10-12z"/>' },
  { back: '<path d="M17 34c0-14 6-22 15-22s15 8 15 22c0 9 3 15 6 21H11c3-6 6-12 6-21z"/>', hair: '<path fill-rule="evenodd" d="M17 33c0-13 6-21 15-21s15 8 15 21c0 13-6 21-15 25-9-4-15-12-15-25zm5 1c0 9 4 13 10 13s10-4 10-13-4-13-10-13-10 4-10 13z"/>', neck: '' },
  { hair: '<path d="M21 28c-1-9 4-13 11-13 8 0 13 3 12 13-2-3-3-5-6-5l-9-1c-4 1-6 3-8 6z"/><path d="M26 41c3-2 9-2 12 0-2 2-10 2-12 0z"/>', neck: '<path d="M24 54l8 5 8-5v8l-8-4-8 4z"/>' },
];
export const cameo = (i, over = '') => {
  const h = HAIR[((i % HAIR.length) + HAIR.length) % HAIR.length];
  return `<svg class="cameo" viewBox="0 0 64 80" aria-hidden="true" focusable="false"><ellipse class="cm-rim" cx="32" cy="40" rx="32" ry="40"/><ellipse class="cm-enamel" cx="32" cy="40" rx="28" ry="36"/><g transform="translate(3.2 9) scale(.9)"><g class="cm-back">${h.back || ''}</g>${BUST}<g class="cm-hair">${h.hair}</g><g class="cm-neck">${h.neck}</g>${over}</g></svg>`;
};
// The Boss at the end: the same sitter with the gilded mask on.
export const MASK_ON = '<path class="cm-mask" fill-rule="evenodd" d="M18 27c5-3 10-3 14 0 4-3 9-3 14 0 0 8-4 13-8 13-3 0-5-2-6-4-1 2-3 4-6 4-4 0-8-5-8-13zm5 4c2 3 5 3 7 1-2-2-5-3-7-1zm18 0c-2-2-5-1-7 1 2 2 5 2 7-1z"/>';
// The horseshoe desk and the sun on the floor, on a 100 by 84 field. Seats stand on the same curve (deskSeat).
const RX = 41; const RY = 35; const CY = 41; const FROM = 142; const SWEEP = 256; // degrees, y down: from the lower left, over the top, to the lower right
const at = (deg, rx, ry) => [50 + rx * Math.cos((deg * Math.PI) / 180), CY + ry * Math.sin((deg * Math.PI) / 180)];
export const deskSeat = (i, n) => { const [x, y] = at(FROM + (n > 1 ? (i * SWEEP) / (n - 1) : SWEEP / 2), RX, RY); return [x, (y / 84) * 100]; };
const arc = (rx, ry, a = FROM - 8, b = FROM + SWEEP + 8) => { const [x1, y1] = at(a, rx, ry); const [x2, y2] = at(b, rx, ry); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${rx} ${ry} 0 1 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
export const chamberDesk = () => `<svg class="desk" viewBox="0 0 100 84" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <g class="dk-sun">${Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; const r = i % 2 ? 20 : 24; const w = 0.055; const p = (t, q) => `${(50 + t * Math.cos(q)).toFixed(2)} ${(CY + t * 0.86 * Math.sin(q)).toFixed(2)}`; return `<path d="M${p(16.5, a - w)}L${p(r, a)}L${p(16.5, a + w)}z"/>`; }).join('')}</g>
  <ellipse class="dk-floor" cx="50" cy="${CY}" rx="15.5" ry="13.4"/>
  <path class="dk-rim" d="${arc(33.5, 28.5)}"/><path class="dk-top" d="${arc(33.5, 28.5)}"/><path class="dk-line" d="${arc(31.2, 26.4)}"/></svg>`;
// The chamber with people in it but nothing to press: names are already escaped by the caller. Empty chairs fill it to `min`.
export const seatedChamber = (names, words = '', min = 0) => {
  const n = Math.max(names.length, min);
  return `<section class="round" aria-label="The table" style="--n:${n}">${chamberDesk()}<div class="round-felt">${words}</div>${Array.from({ length: n }, (_, i) => {
    const [x, y] = deskSeat(i, n); const who = names[i];
    return `<div class="knight ${who ? '' : 'is-empty'}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"><span class="knight-disc">${who ? cameo(i) : '<svg class="cameo" viewBox="0 0 64 80" aria-hidden="true"><ellipse class="cm-chair" cx="32" cy="40" rx="30" ry="38"/></svg>'}</span><span class="knight-name">${who || ''}</span></div>`;
  }).join('')}</section>`;
};
// How everyone plays, drawn: phones, cards, or both. The lit phone is the one the host holds.
const saPhone = (x, y, s, r, cls = '') => `<g class="sa-phone ${cls}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-13" y="-24" width="26" height="48" rx="4"/><circle cx="0" cy="-3" r="5"/><path d="M-6 13h12v3H-6z"/></g>`;
const saCard = (x, y, s, r) => `<g class="sa-card" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-15" y="-21" width="30" height="42" rx="3"/><circle cx="0" cy="0" r="7"/></g>`;
export const seatingArt = (kind) => `<svg class="seating-art" viewBox="0 0 300 130" aria-hidden="true">${kind === 'one' ? saCard(66, 78, 1.1, -16) + saCard(106, 69, 1.1, -8) + saCard(194, 69, 1.1, 8) + saCard(234, 78, 1.1, 16) + saPhone(150, 65, 2, 0, 'is-lit')
  : kind === 'mixed' ? saCard(52, 78, 1.25, -14) + saPhone(102, 68, 1.35, -7) + saCard(150, 65, 1.25, 0) + saPhone(198, 68, 1.35, 7, 'is-lit') + saCard(248, 78, 1.25, 14)
    : saPhone(46, 80, 1.3, -16) + saPhone(97, 69, 1.3, -8) + saPhone(150, 65, 1.45, 0, 'is-lit') + saPhone(203, 69, 1.3, 8) + saPhone(254, 80, 1.3, 16)}</svg>`;
