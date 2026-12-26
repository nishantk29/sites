// The reading page: if the archive's picture of page one can't load, say so instead of leaving an empty frame.
const page = document.querySelector('.first-page');
const missing = document.querySelector('.first-page__missing');
const swap = () => { page.hidden = true; missing.hidden = false; };
if (page.complete && !page.naturalWidth) swap();
else page.addEventListener('error', swap);
