// Clue, the board-tile mascot on the home screen: a $400 tile with eyes and legs, drawn like Odd Card's Odd.
// The kit (home.js, family.css) blinks the eyes (.f-mascot__eye) and wiggles the body (.f-mascot__body) once at a time.
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="cb-leg" x="38" y="96" width="10" height="16" rx="5"/><rect class="cb-leg" x="72" y="96" width="10" height="16" rx="5"/>
  <g class="f-mascot__body"><rect class="cb-tile" x="14" y="18" width="92" height="80" rx="8"/>
  <ellipse class="f-mascot__eye cb-eye" cx="45" cy="46" rx="5" ry="6"/><ellipse class="f-mascot__eye cb-eye" cx="75" cy="46" rx="5" ry="6"/>
  <text class="cb-value" x="60" y="84" text-anchor="middle">$400</text></g></svg>`;
