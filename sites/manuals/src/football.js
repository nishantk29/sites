// A hidden manual. Search for Arsenal and you get theirs. Nothing on the site points to it.
const ASKED = /^(the )?(arsenal( fc)?|gunners|invincibles)$/i;
export const isFootball = (q) => ASKED.test(q);

const PARTS = [
  ['In the box', '38 league matches: 26 wins and 12 draws. 73 goals scored, 26 let in.'],
  ['Not in the box', 'Defeats. If you find one, you have the wrong season.'],
  ['How long it lasts', '49 league matches in a row, from May 2003 to October 2004.'],
];

export const footballPage = () => ({
  title: 'How to go a whole season unbeaten | Manuals',
  description: 'A manual for one football season.',
  noindex: true,
  body: `<div class="how__top">
<section class="top">
  <h1>How to go a whole season unbeaten</h1>
  <p class="lead">Arsenal, 2003/04 model. Put the 32 panels together, then don’t lose.</p>
  <p class="how-link"><a href="/search?q=arsenal&amp;only=manuals">Search the real manuals for “arsenal”</a></p>
</section>
<figure class="how__fig">
  <svg class="how__art" data-how="football" viewBox="130 10 380 380" role="img" aria-label="A football taken apart, its 32 panels hanging in the air"><use href="/art/football.svg#ink"/></svg>
  <button class="nk-btn nk-btn--secondary how__replay" type="button" hidden>Put it together</button>
</figure>
</div>
<ul class="how__dates">${PARTS.map(([name, words]) => `<li><strong>${name}</strong> <span>${words}</span></li>`).join('')}</ul>`,
});
