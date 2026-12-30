// Simple mode is off until someone turns it on (app.js). Read here, in the head, so the page never draws the full way first.
try { if (localStorage.getItem('simple') === '1') document.documentElement.setAttribute('data-simple', ''); } catch { /* private window */ }
