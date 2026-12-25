// Narrows the list of stops as you type. Without JavaScript the box stays hidden and the lists still open.
const box = document.querySelector('.stop-find'), input = box.querySelector('input'), none = document.querySelector('.stop-none');
const groups = [...document.querySelectorAll('.stops')].map((el) => ({ el, rows: [...el.querySelectorAll('li')].map((li) => ({ li, text: plain(li.textContent) })) }));
function plain(s) {
  return s.toLowerCase().replace(/\u00a0/g, ' ').replace(/\bstreet\b/g, 'st').replace(/\bavenue\b/g, 'av').replace(/\bsquare\b/g, 'sq').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
}
function find() {
  const words = plain(input.value).split(' ').filter(Boolean);
  let total = 0;
  for (const g of groups) {
    let n = 0;
    for (const r of g.rows) { const hit = words.every((w) => ` ${r.text}`.includes(` ${w}`)); r.li.hidden = !hit; n += hit; }
    g.el.open = words.length > 0 && n > 0;
    g.el.hidden = !n;
    total += n;
  }
  document.querySelector('.signs').hidden = words.length > 0;
  none.textContent = total ? '' : 'No subway stop has that name.';
}
input.addEventListener('input', find);
box.hidden = false;
if (input.value) find();
