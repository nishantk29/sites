// Original inline SVG art: title card and one icon per role.
const WOLF = '<path d="M33 66 36 38 47 49h6l11-11 3 28c0 9-8 15-17 17-9-2-17-8-17-17z"/>';
export const titleArt = `<svg viewBox="0 0 240 280" role="img" aria-label="Black ace of spades with a wolf silhouette under a full moon">
<rect x="6" y="6" width="228" height="268" rx="22" fill="#E8ECF7"/>
<text x="22" y="40" font-family="Rubik,sans-serif" font-weight="900" font-size="34" fill="#0C0C10">A</text>
<path d="M30 46c0 0-9 7-9 12a5 5 0 0 0 9 3c0 3-1 4-3 6h8c-2-2-3-3-3-6a5 5 0 0 0 9-3c0-5-9-12-9-12z" fill="#0C0C10" transform="translate(-3 -2) scale(.9)"/>
<circle cx="182" cy="62" r="34" fill="#13235B"/><circle cx="182" cy="62" r="29" fill="#F4F6FF"/>
<circle cx="172" cy="52" r="6" fill="#D5DBEE"/><circle cx="192" cy="72" r="8" fill="#D5DBEE"/><circle cx="190" cy="48" r="3.5" fill="#D5DBEE"/>
<g transform="translate(30 70) scale(1.8)"><path fill="#0C0C10" d="M50 6C50 6 10 38 10 60a20 20 0 0 0 34 14c-1 9-4 15-9 19h30c-5-4-8-10-9-19a20 20 0 0 0 34-14C90 38 50 6 50 6z"/>
<g fill="#E8ECF7" transform="translate(0 -6) scale(1)">${WOLF}</g><circle cx="44" cy="58" r="2.6" fill="#D6283A"/><circle cx="56" cy="58" r="2.6" fill="#D6283A"/></g>
</svg>`;
const icon = (body) => `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  wolf: icon('<path fill="#0C0C10" d="M10 8l14 12h16L54 8l4 26c0 14-12 22-26 24C18 56 6 48 6 34z"/><path fill="#E8ECF7" d="M24 38l8 6 8-6-3 10h-10z"/><ellipse cx="22" cy="31" rx="4.5" ry="3" fill="#D6283A" transform="rotate(16 22 31)"/><ellipse cx="42" cy="31" rx="4.5" ry="3" fill="#D6283A" transform="rotate(-16 42 31)"/>'),
  seer: icon('<path fill="#fff" d="M2 32C12 14 52 14 62 32 52 50 12 50 2 32z"/><circle cx="32" cy="32" r="12" fill="#2A46B0"/><circle cx="32" cy="32" r="5.5" fill="#0C0C10"/><circle cx="36" cy="28" r="2.4" fill="#fff"/>'),
  healer: icon('<path fill="#fff" d="M24 6h16v18h18v16H40v18H24V40H6V24h18z"/><path fill="#19A974" d="M29 17h6v12h12v6H35v12h-6V35H17v-6h12z"/>'),
  hunter: icon('<g fill="none" stroke="#0C0C10" stroke-width="5" stroke-linecap="round"><circle cx="32" cy="32" r="19"/><path d="M32 4v14M32 46v14M4 32h14M46 32h14"/></g><circle cx="32" cy="32" r="5" fill="#D6283A"/>'),
  villager: icon('<circle cx="32" cy="20" r="11" fill="#E8ECF7"/><path fill="#E8ECF7" d="M8 58c0-14 10-22 24-22s24 8 24 22z"/>'),
  moon: icon('<circle cx="32" cy="32" r="26" fill="#E8ECF7"/><circle cx="24" cy="24" r="5" fill="#C9D0E8"/><circle cx="42" cy="40" r="7" fill="#C9D0E8"/>'),
  sun: icon('<circle cx="32" cy="32" r="12" fill="#F2A93B"/><g stroke="#F2A93B" stroke-width="5" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M14 14l6 6M44 44l6 6M50 14l-6 6M20 44l-6 6"/></g>'),
  vote: icon('<path fill="#E8ECF7" d="M10 28h44v28H10z"/><path fill="#13235B" d="M24 28V16l8-8 8 8v12z" opacity="0"/><rect x="22" y="6" width="20" height="26" rx="3" fill="#D6283A" transform="rotate(-8 32 20)"/><path fill="#0C0C10" d="M22 40h20v5H22z"/>'),
  dawn: icon('<path fill="#F2A93B" d="M8 44a24 24 0 0 1 48 0z"/><path stroke="#E8ECF7" stroke-width="5" stroke-linecap="round" d="M4 52h56"/>'),
  skull: icon('<path fill="#fff" d="M32 6C18 6 10 16 10 28c0 8 4 12 8 14v10h28V42c4-2 8-6 8-14C54 16 46 6 32 6z"/><circle cx="23" cy="29" r="5.5" fill="#0C0C10"/><circle cx="41" cy="29" r="5.5" fill="#0C0C10"/>'),
};
