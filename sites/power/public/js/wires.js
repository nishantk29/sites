// The voltage slider: the same power on the same wire. Current goes as 1/V, heating as current squared.
const KV = [115, 138, 230, 345, 500, 765];
const $ = (id) => document.getElementById(id);
const input = $('kv');
const pct = (x) => `${x >= 0.095 ? Math.round(x * 100) : (x * 100).toFixed(1)}%`;
function draw() {
  const kv = KV[Number(input.value)];
  const current = KV[0] / kv;
  const heat = current * current;
  $('kv-out').textContent = `${kv} kV`;
  input.setAttribute('aria-valuetext', `${kv} kV`);
  $('i-out').textContent = pct(current);
  $('h-out').textContent = pct(heat);
  $('bar-i').setAttribute('width', 600 * current);
  $('bar-h').setAttribute('width', 600 * heat);
}
input.addEventListener('input', draw);
draw();
$('slide').hidden = false;
