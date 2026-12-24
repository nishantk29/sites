// The needle leans the way frequency moves when supply and use do not match.
const fig = document.querySelector('.bal');
const input = fig.querySelector('input');
const needle = fig.querySelector('.bal__needle');
const out = fig.querySelector('output');
function show() {
  const v = Number(input.value);
  needle.setAttribute('transform', `rotate(${v * 12} 150 150)`);
  out.textContent = v === 0 ? 'Matched. The grid holds at 60 cycles a second.'
    : v > 0 ? 'Too much power. Frequency rises, and operators turn plants down.'
    : 'Too little power. Frequency falls, and operators call on reserves.';
  input.setAttribute('aria-valuetext', out.textContent);
}
input.addEventListener('input', show);
fig.hidden = false;
show();
