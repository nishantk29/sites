// The drawings, all made here: a stadium front in the Art Deco manner of Highbury's East Stand, a nineteenth century
// field gun, and two diagrams. No crest, badge, kit or sponsor mark is drawn. Colours come from site.css by class.

const rect = (x, y, w, h, cls, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} class="${cls}"/>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// One window: a tall steel frame with its glazing bars.
const win = (x, y, w, h) => rect(x, y, w, h, 'a-glass') + many(Math.floor(h / 26), (i) => rect(x, y + 22 + i * 26, w, 3, 'a-bar')) + rect(x + w / 2 - 1.5, y, 3, h, 'a-bar');

// A floodlight pylon, standing behind the stand.
const lamp = (x) => `<g>${rect(x - 4, 96, 8, 250, 'a-steel')}${rect(x - 34, 62, 68, 36, 'a-steel', 3)}${many(8, (i) => `<circle cx="${x - 24 + (i % 4) * 16}" cy="${72 + Math.floor(i / 4) * 16}" r="5.5" class="a-bulb"/>`)}</g>`;

const flag = (x, y) => `<path d="M${x} ${y}v-64" class="a-pole"/><path d="M${x + 2} ${y - 63}l44 11-44 13z" class="a-red"/>`;

export function facade(label) {
  const wing = (x) => rect(x, 270, 300, 230, 'a-stone') + rect(x, 262, 300, 14, 'a-trim')
    + many(6, (i) => win(x + 18 + i * 46, 300, 32, 82)) + many(6, (i) => win(x + 18 + i * 46, 404, 32, 62))
    + rect(x, 388, 300, 8, 'a-trim') + rect(x, 478, 300, 22, 'a-shade');
  return `<svg class="stand" viewBox="0 40 1200 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">
${rect(-2400, -1000, 6000, 1600, 'a-sky')}
<path d="M600 40 120 560h220zM600 40l480 520H860z" class="a-beam"/>
${lamp(96)}${lamp(1104)}
${wing(78)}${wing(822)}
${rect(378, 196, 444, 304, 'a-stone')}
${rect(404, 176, 392, 22, 'a-stone')}${rect(470, 148, 260, 30, 'a-stone')}${rect(530, 122, 140, 28, 'a-stone')}
${rect(378, 196, 444, 10, 'a-trim')}${rect(404, 176, 392, 7, 'a-trim')}${rect(470, 148, 260, 7, 'a-trim')}${rect(530, 122, 140, 7, 'a-trim')}
${flag(424, 176)}${flag(776, 176)}${flag(600, 122)}
${rect(410, 218, 380, 52, 'a-red')}
<text x="600" y="255" text-anchor="middle" class="a-name" textLength="340" lengthAdjust="spacingAndGlyphs">ARSENAL STADIUM</text>
${many(7, (i) => win(420 + i * 54, 292, 36, 130))}
${many(8, (i) => rect(402 + i * 54, 286, 10, 146, 'a-trim'))}
${rect(392, 432, 416, 14, 'a-trim')}
${many(3, (i) => rect(486 + i * 82, 450, 64, 50, 'a-red') + rect(517 + i * 82, 450, 3, 50, 'a-bar') + rect(490 + i * 82, 456, 56, 4, 'a-gold'))}
${rect(-2400, 500, 6000, 60, 'a-grass')}
${many(30, (i) => rect(-2400 + i * 200, 500, 100, 60, 'a-grass2'))}
${rect(-2400, 500, 6000, 5, 'a-line')}
</svg>`;
}

// A smooth-bore field gun on its carriage, side view: spoked wheel, ringed barrel, trail to the ground, shot beside it.
export const cannon = `<svg class="gun" viewBox="0 0 320 200" aria-hidden="true" focusable="false">
<g class="gun-smoke"><circle cx="292" cy="56" r="14"/><circle cx="310" cy="44" r="11"/><circle cx="304" cy="68" r="9"/></g>
<g class="gun-body">
<path d="M30 180 134 112l22 18-112 58z" class="g-wood"/>
<g class="g-barrel" transform="rotate(-14 140 108)">
<circle cx="66" cy="108" r="9" class="g-bronze"/>
<path d="M74 86h38l176 10v24l-176 10H74q-10-22 0-44z" class="g-bronze"/>
<path d="M96 85h9v46h-9zM150 89h8v38h-8zM214 92h7v32h-7z" class="g-ring"/>
<rect x="272" y="92" width="22" height="32" rx="3" class="g-ring"/>
<ellipse cx="294" cy="108" rx="4" ry="9" class="g-bore"/>
<path d="M84 94h180" class="g-shine"/>
</g>
<circle cx="140" cy="138" r="52" class="g-tyre"/>
<circle cx="140" cy="138" r="43" class="g-felloe"/>
${many(6, (i) => `<path d="M${(140 - 43 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(138 - 43 * Math.sin((i * Math.PI) / 6)).toFixed(1)}L${(140 + 43 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(138 + 43 * Math.sin((i * Math.PI) / 6)).toFixed(1)}" class="g-spoke"/>`)}
<circle cx="140" cy="138" r="12" class="g-bronze"/>
</g>
<circle cx="236" cy="181" r="12" class="g-shot"/><circle cx="262" cy="181" r="12" class="g-shot"/><circle cx="249" cy="160" r="12" class="g-shot"/>
<g class="gun-ball"><circle cx="292" cy="68" r="11" class="g-ball"/><path d="M286 64l6-3 6 5-3 8-8-1z" class="g-patch"/></g>
</svg>`;

