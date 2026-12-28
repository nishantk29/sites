// Gettysburg's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

const STONE = 'https://gettysburg.stonesentinels.com/battle-of-gettysburg-facts';

page({
  file: 'gettysburg/index.html',
  title: 'Gettysburg, 1863 - Battles',
  description: 'Three days at Gettysburg on the real shape of the ground, as a moving hand-coloured print you can play, pause and turn.',
  script: '/js/gettysburg/main.js',
  css: ['/css/theatre.css', '/css/gettysburg.css'],
  preload: '/fonts/besley-latin-700-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Gettysburg</h1><p>1 to 3 July 1863, Pennsylvania, United States. The strategy: use the ground.</p><p class="hour" id="hour">1 July, 5 am</p></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/gettysburg-small.webp"><img class="stage__still" src="/openings/gettysburg.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A hand-coloured print of the hills, farms and roads round Gettysburg, seen from among the soldiers. Two armies fight across it. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving print. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 10</p>
  <h2 id="title">A war over slavery</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>1 to 3 July 1863.</strong> A crossroads town in Pennsylvania, in the United States, ringed by low ridges.</p>
    <ul class="opening__sides">
      <li><i class="k k--union"></i><span><strong>Blue:</strong> the Union army under Meade, 83,000 to 94,000 men.</span></li>
      <li><i class="k k--confederate"></i><span><strong>Red:</strong> Lee’s Confederate army, 69,000 to 75,000 men.</span></li>
    </ul>
    <p class="opening__why">Lee is trying to win the war on Northern ground. It is his last invasion of the North.</p>
  </div>
  <dl class="lesson">
    <div><dt>The Union wants</dt><dd id="union">Meet Lee’s army before it goes deeper into the North.</dd></div><div><dt>The Confederacy wants</dt><dd id="confederacy">Take the war north, and win on Northern ground.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the ridges. Whoever holds the high ground each day decides who has to attack uphill.</p>
  <p class="lesson__why" id="why">Lee had marched into Pennsylvania. Neither side had picked this town for a battle.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Take the high ground, and make the enemy cross open fields to reach you.</p>
    <p class="lesson__where">The same idea as <a href="/agincourt/">Agincourt</a>, 1415: make the bigger army cross bad ground.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch Pickett’s Charge again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">Eleven slaveholding states have left the Union to protect slavery. In June 1863 Lee takes his army north into Pennsylvania.</p></details>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="170" step="0.1" value="0"></label>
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
<p>One soldier stands for about <span id="scale">100</span>, and one cannon for about six.</p>
<p>A figure lying down stands for 100 soldiers killed, wounded, captured or missing. Most were not killed. In the wide view they are grey, and north is at the top.</p>
<ul class="key">
  <li><i class="k k--union"></i><span>Blue: the Union, the army of the United States, under Meade</span></li>
  <li><i class="k k--confederate"></i><span>Red: the Confederates, under Lee. Up close many wear grey or brown, as they did, with a red blanket roll.</span></li>
  <li><i class="k k--down"></i><span>Grey: soldiers lost</span></li>
</ul>
<p>The hills are the real ones, from survey measurements, but drawn seven times too tall.</p>
<p>In life Cemetery Ridge is a gentle rise, about 60 feet above the fields in front of it. Little Round Top stands about 150 feet above the valley beside it. That was enough to matter to people climbing it under fire.</p>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Union</th><th scope="col" role="columnheader">Confederate</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Soldiers</th><td data-label="Union">83,000 to 94,000</td><td data-label="Confederate">69,000 to 75,000</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Killed</th><td data-label="Union">3,155</td><td data-label="Confederate">about 4,700</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Wounded</th><td data-label="Union">14,531</td><td data-label="Confederate">about 12,700</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Captured or missing</th><td data-label="Union">5,369</td><td data-label="Confederate">about 5,800</td></tr>
    <tr role="row"><th scope="row" role="rowheader">All losses</th><td data-label="Union">23,055</td><td data-label="Confederate">23,000 to 28,000</td></tr>
  </tbody>
</table></div>
<p>Many of the wounded died later, so the true number of dead is higher. The picture uses the division tables from <a href="${STONE}/strength-casualties-usa">Stone Sentinels</a>. It leaves out most of the cavalry, including a fight about three miles east of town on 3 July.</p>
</aside>
<div class="prose__main">
<h2>The strategy: use the ground</h2>
<ul class="points">
  <li><strong>The ground.</strong> By the second day the Union army held a line of hills and ridges shaped like a fishhook. Every part of it was on high ground, and its ends and middle were close enough for troops to be moved along it.</li>
  <li><strong>The attack.</strong> Lee’s army had to attack uphill, through woods and over open fields.</li>
  <li><strong>The third day.</strong> On the third day about 12,500 Confederate soldiers crossed nearly a mile of open ground under cannon fire and then rifle fire, and a few hundred reached the Union line.</li>
</ul>
<p class="takeaway">The hills did the work that numbers could not.</p>
<h2>What the war was about</h2>
<p>Slavery was at the root of this war. When Mississippi left the United States in 1861, its leaders wrote down why: “Our position is <a href="https://www.nps.gov/articles/ms-secession.htm">thoroughly identified with the institution of slavery</a>.” On 1 January 1863 Lincoln’s Emancipation Proclamation declared people enslaved in the rebelling states free. A Union victory now meant the end of slavery there.</p>
<p>Slavery came north with Lee’s army. Between <a href="https://www.battlefields.org/learn/civil-war/battles/gettysburg">6,000 and 10,000 enslaved people</a> were made to cook, nurse, drive and dig for it. In Pennsylvania its soldiers seized Black people, some who had escaped slavery and some who had always been free, and sent them south. One historian’s careful estimate is <a href="https://emergingcivilwar.com/2020/05/06/the-confederate-slave-hunt-and-the-gettysburg-campaign">at least several hundred</a>. We don’t know what happened to most of them.</p>
<p>Abraham Brian, a free Black farmer, owned <a href="https://www.nps.gov/places/abraham-brian-farm.htm">12 acres on Cemetery Ridge</a>. He and his family fled before the army came. Part of Pickett’s Charge ended beside his house. He came home to broken windows, ruined crops and soldiers’ graves in his fields, repaired it all, and farmed there for several more years.</p>
<h2>After the battle</h2>
<p>The armies left thousands of wounded men in the town’s homes, churches and barns. Lee got his army back across the Potomac River into Virginia on the night of 13 July. On 4 July, the day after Pickett’s Charge, the Confederates had also <a href="https://www.nps.gov/gett/learn/historyculture/civil-war-timeline.htm">surrendered Vicksburg</a>, and with it the Mississippi River.</p>
<p>On 19 November Lincoln came to open <a href="https://www.nps.gov/places/soldiers-national-cemetery.htm">a cemetery for the Union dead</a> on Cemetery Hill. He spoke for two minutes and called for “a new birth of freedom”. Lee surrendered on 9 April 1865. That December the <a href="https://www.archives.gov/milestone-documents/13th-amendment">13th Amendment</a> ended slavery across the United States.</p>
<h2>What historians disagree about</h2>
<ul class="points">
  <li><strong>Confederate losses.</strong> Many units never sent in a full count. Older books say 28,000. A later count of the records, regiment by regiment, found about 23,000.</li>
  <li><strong>Pickett’s Charge.</strong> Historians <a href="https://encyclopediavirginia.org/entries/numbers-at-picketts-charge">still disagree</a> about how many guns fired, for how long, and how many men walked. Estimates run from 10,500 to 15,000 men. The name is unfair too: more than half of them were not Pickett’s.</li>
  <li><strong>Little Round Top.</strong> The usual story is that losing it would have lost the battle. <a href="https://journals.psu.edu/phj/article/viewFile/23310/23079">Who sent the troops there</a> was argued over for years, and some historians now think the hill mattered less than the legend says.</li>
  <li><strong>Sickles’s move.</strong> Moving forward to the Peach Orchard may have broken the Union line or broken up the attack on it. <a href="https://history.army.mil/portals/143/Images/Publications/catalog/75-10.pdf">People have argued about it</a> ever since.</li>
  <li><strong>Positions and times.</strong> The places are right to within a few hundred feet, but each division moves here as one tidy block. Watches in 1863 did not agree, and reports of the same event can be an hour apart. Farm fields and the edges of woods are simplified.</li>
</ul>
<h2>About the art</h2>
<ul class="points">
  <li><strong>What it is.</strong> This is new work in the manner of a hand-coloured lithograph, a print drawn in greasy crayon on stone and tinted with watercolour. It belongs to the same year as the battle.</li>
  <li><strong>The prints of 1863.</strong> <a href="https://www.metmuseum.org/art/collection/search/420770">Currier &amp; Ives of New York</a> sold a Gettysburg print in 1863. John Bachelder spent 84 days walking the field that summer and autumn, then published <a href="https://www.loc.gov/item/2007630422">a bird’s-eye view of all three days</a>, with every hill, wood and fence. The raised ground, the blue and red troops and the lettering here follow that idea.</li>
  <li><strong>The quilt.</strong> For Pickett’s Charge the picture changes to a pieced quilt. That is our own design. Its folds open ahead of the men so you feel how far they had to walk. The real field rolls a little and lay open to view.</li>
  <li><strong>What was left out.</strong> Those prints were made for Northern buyers and turned the battle into a glorious scene. We have kept the look and left out the glory. The Confederate flags are plain red cloth.</li>
  <li><strong>The lettering.</strong> The headings are set in Besley, based on the Clarendon type first cut in 1845 and <a href="https://rrk.finearts.utexas.edu/woodtype/antique">hugely popular with printers</a> by the 1860s.</li>
</ul>
<h2>Sources</h2>
<h3>The battle</h3>
<ul class="sources">
  <li><a href="https://www.nps.gov/gett/learn/historyculture/gettysburg-overview.htm">National Park Service, Gettysburg overview</a></li>
  <li><a href="https://www.nps.gov/civilwar/search-battles-detail.htm?battleCode=pa002">National Park Service, count of the forces</a></li>
  <li><a href="https://www.gettysburgpa.gov/185/Battle-History">Borough of Gettysburg, battle history</a><span class="note">For the losses in the table.</span></li>
  <li><a href="https://history.army.mil/portals/143/Images/Publications/catalog/75-10.pdf">U.S. Army Center of Military History, The Gettysburg Campaign</a></li>
  <li><a href="https://www.battlefields.org/learn/maps/gettysburg-july-1-3-1863">American Battlefield Trust, map of the three days</a></li>
</ul>
<h3>The numbers</h3>
<ul class="sources">
  <li><a href="${STONE}/strength-casualties-usa">Stone Sentinels, Union strength and losses by division</a></li>
  <li><a href="${STONE}/strength-casualties-csa">Stone Sentinels, Confederate strength and losses by division</a></li>
</ul>
<h3>People</h3>
<ul class="sources">
  <li><a href="https://www.nps.gov/articles/000/african-americans-gettysburg.htm">National Park Service, African Americans during the Gettysburg Campaign</a></li>
</ul>
<h3>The ground and the map</h3>
<ul class="sources">
  <li><a href="https://irma.nps.gov/DataStore/FileSource/Get/661529?filename=gett-eise_gri_rpt_body_print.pdf">National Park Service, geology and heights of the battlefield</a></li>
  <li>U.S. Geological Survey<span class="note">The heights.</span></li>
  <li><a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a><span class="note">Roads and streams, keeping only those that were there in 1863. © OpenStreetMap contributors.</span></li>
</ul>
</div>
</div>
</main>`,
});
