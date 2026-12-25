// The town that leads every screen: a row of roofs under the sky, with the sun going down by day and the moon at night.
// One drawing for everyone. The colours come from <html data-phase> in town.css, so it never says who is who or who is out.
const FAR = 'M0 220V120H70V84H128V120H150V60L186 30L222 60V120H262V96H340V72H352V48H372V72H384V96H430V130H470V54H500V40H512V54H560V120H600V88L640 62L680 88V120H730V44H744V28H756V44H806V112H850V76H930V120H960V58L990 20L1020 58V120H1066V90H1130V120H1200V220Z';
const NEAR = 'M0 220V168L44 134L88 168V150H100V132H112V168H150V146H238V176H262L306 140L350 176H372V108H380L384 98H436L440 108H448V176H486V158L532 122L560 144V126H572V153L578 158V180H620V136H706V180H726L770 146L814 180V160H842V112L856 78L870 112V160H900V180H926V140H1010V172H1030L1076 138L1100 156V140H1112V165L1122 172H1200V220Z';
// lit windows: [x, y] on the near roofs
const LIT = [[36, 176], [54, 176], [168, 160], [190, 160], [212, 176], [298, 180], [392, 126], [416, 126], [392, 150], [524, 168], [540, 168], [638, 150], [660, 150], [682, 168], [762, 180], [852, 130], [944, 154], [968, 170], [990, 154], [1068, 178]];
const STARS = [[60, 40, 2], [170, 92, 1.5], [300, 30, 2], [420, 74, 1.5], [560, 26, 2.2], [690, 88, 1.5], [800, 44, 2], [1010, 104, 1.5], [1120, 34, 2]];
// Three streets side by side, so a wide, low strip shows whole houses instead of the feet of big ones.
const STREET = [0, 1200, 2400].map((x) => `<g transform="translate(${x})"><path class="town-far" d="${FAR}"/><path class="town-near" d="${NEAR}"/><path class="town-lit" d="${LIT.map(([a, b]) => `M${a} ${b}h9v13h-9z`).join('')}"/></g>`).join('');

export const town = () => `<div class="town" aria-hidden="true">
  <svg class="town-stars" viewBox="0 0 1200 120" preserveAspectRatio="xMidYMin slice" focusable="false">${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>
  <svg class="town-orb" viewBox="0 0 100 100" focusable="false"><circle cx="50" cy="50" r="50"/><g class="town-craters"><circle cx="34" cy="36" r="11"/><circle cx="64" cy="58" r="15"/><circle cx="36" cy="72" r="6"/><circle cx="68" cy="24" r="5"/></g></svg>
  <svg class="town-roofs" viewBox="0 0 3600 220" preserveAspectRatio="xMidYMax slice" focusable="false">${STREET}</svg>
</div>`;