// Where the two clubs were: a sketch map of London, roughly to scale, with the river. Every label sits to the right of
// its dot, the same gap away. The river is drawn past both sides of the picture so it never ends in mid-air.
const place = (x, y, r, dot, name, note) => `<circle cx="${x}" cy="${y}" r="${r}" class="${dot}"/>
<text x="${x + r + 16}" y="${y + 8}" class="m-name">${name}</text><text x="${x + r + 16}" y="${y + 44}" class="m-note">${note}</text>`;

export const map = `<svg class="map" viewBox="0 0 640 520" role="img" aria-labelledby="map-t map-d">
<title id="map-t">Arsenal's move across London in 1913</title>
<desc id="map-d">Arsenal left Plumstead, south of the Thames near Woolwich, for Highbury, about four miles from Tottenham's ground at White Hart Lane.</desc>
<path d="M-900 330C-500 300-90 317 0 340C70 358 130 400 196 380s44-52 100-48 50 66 108 62 40-62 96-58 80 40 140 30s260-50 900-20" class="m-river"/>
<path d="M352 440C316 366 196 330 188 252" class="m-move"/>
<path d="m176 270 12-18 12 18" class="m-head"/>
<path d="M194 205 230 68" class="m-near"/>
<text x="232" y="149" class="m-note">about 4 miles</text>
${place(236, 52, 17, 'm-tot', 'White Hart Lane', 'Tottenham')}
${place(188, 220, 17, 'm-ars', 'Highbury', 'Arsenal from 1913')}
${place(360, 450, 12, 'm-old', 'Plumstead', 'Arsenal until 1913')}
<text x="0" y="440" class="m-note">River Thames</text>
</svg>`;


// Stamford Bridge as it opened in 1905: the long stand with the gable Archibald Leitch liked, the earth bank heaped
// up behind, and the running track that was there first.
const crowd = (x, y, cols, rows, dx, dy) => many(rows, (r) => many(cols, (c) => `<circle cx="${x + c * dx + (r % 2) * (dx / 2)}" cy="${y + r * dy}" r="4.5" class="c-head${(c * 7 + r * 3) % 5 === 0 ? ' c-head--blue' : ''}"/>`));
const blueFlag = (x, y) => `<path d="M${x} ${y}v-56" class="c-pole"/><path d="M${x + 2} ${y - 55}l40 10-40 12z" class="c-blue"/>`;
const hurdle = (x) => `<path d="M${x} 522v-30h34v30" class="c-hurdle"/>`;

export function bridge(label) {
  return `<svg class="stand" viewBox="0 40 1200 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">
${rect(-2400, -1000, 6000, 1600, 'c-sky')}
<path d="M-2400 440H20C150 300 250 250 420 262S700 330 760 440H3600v70H-2400z" class="c-bank"/>
${crowd(130, 356, 26, 4, 22, 20)}
${blueFlag(330, 268)}${blueFlag(120, 330)}
${rect(560, 232, 580, 24, 'c-roof')}
<path d="M560 232 590 190h520l30 42z" class="c-roof2"/>
<path d="M770 192 850 116l80 76z" class="c-roof"/>
<path d="M794 184 850 132l56 52z" class="c-wall"/>
${blueFlag(850, 120)}
${rect(560, 256, 580, 184, 'c-wall')}
${crowd(578, 312, 24, 5, 23, 24)}
${many(9, (i) => rect(566 + i * 70.5, 256, 8, 184, 'c-post'))}
${rect(560, 256, 580, 8, 'c-post')}
${rect(696, 266, 308, 34, 'c-sign')}
<text x="850" y="291" text-anchor="middle" class="c-name" textLength="276" lengthAdjust="spacingAndGlyphs">STAMFORD BRIDGE</text>
${rect(-2400, 440, 6000, 8, 'c-post')}
${rect(-2400, 448, 6000, 82, 'c-track')}
${rect(-2400, 476, 6000, 3, 'c-line')}${rect(-2400, 504, 6000, 3, 'c-line')}
${hurdle(360)}${hurdle(760)}${hurdle(1010)}
${rect(-2400, 530, 6000, 40, 'c-grass')}
${many(30, (i) => rect(-2400 + i * 200, 530, 100, 40, 'c-grass2'))}
${rect(-2400, 530, 6000, 4, 'c-line')}
<circle cx="180" cy="526" r="16" class="c-ball"/><path d="M164 526h32M180 510v32" class="c-seam"/>
</svg>`;
}

