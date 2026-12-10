// Penny, the home-screen mascot: a brass coin with two eyes, standing on two legs, drawn like Odd Card's Odd.
// The kit (home.js, family.css) blinks the eyes (.f-mascot__eye) and wiggles the body (.f-mascot__body).
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="bw-leg" x="40" y="96" width="10" height="17" rx="5"/><rect class="bw-leg" x="70" y="96" width="10" height="17" rx="5"/>
  <g class="f-mascot__body"><circle class="bw-coin" cx="60" cy="56" r="44"/><circle class="bw-rim" cx="60" cy="56" r="34"/>
  <ellipse class="f-mascot__eye bw-eye" cx="47" cy="48" rx="6.5" ry="9.5"/><ellipse class="f-mascot__eye bw-eye" cx="73" cy="48" rx="6.5" ry="9.5"/>
  <path class="bw-smile" d="M48 70q12 9 24 0"/></g></svg>`;
