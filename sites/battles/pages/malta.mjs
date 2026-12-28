// The Siege of Malta's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const ISLAND = 'M37.0 -28.1L29.3 -24.1L24.6 -23.5L21.3 -20.7L15.1 -21.7L7.0 -21.4L4.1 -22.9L0.1 -22.4L-2.5 -20.1L-0.0 -18.6L-0.6 -17.5L-3.9 -14.5L-9.4 -11.4L-11.3 -12.8L-15.3 -10.2L-20.8 -10.2L-23.4 -8.2L-29.2 -9.8L-31.0 -7.6L-38.7 -4.3L-40.9 -2.1L-43.9 -5.1L-47.5 -5.1L-48.6 -5.7L-50.8 -10.2L-61.4 -12.0L-65.8 -11.8ZM41.0 -13.1L42.7 -12.0L44.8 -8.3L48.4 -7.4L51.5 -4.7L54.0 -0.7L53.4 2.3L51.4 4.4L44.4 6.1L40.0 6.7L37.8 6.3L34.9 7.7L32.7 7.0L28.2 7.4L28.3 5.2L31.1 1.2L30.1 -0.2L26.2 -1.4L25.6 -8.0L24.3 -9.8L24.3 -10.9L25.4 -11.4L27.6 -11.0L30.1 -12.7L31.6 -9.8L34.5 -12.6L38.2 -11.1L39.3 -9.2L41.0 -13.1ZM71.4 15.4L72.2 15.6L74.6 18.0L77.4 23.5L80.0 25.7L81.0 27.5L81.0 29.4L76.3 32.2L72.3 32.3L69.3 34.0L67.7 37.1L60.9 42.3L59.8 44.0L56.5 45.3L54.0 47.3L53.2 50.2L55.7 55.4L57.9 56.9L71.9 54.7L83.6 50.2L87.2 54.5L90.9 52.4L93.8 54.7L96.0 54.4L102.0 55.4L102.3 57.6L104.0 60.1L102.1 64.2L102.9 66.3L101.2 68.0L97.5 66.3L96.2 66.7L96.1 67.8L97.2 69.3L96.9 71.5L94.8 74.4L94.5 76.6L89.3 81.7L89.4 84.0L90.9 84.4L95.3 83.2L98.6 80.6L101.5 80.1L105.2 77.8L112.5 79.1L115.0 77.7L116.2 75.1L118.7 74.3L121.3 74.7L124.3 72.6L126.1 69.1L131.6 65.9L133.8 65.4L134.4 68.2L132.6 72.9L133.1 77.0L130.5 82.1L129.7 85.6L133.3 80.3L136.3 79.5L139.6 76.1L141.4 72.8L144.0 72.5L147.7 73.8L151.7 76.7L154.3 77.3L155.7 78.8L156.1 81.4L158.3 82.9L160.5 86.8L162.0 86.1L162.3 82.1L164.5 82.3L165.6 85.0L165.1 88.0L165.6 90.3L168.9 90.4L170.2 93.4L171.8 94.9L176.6 96.1L180.6 96.2L187.6 94.3L192.8 97.1L193.9 99.7L196.7 101.0L198.6 102.9L204.5 104.1L205.2 105.9L203.6 108.1L205.5 109.2L208.0 109.2L206.6 111.8L207.8 113.2L208.2 117.3L205.7 119.5L207.0 123.2L209.9 123.3L211.1 120.5L212.1 120.0L216.9 121.8L220.9 124.2L221.3 127.6L224.3 129.7L225.9 132.3L229.0 134.8L228.2 136.3L226.4 136.8L222.0 134.9L218.7 132.6L212.5 134.0L210.3 137.0L211.8 138.0L217.2 136.9L220.9 138.9L219.1 142.1L217.6 142.7L213.2 140.2L210.7 140.3L209.2 139.3L210.2 142.2L214.0 144.7L212.9 147.7L209.3 148.0L210.3 148.7L210.7 150.9L213.2 150.7L219.4 145.0L226.0 141.4L229.7 141.5L232.6 139.7L234.2 140.0L234.5 141.4L232.7 147.3L229.1 149.1L221.3 159.1L215.4 163.3L212.1 163.8L214.9 167.8L214.7 169.2L213.1 169.6L214.3 170.9L216.3 170.7L216.9 166.5L220.2 163.8L224.2 162.2L227.7 162.7L230.3 167.8L231.2 167.9L231.9 166.3L228.0 157.9L228.6 156.8L231.6 157.9L235.2 163.2L233.4 155.1L237.0 157.5L241.5 158.6L238.2 154.2L239.2 151.6L242.2 151.7L239.5 146.9L239.7 146.2L240.7 146.1L244.7 147.2L251.3 150.9L253.9 150.5L257.2 152.0L263.8 158.4L267.8 159.7L270.1 163.8L272.5 165.1L274.7 167.8L281.7 172.1L288.4 179.5L290.4 183.5L292.4 185.4L292.5 186.5L291.2 187.3L285.4 187.7L280.6 189.5L280.1 190.5L283.9 190.6L286.8 189.4L290.9 192.3L292.6 194.5L289.1 199.7L286.8 200.4L285.0 202.5L282.1 203.0L280.8 204.8L281.0 207.0L282.4 209.2L285.7 209.4L287.4 210.3L285.8 215.4L286.9 218.0L289.4 219.8L290.1 221.3L287.9 222.9L283.5 219.3L281.3 219.3L279.9 220.5L280.0 223.8L277.3 225.3L277.7 227.9L280.5 230.4L279.8 234.8L281.3 238.5L279.9 242.5L277.8 243.2L279.1 245.4L279.1 248.7L276.9 249.2L275.9 248.7L275.0 245.1L273.2 242.9L273.8 238.5L271.9 236.3L271.3 233.0L267.1 225.2L263.5 223.5L263.5 222.0L262.3 221.2L261.1 222.0L260.5 223.8L262.5 233.3L260.8 235.3L259.0 235.7L257.1 235.2L253.5 231.6L249.8 232.7L247.3 232.4L245.6 234.8L248.1 237.0L248.8 239.2L247.3 241.0L245.2 241.8L244.5 244.0L246.9 249.5L248.7 247.3L249.8 247.3L256.8 253.2L258.6 253.0L259.1 252.0L255.6 247.6L259.4 247.7L261.2 248.6L262.7 250.9L259.3 254.9L259.4 255.9L263.0 253.1L263.6 253.5L258.0 260.4L251.7 264.3L246.9 265.7L242.9 265.4L241.1 266.1L237.4 265.2L230.8 266.5L227.9 265.5L226.0 265.8L223.5 263.8L219.8 262.8L217.9 261.2L209.6 257.4L203.7 256.4L196.0 257.1L193.8 255.2L186.9 256.3L180.6 254.0L176.2 249.3L171.1 249.1L168.9 247.6L164.1 249.7L157.6 248.6L155.0 246.3L152.4 246.0L149.1 244.1L146.9 244.4L140.0 240.3L130.8 239.4L125.3 237.9L124.1 237.0L122.8 234.4L122.4 230.3L119.1 229.9L113.6 227.8L109.9 228.1L107.1 226.8L105.6 224.9L103.0 224.6L101.9 219.7L100.7 219.1L101.3 218.7L100.6 218.0L97.9 217.6L97.1 216.1L94.2 214.2L88.0 211.7L89.0 211.4L88.7 210.9L86.7 211.4L87.7 212.1L85.8 212.8L85.8 211.4L83.2 209.9L82.7 208.4L79.2 205.9L76.3 204.9L73.9 201.1L67.5 197.4L65.3 195.2L64.6 192.7L60.9 190.1L59.8 188.0L56.1 186.8L56.0 185.4L57.8 183.5L57.6 182.9L51.0 182.6L44.6 178.0L42.1 174.0L38.8 170.4L39.0 161.6L36.9 155.7L30.8 148.7L30.5 145.5L33.0 140.7L29.8 136.3L30.8 135.1L37.8 136.5L43.3 135.2L42.9 133.7L41.2 132.6L40.0 129.1L35.1 124.9L34.4 121.6L35.2 115.5L37.1 114.0L41.4 114.3L44.8 117.1L46.2 116.5L45.6 112.9L46.0 109.6L45.1 109.0L42.6 109.6L41.5 108.1L42.9 106.5L45.9 106.7L47.0 105.9L47.2 105.2L45.4 103.3L46.6 100.0L45.5 99.0L41.8 98.3L40.0 95.7L37.8 94.4L33.4 94.2L31.0 92.0L30.7 90.5L30.9 88.0L32.6 86.5L34.1 85.7L36.0 86.1L38.1 85.0L38.5 81.4L40.3 79.2L40.1 77.3L43.1 75.1L43.7 72.9L40.8 70.7L40.8 66.7L42.7 65.3L40.0 64.5L38.3 63.1L39.7 60.9L40.0 58.7L37.9 53.2L31.6 52.7L27.6 54.5L25.0 54.5L21.9 52.4L20.9 50.2L22.8 44.4L24.6 41.8L27.9 40.8L31.3 36.3L34.1 35.8L35.5 33.8L34.9 32.3L29.6 29.7L30.1 26.6L31.2 27.2L32.0 29.4L36.7 29.1L40.4 30.7L44.0 29.6L48.8 30.7L50.3 28.2L54.3 29.8L56.5 24.0L58.7 24.3L59.5 26.1L60.9 26.8L62.3 26.4L64.9 23.3L68.6 23.2L68.8 22.0L66.4 20.6L66.0 18.4L67.8 16.5L70.4 17.1L71.4 15.4Z';
const TIMES = 'https://timesofmalta.com/article';

