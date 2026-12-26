// Runs before the page is drawn: an address that asks a question opens on its answer, not on the front page.
if (new URLSearchParams(location.search).get('q')?.trim()) document.documentElement.classList.add('asked');
