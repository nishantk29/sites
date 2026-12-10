// Pip, the home-screen mascot: a die whose top two pips are its eyes, standing on two legs, drawn like Odd Card's Odd.
// The kit (home.js, family.css) blinks the eyes (.f-mascot__eye) and wiggles the body (.f-mascot__body) once at a time.
export const MASCOT = `<svg viewBox="0 0 120 120" focusable="false">
  <rect class="bd-leg" x="38" y="98" width="10" height="15" rx="5"/><rect class="bd-leg" x="72" y="98" width="10" height="15" rx="5"/>
  <g class="f-mascot__body"><rect class="bd-face" x="16" y="14" width="88" height="88" rx="12"/>
  <ellipse class="f-mascot__eye bd-pip" cx="44" cy="42" rx="6.5" ry="9.5"/><ellipse class="f-mascot__eye bd-pip" cx="76" cy="42" rx="6.5" ry="9.5"/>
  <circle class="bd-pip" cx="60" cy="62" r="6"/><circle class="bd-pip" cx="44" cy="82" r="6"/><circle class="bd-pip" cx="76" cy="82" r="6"/></g></svg>`;
