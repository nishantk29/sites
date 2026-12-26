(() => {
  const svg = document.getElementById('muster');
  const views = JSON.parse(document.getElementById('muster-views').textContent);
  const dots = [...svg.querySelectorAll('.d')];
  const names = svg.querySelector('.names');
  const says = document.getElementById('says');
  const SAID = {
    service: 'Three armed services, the shared services that support them, and the gendarmerie.',
    ministry: 'The gendarmerie has military status but sits mainly under the Interior Minister.',
    fire: 'About 13,000 soldiers and sailors work as firefighters and rescuers.',
    all: 'Everyone on active duty, military status being what they share.',
  };
  const home = dots.map((d) => [+d.getAttribute('cx'), +d.getAttribute('cy')]);

  // Dots move by transform from where the page drew them, so the browser can animate them cheaply.
  function show(view) {
    const { at, labels } = views[view];
    svg.dataset.view = view;
    dots.forEach((d, i) => {
      d.style.transform = `translate(${at[i][0] - home[i][0]}px, ${at[i][1] - home[i][1]}px)`;
    });
    names.replaceChildren(
      ...labels.map((l) => {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', 0);
        t.setAttribute('y', l.y);
        t.textContent = l.text;
        return t;
      }),
    );
    says.textContent = SAID[view];
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  }

  const bar = document.querySelector('.views');
  const buttons = [...bar.querySelectorAll('button')];
  bar.hidden = false;
  for (const b of buttons) b.addEventListener('click', () => show(b.dataset.view));

  const word = document.querySelector('.egg__word');
  word.addEventListener('click', () => {
    const note = document.getElementById('egg');
    note.hidden = !note.hidden;
    word.setAttribute('aria-expanded', String(!note.hidden));
  });
})();