// The Kop as rebuilt in 1928: one long roof, scarves held up under it, and the Great Eastern's top mast alongside.
const kopHeads = (x, y, cols, rows) => many(rows, (r) => many(cols, (c) => `<circle cx="${x + c * 21 + (r % 2) * 10}" cy="${y + r * 22}" r="5" class="k-head${(c * 5 + r * 3) % 4 === 0 ? ' k-head--red' : ''}"/>`));
const scarf = (x, y) => rect(x, y, 58, 12, 'k-scarf') + rect(x + 12, y, 7, 12, 'k-stripe') + rect(x + 39, y, 7, 12, 'k-stripe');

export function kop(label) {
  return `<svg class="stand" viewBox="0 40 1200 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">
${rect(-2400, -1000, 6000, 1700, 'k-sky')}
<path d="M300 250 360 150H1040l60 100z" class="k-roof"/>
${many(17, (i) => `<path d="M${380 + i * 40} 154l${(i - 8) * 3} 92" class="k-rib"/>`)}
${rect(290, 246, 820, 18, 'k-post')}
${rect(300, 264, 800, 216, 'k-shade')}
${kopHeads(316, 292, 37, 8)}
${[[350, 300], [520, 344], [690, 290], [860, 366], [990, 312], [430, 408], [760, 420]].map(([x, y]) => scarf(x, y)).join('')}
${many(7, (i) => rect(300 + i * 132, 264, 8, 216, 'k-post'))}
<path d="M196 480V70M150 150h92M168 222h56" class="k-mast"/>
<path d="M196 76 96 480M196 76 290 250M150 150 196 222M242 150 196 222" class="k-stay"/>
<path d="M201 74h78l-18 17 18 17h-78z" class="k-scarf"/>
${rect(-2400, 480, 6000, 40, 'k-wall')}${rect(-2400, 480, 6000, 6, 'k-post')}
${rect(-2400, 520, 6000, 50, 'k-grass')}
${many(30, (i) => rect(-2400 + i * 200, 520, 100, 50, 'k-grass2'))}
${rect(-2400, 524, 6000, 4, 'k-line')}
</svg>`;
}

// Maine Road between the wars: a long curved roof, open banking on both sides, and Manchester rain over all of it.
const skyHeads = (x, y, cols, rows) => many(rows, (r) => many(cols, (c) => `<circle cx="${x + c * 21 + (r % 2) * 10}" cy="${y + r * 21}" r="5" class="mr-head${(c * 5 + r * 7) % 4 === 0 ? ' mr-head--sky' : ''}"/>`));

export function maineRoad(label) {
  return `<svg class="stand" viewBox="0 40 1200 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">
${rect(-2400, -1000, 6000, 1700, 'mr-sky')}
<path d="M-2400 300H40L330 390v90H-2400zM3600 300H1160L870 390v90H3600z" class="mr-brow"/>
${skyHeads(26, 402, 13, 4)}
${skyHeads(900, 402, 13, 4)}
<path d="M300 262Q600 80 900 262z" class="mr-roof"/>
<path d="M300 262Q600 116 900 262" fill="none" stroke-width="8" class="mr-roof"/>
${rect(286, 258, 628, 22, 'mr-trim')}
${rect(300, 280, 600, 150, 'mr-shade')}
${skyHeads(316, 302, 28, 6)}
${many(6, (i) => rect(300 + i * 118, 280, 10, 150, 'mr-trim'))}
${rect(300, 430, 600, 50, 'mr-wall')}${many(12, (i) => rect(322 + i * 49, 442, 18, 38, 'mr-shade', 9))}
${rect(-2400, 480, 6000, 8, 'mr-trim')}
${rect(-2400, 488, 6000, 82, 'mr-grass')}
${many(30, (i) => rect(-2400 + i * 200, 488, 100, 82, 'mr-grass2'))}
${rect(-2400, 494, 6000, 4, 'mr-line')}
${many(70, (i) => `<path d="M${(i * 137) % 1200} ${50 + ((i * 89) % 400)}l-9 26" class="mr-rain"/>`)}
</svg>`;
}

