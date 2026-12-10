// Smudge, the home-screen mascot: a sheet of drawing paper with a scribble across it, two eyes and two legs, drawn like
// Odd Card's Odd. The kit (home.js, family.css) blinks the eyes (.f-mascot__eye) and wiggles the body (.f-mascot__body).
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="in-leg" x="38" y="98" width="10" height="15" rx="5"/><rect class="in-leg" x="72" y="98" width="10" height="15" rx="5"/>
  <g class="f-mascot__body"><rect class="in-paper" x="16" y="14" width="88" height="88" rx="8"/>
  <path class="in-line" d="M28 86C40 62 50 92 62 70S82 58 92 52"/>
  <ellipse class="f-mascot__eye in-eye" cx="46" cy="42" rx="6.5" ry="9.5"/><ellipse class="f-mascot__eye in-eye" cx="74" cy="42" rx="6.5" ry="9.5"/></g></svg>`;
