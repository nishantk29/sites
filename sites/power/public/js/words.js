// Narrow the list to the words typed. Matches the term first, then its meaning.
const input = document.getElementById('w-find');
const found = document.getElementById('w-found');
const sections = [...document.querySelectorAll('.stop')].map((el) => ({ el, items: [...el.querySelectorAll('.words > div')].map((d) => ({ d, term: d.querySelector('dt').textContent.toLowerCase(), all: d.textContent.toLowerCase() })) }));
const every = sections.flatMap((s) => s.items);

function show() {
  const q = input.value.trim().toLowerCase();
  const inTerm = every.filter((i) => i.term.includes(q));
  const hits = new Set(inTerm.length ? inTerm : every.filter((i) => i.all.includes(q)));
  for (const s of sections) {
    for (const i of s.items) i.d.hidden = !hits.has(i);
    s.el.hidden = !s.items.some((i) => hits.has(i));
  }
  found.textContent = !q ? '' : hits.size ? `${hits.size} ${hits.size === 1 ? 'word' : 'words'}` : 'Nothing here by that name. Try a shorter word.';
}
input.addEventListener('input', show);
document.getElementById('find').addEventListener('submit', (e) => e.preventDefault());
document.getElementById('find').hidden = false;
