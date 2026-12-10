// Lex, the home-screen mascot: a letter tile with an L on it, two eyes and two legs, drawn like Odd Card's Odd.
// The kit (home.js, family.css) blinks the eyes (.f-mascot__eye) and wiggles the body (.f-mascot__body).
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="ll-leg" x="38" y="98" width="10" height="15" rx="5"/><rect class="ll-leg" x="72" y="98" width="10" height="15" rx="5"/>
  <g class="f-mascot__body"><rect class="ll-tile" x="16" y="14" width="88" height="88" rx="8"/>
  <path class="ll-letter" d="M52 62V88H74"/>
  <ellipse class="f-mascot__eye ll-eye" cx="46" cy="38" rx="6.5" ry="9.5"/><ellipse class="f-mascot__eye ll-eye" cx="74" cy="38" rx="6.5" ry="9.5"/></g></svg>`;
