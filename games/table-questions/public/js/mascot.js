// Pip, the home-screen mascot: a speech bubble with two eyes and two legs, drawn like Odd Card's Odd.
// The kit (home.js, family.css) blinks the eyes (.f-mascot__eye) and wiggles the body (.f-mascot__body).
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="tq-leg" x="40" y="98" width="10" height="15" rx="5"/><rect class="tq-leg" x="70" y="98" width="10" height="15" rx="5"/>
  <g class="f-mascot__body"><path class="tq-bubble" d="M24 16H96Q106 16 106 26V74Q106 84 96 84H52L34 100V84H24Q14 84 14 74V26Q14 16 24 16Z"/>
  <ellipse class="f-mascot__eye tq-eye" cx="46" cy="46" rx="6.5" ry="9.5"/><ellipse class="f-mascot__eye tq-eye" cx="74" cy="46" rx="6.5" ry="9.5"/></g></svg>`;