page({
  file: 'malta/index.html',
  title: 'Siege of Malta, 1565 - Battles',
  description: 'Watch the four-month siege of Malta in 1565, as a moving wall painting you can play, pause and turn.',
  script: '/js/malta/main.js',
  css: ['/css/theatre.css', '/css/malta.css'],
  preload: '/fonts/della-respira-latin-400-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Siege of Malta</h1><p>18 May to 13 September 1565. The strategy: hold out.</p><div class="siege">
  <svg id="island" viewBox="0 0 320 303" role="img" aria-label="Map of the whole island of Malta. A red frame marks the harbour shown in the picture.">
    <rect class="sea" width="320" height="303"/>
    <path class="land" d="${ISLAND}"/>
    <rect class="window" x="201" y="124" width="57" height="58"/>
    <circle class="dot" cx="110" cy="163" r="5"/><text x="58" y="192">Mdina</text>
  </svg>
  <p id="date">18 May 1565</p>
  <p id="day">Day 1 of 119</p>
  <p id="news">The fleet rounds the island</p>
</div></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/malta-small.webp"><img class="stage__still" src="/openings/malta.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A wall painting of the siege, seen from among the men around Malta’s Grand Harbour, with forts, camps, armies and galleys that move. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving picture. The siege is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 10</p>
  <h2 id="title">The fleet arrives</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>May to September 1565.</strong> The island of Malta, in the middle of the Mediterranean.</p>
    <ul class="opening__sides">
      <li><i class="k k--red"></i><span><strong>Red or black with a white cross:</strong> the Knights of St John and their soldiers, perhaps 6,000 to 8,500 men.</span></li>
      <li><i class="k k--blue"></i><span><strong>Blue and gold:</strong> the Ottoman army and fleet, perhaps 22,000 to 40,000 men.</span></li>
    </ul>
    <p class="opening__why">Malta guards the sea road to the western Mediterranean. If it falls, the Ottomans can sail on.</p>
  </div>
  <dl class="lesson">
    <div><dt>The Knights want</dt><dd id="knights">Draw everyone inside the walls.</dd></div><div><dt>Mustafa wants</dt><dd id="ottomans">Land, and take the harbour.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> little Fort St Elmo. The Ottomans expect to take it in days, and it holds for weeks.</p>
  <p class="lesson__why" id="why">De Valette had perhaps 500 knights and 6,000 to 8,000 soldiers and Maltese militia. He drew them and the farm families inside the forts.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Hold your strongest points as long as you can, until help arrives.</p>
    <p class="lesson__where">The same idea, in small, at <a href="/gettysburg/">Gettysburg</a>: Buford’s cavalry held the ridges on the first morning until help came.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch St Elmo hold out again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">About 190 Ottoman ships are sighted on 18 May.</p></details>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="166" step="0.1" value="0"></label>
  <div class="controls__row controls__row--small">
    <label class="pick"><span class="pick__word">Speed</span> <select id="speed"><option value="read" selected>Read along</option><option value="0.5">Half</option><option value="1">Normal</option><option value="2">Twice</option></select></label>
    <label class="pick"><input type="checkbox" id="names" checked> Names</label>
    <button type="button" class="nk-btn nk-btn--secondary" id="follow" aria-pressed="true">Follow the action</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="closer">Closer</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="farther">Farther</button>
  </div>
</div>
</div>
<div class="prose">
<aside class="prose__side">
<h2>Reading the picture</h2>
<p>You go around the harbour close to the men, first with one side and then with the other. Press Farther a few times to rise above it all and see the whole harbour, with its places named and north at the top.</p>
<p>One figure stands for about <span id="scale">50</span> men, one galley for about five ships, and one small boat for about four. A few small groups, such as the riders from Mdina, are drawn with extra figures so you can see them.</p>
<p>People at work in the camps and towns, gun crews and oxen are there for life and stand for no number.</p>
<p>Men, ships and walls are drawn much larger than life, and the hills about two and a half times too steep.</p>
<ul class="key">
  <li><i class="k k--blue"></i><span>Blue coats and tall white caps: janissaries, the Sultan’s household infantry</span></li>
  <li><i class="k k--gold"></i><span>Gold and green: other Ottoman soldiers</span></li>
  <li><i class="k k--linen"></i><span>White coats: Ottoman volunteers</span></li>
  <li><i class="k k--plum"></i><span>Plum: corsairs from Tripoli and Algiers</span></li>
  <li><i class="k k--red"></i><span>Red or black with a white cross: the Order’s side. Most were not knights but Spanish, Italian and Maltese soldiers</span></li>
</ul>
<p>The siege took nearly four months and the picture takes under three minutes, so time does not run evenly. The assaults get longer than the weeks of digging and shelling between them. The date beside the picture tells you where you are.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Besiegers</th><th scope="col" role="columnheader">Defenders</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Usual range</th><td data-label="Besiegers">22,000 to 40,000</td><td data-label="Defenders">6,000 to 8,500</td></tr>
    <tr role="row"><th scope="row" role="rowheader">By Balbi, who was there</th><td data-label="Besiegers">About 28,500<span class="note">And more with the corsairs</span></td><td data-label="Defenders">6,100<span class="note">With 500 knights</span></td></tr>
    <tr role="row"><th scope="row" role="rowheader">Lost at St Elmo</th><td data-label="Besiegers">4,000 to 8,000</td><td data-label="Defenders">About 1,500</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead in all</th><td data-label="Besiegers">10,000 to over 30,000</td><td data-label="Defenders">About a third of the knights<span class="note">And thousands of soldiers and townspeople</span></td></tr>
  </tbody>
</table></div>
<p>The picture shows about 23,000 besiegers, of whom about 11,000 fall, and about 8,500 defenders. Many of the dead on both sides died of disease, which it cannot show. The townspeople, who carried stone, powder and the wounded all summer, are not shown either.</p>
</aside>
<div class="prose__main">
<h2>The strategy: hold out</h2>
<ul class="points">
  <li><strong>The choice.</strong> The Knights could not beat the Ottoman army in the open, so they did not try.</li>
  <li><strong>The forts.</strong> They held the forts and the walled towns of Birgu and Senglea, and made every step cost the besiegers time, men and food.</li>
  <li><strong>St Elmo.</strong> St Elmo was meant to fall in days and held for about four weeks. Boats brought in fresh men by night.</li>
</ul>
<p class="takeaway">All summer the garrison only had to last until help came, and on 7 September about 8,000 soldiers landed from Sicily.</p>
<h2>Why it was fought</h2>
<ul class="points">
  <li><strong>The Knights.</strong> The Knights of St John had held Malta since 1530. Their galleys raided Ottoman shipping, and took Muslim captives as slaves, just as corsairs such as Dragut raided Christian coasts and took slaves there.</li>
  <li><strong>The place.</strong> Malta also sits in the narrow part of the Mediterranean between Sicily and Africa.</li>
  <li><strong>The Sultan.</strong> Sultan Suleiman, who had driven the Order out of Rhodes in 1522, sent his army and fleet to take it.</li>
</ul>
<h2>After the siege</h2>
<p>The Ottomans never besieged Malta again, though a fleet raided the south of the island in 1614. With help from the Pope and the King of Spain, the Order laid the first stone of Valletta on Mount Sciberras on 28 March 1566.</p>
<p>Birgu became known as Vittoriosa, the victorious city. The Ottoman navy stayed strong, and took Cyprus from Venice in 1570 and 1571.</p>
<h2>What historians disagree about</h2>
<ul class="points">
  <li><strong>Ottoman numbers.</strong> The higher figures come from the winning side. A captain writing during the siege put the enemy at 22,000; de Valette later wrote 40,000.</li>
  <li><strong>How Dragut died.</strong> The usual story is a splinter of rock thrown up by a cannon shot. Recent research suggests that one of his own guns burst.</li>
  <li><strong>The breach at Castile.</strong> Later books describe a great mine and de Valette’s charge. The oldest accounts, by Balbi and Bosio, tell that week differently, and Bosio mentions no mine going off.</li>
  <li><strong>Dates.</strong> The small relief force reached Birgu on 3 or 5 July, and the last fight was on 11, 12 or 13 September, depending on the source. All dates use the old Julian calendar, ten days behind ours.</li>
  <li><strong>The general.</strong> Mustafa Pasha of the Kızılahmedli family commanded the army. He is often mixed up with Lala Mustafa Pasha, who took Cyprus a few years later.</li>
  <li><strong>Places.</strong> The shoreline and hills come from modern height data, with later causeways removed. The walls are simplified, and where each body of men stood is an estimate.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>The painter.</strong> Between 1576 and 1581, 11 to 16 years after the siege, the Italian painter Matteo Perez d’Aleccio painted it around the walls of the council hall in the Grand Master’s palace in Valletta.</li>
  <li><strong>This picture.</strong> This picture is new work in that manner, with brown brush outlines and the few colours that hold on lime plaster. He looked down on the harbour from high up, and here you go in among the men. It does not copy any of his scenes.</li>
  <li><strong>The edges.</strong> From high up you can see where the paint stops. Past it is bare plaster, with the red chalk drawing and squared lines a painter would work from.</li>
  <li><strong>The star of stone.</strong> While Fort St Elmo holds out the picture changes to cut marble and brass, which is our own design too. It shows two nights of about four weeks. The brass is not a real repair. It stands for the men the boats brought.</li>
  <li><strong>The winners’ picture.</strong> His paintings were made for the winners. No Ottoman picture of the siege is used here, and the Ottoman side of the story is known mostly from orders and registers kept in Istanbul.</li>
</ul>
<h2>Sources</h2>
<h3>The siege</h3>
<ul class="sources">
  <li><a href="${TIMES}/the-first-days-of-the-great-siege-of-malta.954706">The first days of the Great Siege</a><span class="note">By the historian Joseph F. Grima, Times of Malta.</span></li>
  <li><a href="${TIMES}/the-loss-of-fort-st-elmo-1565.799878">The loss of Fort St Elmo</a><span class="note">By the historian Joseph F. Grima, Times of Malta.</span></li>
  <li><a href="${TIMES}/lifting-1565-siege-malta-joseph-f-grima.978083">The lifting of the siege</a><span class="note">By the historian Joseph F. Grima, Times of Malta.</span></li>
  <li><a href="https://en.wikipedia.org/wiki/Great_Siege_of_Malta">Great Siege of Malta</a><span class="note">Wikipedia, for Balbi’s list of the two armies and how the accounts differ.</span></li>
  <li><a href="https://battlefieldatlas.app/battles/malta1565">Great Siege of Malta</a><span class="note">Battlefield Atlas, on positions and how the shore has changed.</span></li>
  <li><a href="https://univ-cotedazur.hal.science/hal-03597274/document">A Mediterranean strategy: the Great Siege of Malta</a><span class="note">On the wider war.</span></li>
</ul>
<h3>The Ottoman side</h3>
<ul class="sources">
  <li><a href="https://islamansiklopedisi.org.tr/piyale-pasa">Piyale Pasha</a><span class="note">TDV Encyclopaedia of Islam, in Turkish.</span></li>
  <li><a href="${TIMES}/the-great-siege-as-seen-from-the-turkish-perspective.665815">The Great Siege as seen from the Turkish perspective</a><span class="note">On Arnold Cassola’s work in the Istanbul archives.</span></li>
</ul>
<h3>The paintings</h3>
<ul class="sources">
  <li><a href="https://www.um.edu.mt/library/oar/bitstream/123456789/146849/1/Change_and_continuity.pdf">Change and continuity</a><span class="note">University of Malta, on the wall paintings.</span></li>
  <li><a href="https://www.rct.uk/collection/721033/the-siege-of-malta-1565-malta-independent-political-entity-35-5500-n-14-2600-e">The prints made from the wall paintings in 1582</a><span class="note">Royal Collection Trust.</span></li>
</ul>
<h3>What came after</h3>
<ul class="sources">
  <li><a href="https://www.centralbankmalta.org/en/450-anniv-valletta">The foundation of Valletta</a><span class="note">Central Bank of Malta.</span></li>
  <li><a href="https://www.britannica.com/place/Vittoriosa">Vittoriosa</a><span class="note">Encyclopaedia Britannica.</span></li>
  <li><a href="https://wirtizzejtun.com/the-turkish-raid-of-1614/">The raid of 1614</a><span class="note">Wirt iż-Żejtun.</span></li>
</ul>
<h3>The map</h3>
<ul class="sources">
  <li><a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a><span class="note">Shoreline and hills: open elevation data gathered by Mapzen.</span></li>
</ul>
</div>
</div>
</main>`,
});
