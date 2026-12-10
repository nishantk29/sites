// Fib, the home-screen mascot: a speech bubble with eyes holding the game's mark, two solid bars (the truths) and one
// outlined bar (the lie), drawn like Odd Card's Odd. The kit (home.js, family.css) blinks the eyes (.f-mascot__eye)
// and wiggles the body (.f-mascot__body) once at a time.
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="tt-leg" x="40" y="98" width="10" height="15" rx="5"/><rect class="tt-leg" x="70" y="98" width="10" height="15" rx="5"/>
  <g class="f-mascot__body"><path class="tt-bubble" d="M22 12h76a8 8 0 0 1 8 8v64a8 8 0 0 1-8 8H58l-14 12v-12H22a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z"/>
  <ellipse class="f-mascot__eye tt-eye" cx="46" cy="36" rx="5" ry="6"/><ellipse class="f-mascot__eye tt-eye" cx="74" cy="36" rx="5" ry="6"/>
  <rect class="tt-truth" x="30" y="52" width="60" height="7" rx="2"/><rect class="tt-truth" x="30" y="63" width="60" height="7" rx="2"/>
  <rect class="tt-lie" x="31.5" y="75.5" width="57" height="5" rx="2"/></g></svg>`;