// Old Trafford beside the railway: Leitch's long stand with its row of gables, and an engine going past behind it.
const otHeads = (x, y, cols, rows) => many(rows, (r) => many(cols, (c) => `<circle cx="${x + c * 21 + (r % 2) * 10}" cy="${y + r * 22}" r="5" class="u-head${(c * 3 + r * 5) % 4 === 0 ? ' u-head--red' : ''}"/>`));
const wheel = (x, r) => `<circle cx="${x}" cy="${232 - r}" r="${r}" class="u-engine"/><circle cx="${x}" cy="${232 - r}" r="${r / 3}" class="u-brass"/>`;
const train = `${rect(-2400, 232, 6000, 6, 'u-engine')}
<circle cx="262" cy="96" r="26" class="u-smoke"/><circle cx="216" cy="76" r="34" class="u-smoke"/><circle cx="160" cy="62" r="24" class="u-smoke"/>
${rect(196, 166, 120, 42, 'u-engine', 20)}${rect(284, 122, 22, 48, 'u-engine')}${rect(278, 116, 34, 10, 'u-brass')}${rect(128, 134, 74, 74, 'u-engine', 4)}${rect(142, 148, 34, 28, 'u-sky')}${rect(196, 180, 120, 5, 'u-brass')}
${wheel(160, 24)}${wheel(226, 20)}${wheel(284, 20)}
${[0, 1].map((i) => rect(-4 - i * 132, 158, 124, 52, 'u-wall', 8) + many(3, (j) => rect(8 - i * 132 + j * 38, 168, 26, 20, 'u-sky')) + wheel(22 - i * 132, 14) + wheel(94 - i * 132, 14)).join('')}`;

// White Hart Lane: a gas lamp on the High Road and a long stand with a timbered gable. No cockerel, which is the badge.
export function whiteHartLane(label) {
  const window_ = (x) => rect(x, 436, 30, 40, 't-glass') + rect(x + 13.5, 436, 3, 40, 't-post') + rect(x, 454, 30, 3, 't-post');
  return `<svg class="stand" viewBox="0 40 1200 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">
${rect(-2400, -1000, 6000, 1600, 't-sky')}
${rect(360, 262, 700, 26, 't-roof')}
${rect(370, 288, 680, 132, 't-shade')}
${many(96, (i) => `<circle cx="${384 + (i % 32) * 21 + (Math.floor(i / 32) % 2) * 9}" cy="${328 + Math.floor(i / 32) * 30}" r="7" class="t-head${i % 3 ? ' t-head--white' : ''}"/>`)}
${many(8, (i) => rect(370 + i * 96, 288, 8, 132, 't-post'))}
${rect(360, 420, 700, 68, 't-wall')}${many(12, (i) => window_(388 + i * 56))}
<path d="M570 288l140-140 140 140z" class="t-plaster"/>
<path d="M570 288l140-140 140 140M614 288v-44M662 288v-92M710 288V160M758 288v-92M806 288v-44M596 262h228M640 218h140" class="t-beam"/>
<path d="M556 292l154-154 154 154" class="t-eave"/>
${rect(-2400, 488, 6000, 82, 't-grass')}
${many(30, (i) => rect(-2400 + i * 200, 488, 100, 82, 't-grass2'))}
${rect(-2400, 496, 6000, 4, 't-line')}
<circle cx="190" cy="214" r="92" class="t-glow"/>
${rect(184, 250, 12, 238, 't-iron')}${rect(168, 468, 44, 20, 't-iron', 4)}${rect(156, 252, 68, 8, 't-iron', 3)}
<path d="M168 192h44l-10 50h-24z" class="t-light"/>
<path d="M168 192h44l-10 50h-24zM190 192v50M160 192l30-26 30 26z" class="t-frame"/>
</svg>`;
}

export function oldTrafford(label) {
  return `<svg class="stand" viewBox="0 40 1200 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">
${rect(-2400, -1000, 6000, 1600, 'u-sky')}
${train}
${many(5, (i) => `<path d="M${350 + i * 140} 262l70-84 70 84z" class="u-roof"/><path d="M${388 + i * 140} 262l32-40 32 40z" class="u-ridge"/>`)}
${rect(340, 258, 720, 26, 'u-roof')}${rect(340, 280, 720, 6, 'u-post')}
${rect(350, 286, 700, 154, 'u-shade')}
${otHeads(366, 310, 32, 6)}
${many(8, (i) => rect(350 + i * 99, 286, 8, 154, 'u-post'))}
${rect(350, 440, 700, 46, 'u-wall')}${many(14, (i) => rect(372 + i * 49, 452, 18, 34, 'u-shade', 9))}
${rect(-2400, 486, 6000, 6, 'u-post')}
${rect(-2400, 492, 6000, 78, 'u-grass')}
${many(30, (i) => rect(-2400 + i * 200, 492, 100, 78, 'u-grass2'))}
${rect(-2400, 498, 6000, 4, 'u-line')}
</svg>`;
}
