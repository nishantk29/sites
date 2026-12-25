// The cleaners and the exhibits, as parts that can be posed. Everyone faces down the screen when not turned.
import { Form, lathe, ball, tube, box, raise, hex, mat } from './form.js';
import { CREW } from './looks.js';

const { move, size, turnX, turnY, turnZ, chain } = mat;
const BRASS = hex('#D9A84E'), STEEL = hex('#A9B4BC'), DARK = hex('#1D1A1C'), IVORY = hex('#EFE4CC'), MARBLE = hex('#E8E4DC'), CLOTH = hex('#EDE8DC'), WOOD = hex('#B98A55');

function cleaner(c) {
  const coat = hex(c.coat), hat = hex(c.hat), hair = hex(c.hair), skin = hex(c.skin), low = coat.map((v) => v * .55), n = CREW.indexOf(c);
  const body = new Form().add(lathe([[.17, .20], [.185, .24], [.165, .40], [.14, .55], [.10, .63], [.05, .66]], (k) => (k < .12 ? low : coat), .25, 24)).add(lathe([[.168, .385], [.176, .39], [.172, .43], [.160, .435]], DARK, .4, 24)).add(ball(.02, BRASS, .95, 8, 6).at(0, .41, .172));
  // a cloth over one shoulder
  body.add(raise([[-.05, -.10], [.05, -.10], [.05, .13], [-.05, .13]], [[0, 0], [.006, .02]], CLOTH, .1, .02).turned(.15, .1, .5).at(-.105, .585, .0));
  const head = new Form().add(ball(.135, skin, .22, 20, 14).sized(1, 1.02, .98)).add(ball(.026, skin, .25, 8, 6).at(0, -.012, .135));
  for (const s of [-1, 1]) { head.add(ball(.017, DARK, .85, 8, 6).at(s * .048, .018, .122)); head.add(ball(.03, skin, .2, 8, 6).at(s * .135, -.005, 0)); }
  if (n === 0) { head.add(lathe([[.146, 0], [.150, .05], [.11, .115], [0, .14]], hat, .15, 22).turned(-.12, 0, 0).at(0, .035, -.012)); head.add(lathe([[.150, .03], [.156, .042], [.150, .055]], BRASS, .9, 22).turned(-.12, 0, 0).at(0, .02, -.012)); head.add(ball(.075, hair, .3, 14, 10).at(0, -.02, -.135)); } // headscarf and bun
  if (n === 1) { head.add(lathe([[.142, .02], [.150, .06], [.135, .115], [.06, .145], [0, .148]], hat, .12, 22)); head.add(raise([[-.11, .06], [.11, .06], [.08, .20], [-.08, .20]], [[0, 0], [.004, .018]], hat, .15, .05).at(0, .05, 0)); head.add(ball(.085, hair, .15, 14, 10).sized(1.15, .75, .62).at(0, -.085, .082)); } // flat cap and beard
  if (n === 2) { for (let k = 0; k < 22; k++) { const a = k * 2.4, q = Math.sqrt(k / 22) * .13; head.add(ball(.044, hair, .15, 8, 6).at(Math.cos(a) * q, .10 - q * .35 + .03, Math.sin(a) * q - .02)); } head.add(lathe([[.140, .035], [.147, .045], [.147, .075], [.140, .085]], hat, .2, 22).turned(-.1, 0, 0)); } // curls and a band
  if (n === 3) { head.add(ball(.146, hair, .35, 20, 14).sized(1.03, 1, 1).at(0, .022, -.022)); for (const s of [-1, 1]) head.add(tube([[s * .10, -.02, -.07, .038], [s * .125, -.12, -.075, .030], [s * .115, -.20, -.055, .016]], hair, .3, 9)); head.add(lathe([[.06, .150], [.075, .156], [.06, .185], [0, .195]], hat, .2, 16).at(.03, -.015, -.02)); head.add(tube([[-.048, .018, .13, .005], [.048, .018, .13, .005]], BRASS, .95, 5)); } // bob, beret and spectacles
  const leg = new Form().add(tube([[0, 0, 0, .052], [0, -.15, 0, .045]], hex('#2A2F3A'), .1, 10)).add(ball(.062, DARK, .55, 12, 8).sized(.9, .62, 1.35).at(0, -.185, .028));
  const arm = new Form().add(tube([[0, 0, 0, .046], [0, -.10, .03, .042], [0, -.16, .10, .036]], coat, .2, 10)).add(ball(.042, skin, .2, 10, 8).at(0, -.175, .125));
  const mop = new Form().add(tube([[0, .52, -.02, .014], [0, .05, .30, .014]], WOOD, .3, 7)).add(box(.50, .055, .15, low, .2, .015).at(0, .012, .33)).add(raise([[-.28, .235], [.28, .235], [.28, .435], [-.28, .435]], [[.02, 0], [0, .015], [.03, .04]], CLOTH, .05, .06));
  return { body, head, leg, arm, mop };
}

function armour() {
  const plate = (l, s = 22) => lathe(l, STEEL, .95, s);
  const body = new Form().add(plate([[.13, .36], [.20, .38], [.17, .46], [.21, .60], [.20, .70], [.11, .76], [.08, .78]])).add(lathe([[.172, .445], [.182, .45], [.182, .48], [.172, .485]], BRASS, .95, 22));
  for (const s of [-1, 1]) { body.add(ball(.10, STEEL, .95, 16, 10).sized(1, .8, 1).at(s * .225, .69, 0)); body.add(lathe([[.095, 0], [.105, .008], [.095, .016]], BRASS, .95, 16).at(s * .225, .64, 0)); }
  const head = new Form().add(plate([[.085, 0], [.115, .04], [.125, .13], [.105, .21], [.04, .26], [0, .27]])).add(box(.19, .022, .06, DARK, .1, .004).at(0, .125, .088)).add(raise([[-.09, 0], [.09, 0], [.0, .10]], [[0, 0], [.02, .07]], STEEL, .95, .02).at(0, .035, .095));
  for (let k = 0; k < 9; k++) head.add(ball(.05 - k * .0025, hex('#B3303F'), .1, 9, 7).at(0, .285 + Math.sin(k * .36) * .06, .06 - k * .036)); // plume
  const leg = plate([[.045, -.30], [.052, -.28], [.05, -.16], [.075, -.14], [.06, -.10], [.07, 0]], 14).add(ball(.07, STEEL, .95, 12, 8).sized(.9, .6, 1.5).at(0, -.31, .04));
  const arm = tube([[0, 0, 0, .055], [0, -.14, .02, .05], [0, -.22, .11, .045]], STEEL, .95, 10).add(ball(.06, STEEL, .95, 10, 8).at(0, -.23, .15));
  const pike = new Form().add(tube([[0, 0, 0, .017], [0, 1.12, 0, .015]], WOOD, .3, 7)).add(raise([[-.02, -.012], [.13, -.012], [.17, 0], [.13, .012], [-.02, .012]], [[0, 0], [.004, .16], [.02, .18]], STEEL, .95).at(0, .86, 0)).add(lathe([[.02, 0], [.028, .05], [0, .20]], STEEL, .95, 8).at(0, 1.10, 0));
  return { body, head, leg, arm, pike };
}
function bust() {
  const base = new Form().add(box(.44, .07, .44, hex('#2B2624'), .6, .012)).add(raise([[-.17, -.17], [.17, -.17], [.17, .17], [-.17, .17]], [[0, .07], [.02, .10], [.035, .30], [.01, .34], [.01, .37]], hex('#6F7F78'), .6, .02)).add(box(.17, .06, .01, BRASS, .95, .003).at(0, .17, .148));
  const m = MARBLE, top = new Form().add(ball(.19, m, .45, 22, 14).sized(1.12, .62, .72).at(0, .44, 0)).add(tube([[0, .48, 0, .075], [0, .62, .01, .07]], m, .45, 14)).add(ball(.135, m, .45, 22, 16).sized(.92, 1.1, 1).at(0, .73, .015)).add(tube([[0, .77, .145, .016], [0, .715, .172, .026]], m, .45, 8)).add(tube([[-.075, .785, .125, .018], [-.02, .79, .142, .016]], m, .45, 6)).add(tube([[.02, .79, .142, .016], [.075, .785, .125, .018]], m, .45, 6)).add(tube([[-.035, .665, .135, .012], [.035, .665, .135, .012]], hex('#C9C4BA'), .4, 6));
  for (let k = 0; k < 34; k++) { const a = k * 2.4, q = Math.sqrt(k / 34); top.add(ball(.042, m, .4, 8, 6).at(Math.cos(a) * q * .125, .865 - q * q * .10, Math.sin(a) * q * .125 - .015)); }
  for (let k = 0; k < 9; k++) top.add(ball(.034, m, .4, 8, 6).at((k - 4) * .022, .63 - Math.abs(k - 4) * -.012 - (k % 2) * .025, .125 - Math.abs(k - 4) * .012));
  top.add(tube([[-.20, .50, .07, .035], [-.05, .43, .15, .038], [.10, .42, .14, .038], [.21, .49, .05, .032]], hex('#D6D1C6'), .4, 9)); // the fold of a cloak
  const eyes = new Form(); for (const s of [-1, 1]) eyes.add(ball(.020, hex('#FFFFFF'), .3, 8, 6).at(s * .046, .752, .130));
  return { base, top, eyes };
}
function moth() {
  const wing = new Form(), c = hex('#E9D9B0'), d = hex('#A8743C');
  wing.add(raise([[0, -.02], [.10, -.11], [.17, -.10], [.165, -.03], [.09, .025], [0, .02]], [[0, 0], [.004, .008]], c, .1, .02)).add(raise([[0, .0], [.09, .02], [.11, .08], [.05, .11], [0, .05]], [[0, -.002], [.004, .006]], c.map((v) => v * .8), .1, .02)).add(ball(.022, d, .1, 8, 6).sized(1, .25, 1).at(.115, .010, -.065));
  const body = tube([[0, 0, -.06, .012], [0, 0, 0, .021], [0, 0, .07, .009]], hex('#7A5632'), .1, 7);
  return { wing, mirror: wing.sized(-1, 1, 1), body };
}
function skeleton() {
  const c = IVORY, skull = new Form().add(ball(.13, c, .35, 16, 12).sized(1, .85, 1.1).at(0, .40, -.02)).add(tube([[0, .40, .05, .10], [0, .385, .20, .072], [0, .372, .31, .048]], c, .35, 12)).add(tube([[0, .315, .02, .062], [0, .295, .18, .048], [0, .295, .27, .036]], c.map((v) => v * .85), .3, 10));
  for (const s of [-1, 1]) { skull.add(ball(.040, DARK, .1, 10, 8).at(s * .085, .435, .055)); skull.add(ball(.014, DARK, .1, 6, 4).at(s * .028, .412, .325)); skull.add(tube([[s * .06, .47, -.08, .026], [s * .10, .56, -.17, .008]], c, .3, 7)); for (let k = 0; k < 5; k++) skull.add(lathe([[.010, 0], [0, -.034]], hex('#FFF8E4'), .5, 5).at(s * (.066 - k * .008), .352, .12 + k * .042)); }
  const rib = new Form().add(tube([[0, .40, -.20, .040], [0, .43, 0, .046], [0, .40, .20, .040]], c, .3, 9));
  for (const z of [-.12, 0, .12]) { rib.add(tube([[0, .45, z, .020], [0, .54, z - .03, .008]], c, .3, 6)); for (const s of [-1, 1]) rib.add(tube([[s * .03, .42, z, .017], [s * .15, .36, z, .015], [s * .165, .23, z + .02, .013], [s * .09, .14, z + .04, .009]], c, .3, 6)); }
  const leg = tube([[0, .34, 0, .030], [0, .18, .05, .020], [0, .05, -.02, .018], [0, .02, .07, .022]], c, .3, 7);
  const tail = new Form(); for (let k = 0; k < 5; k++) tail.add(ball(.044 - k * .006, c, .3, 9, 7).sized(1, .9, 1.3).at(0, .37 - k * .03, .20 - k * .095));
  return { skull, rib, leg, tail };
}
function cat() {
  const c = hex('#26282E'), g = BRASS, sit = new Form().add(lathe([[.13, 0], [.15, .04], [.135, .18], [.09, .34], [.06, .42]], c, .7, 20)).add(tube([[-.05, .22, .09, .035], [-.05, .03, .14, .032]], c, .7, 9)).add(tube([[.05, .22, .09, .035], [.05, .03, .14, .032]], c, .7, 9)).add(lathe([[.070, .345], [.088, .352], [.074, .385]], g, .95, 18)).add(tube([[.10, .03, -.08, .024], [.18, .03, 0, .022], [.14, .03, .12, .018]], c, .7, 8));
  const head = new Form().add(ball(.10, c, .7, 16, 12).sized(1, .92, 1)).add(ball(.045, c, .7, 10, 8).at(0, -.025, .085)); for (const s of [-1, 1]) { head.add(lathe([[.040, 0], [.032, .05], [0, .13]], c, .7, 8).at(s * .055, .065, -.01)); head.add(ball(.018, hex('#F2C14E'), .6, 8, 6).at(s * .042, .018, .086)); head.add(lathe([[.016, 0], [.019, .006], [.016, .012]], g, .95, 10).at(s * .075, .10, -.01)); }
  const run = new Form().add(tube([[0, .27, -.24, .080], [0, .29, 0, .088], [0, .30, .20, .072]], c, .7, 14)).add(lathe([[.07, 0], [.085, .008], [.07, .035]], g, .95, 16).turned(1.2, 0, 0).at(0, .30, .20)).add(tube([[0, .30, -.26, .028], [0, .40, -.40, .022], [0, .42, -.55, .014]], c, .7, 8));
  const leg = tube([[0, 0, 0, .034], [0, -.22, .03, .024]], c, .7, 8);
  return { sit, head, run, leg };
}
function wax() {
  const cu = hex('#C6764A'), y = hex('#E7B84B'), pot = new Form().add(lathe([[.15, .05], [.21, .09], [.22, .20], [.19, .32], [.205, .34], [.18, .35]], cu, .95, 24)).add(lathe([[.0, .325], [.17, .33], [.175, .345]], y, .7, 20));
  for (let k = 0; k < 6; k++) { const a = k * 1.13, q = .10 + (k * 37 % 10) * .012; pot.add(tube([[Math.cos(a) * .195, .345, Math.sin(a) * .195, .030], [Math.cos(a) * .222, .345 - q, Math.sin(a) * .222, .034]], y, .7, 8)); }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; pot.add(tube([[Math.cos(a) * .14, .08, Math.sin(a) * .14, .026], [Math.cos(a) * .18, .02, Math.sin(a) * .18, .022]], cu, .95, 7)); }
  return { pot, lid: new Form().add(lathe([[.21, 0], [.21, .02], [.12, .07], [0, .085]], cu, .95, 22)).add(ball(.035, BRASS, .95, 10, 8).at(0, .11, 0)) };
}
function guest(k) {
  const c = hex(['#7A6A8E', '#A8603E', '#4E7078'][k]), body = lathe([[.15, .16], [.17, .20], [.15, .42], [.12, .56], [.06, .62]], c, .15, 18).add(box(.13, .12, .08, hex('#5A3F2A'), .3, .015).at(.17, .26, .03)).add(tube([[.17, .38, .03, .010], [0, .60, .06, .010]], hex('#5A3F2A'), .2, 5));
  const head = ball(.115, hex(['#E3B08B', '#8A5636', '#F0C5A0'][k]), .2, 16, 12).add(lathe([[.17, .03], [.17, .045], [.115, .05], [.105, .12], [0, .135]], hex(['#D9C9A4', '#23302C', '#8E3B46'][k]), .1, 20));
  return { body, head, leg: tube([[0, 0, 0, .045], [0, -.14, 0, .04]], DARK, .1, 8).add(ball(.055, DARK, .4, 10, 8).sized(.9, .6, 1.3).at(0, -.16, .02)) };
}
function whale() {
  const skin = (k, a) => { const under = Math.sin(a) ; return under > .35 ? hex('#C8CDCB') : hex('#3E5B70'); }, f = new Form();
  // a lathe laid on its side: from the nose back to the tail
  const line = [[0, 1.72], [.22, 1.66], [.42, 1.45], [.55, 1.05], [.60, .55], [.56, 0], [.46, -.6], [.30, -1.15], [.16, -1.6], [.09, -1.9]].map(([r, y]) => [r, y]).reverse();
  f.add(lathe(line, skin, .45, 36).turned(Math.PI / 2, 0, 0));
  for (const s of [-1, 1]) { f.add(ball(.40, hex('#35505F'), .4, 18, 10).sized(1.25, .12, .42).turned(0, s * .6, s * -.35).at(s * .80, -.18, .55)); f.add(ball(.035, DARK, .9, 10, 8).at(s * .47, .02, 1.18)); }
  f.add(ball(.16, hex('#35505F'), .4, 12, 8).sized(.35, .8, 1.2).at(0, .50, -.75));
  const tail = new Form().add(tube([[0, 0, 0, .10], [0, .02, -.55, .06], [0, .03, -.95, .035]], hex('#3E5B70'), .45, 12));
  for (const s of [-1, 1]) tail.add(ball(.36, hex('#35505F'), .45, 18, 10).sized(1.15, .10, .5).turned(0, s * -.5, 0).at(s * .33, .03, -1.08));
  return { body: f, tail };
}
function things() {
  const fold = new Form(); for (let k = 0; k < 3; k++) fold.add(raise([[-.16, -.12], [.16, -.12], [.16, .12], [-.16, .12]], [[.01, 0], [0, .02], [.012, .045]], CLOTH.map((v) => v * (1 - k * .05)), .06, .05).turned(0, k * .06, 0).at(0, k * .046, 0));
  fold.add(box(.04, .145, .26, hex('#B3303F'), .2, .004));
  const drape = lathe([[.36, 0], [.33, .04], [.27, .30], [.235, .55], [.19, .74], [.10, .84], [0, .87]], CLOTH, .05, 48, (a, k) => 1 + (1 - k) ** 1.5 * (.10 * Math.sin(a * 7) + .05 * Math.sin(a * 12 + 1)));
  const plate = new Form().add(lathe([[.30, 0], [.30, .012], [.27, .02], [0, .02]], BRASS, .93, 28)).add(lathe([[.13, .02], [.13, .035], [0, .038]], hex('#F2E2B8'), .4, 20));
  const lift = new Form().add(raise([[-.44, -.44], [.44, -.44], [.44, .44], [-.44, .44]], [[0, 0], [.01, .022]], hex('#3A3F45'), .4, .08)); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lift.add(tube([[x * .40, 0, z * .40, .018], [x * .40, .95, z * .40, .018]], BRASS, .95, 7)); for (const [a, b] of [[[-.4, -.4], [.4, -.4]], [[.4, -.4], [.4, .4]], [[.4, .4], [-.4, .4]], [[-.4, .4], [-.4, -.4]]]) lift.add(tube([[a[0], .95, a[1], .016], [b[0], .95, b[1], .016]], BRASS, .95, 7));
  const post = new Form(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) post.add(tube([[x * .36, .06, z * .36, .014], [x * .36, 1.02, z * .36, .014]], BRASS, .95, 7)); post.add(box(.80, .07, .80, hex('#2B2624'), .5, .015));
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) post.add(tube([[a[0] * .36, 1.02, a[1] * .36, .016], [b[0] * .36, 1.02, b[1] * .36, .016]], BRASS, .95, 7));
  const pane = raise([[-.355, -.355], [.355, -.355], [.355, .355], [-.355, .355]], [[0, .07], [0, 1.02]], hex('#CFE6EE'), .5, .02);
  const stand = new Form().add(raise([[-.30, -.30], [.30, -.30], [.30, .30], [-.30, .30]], [[0, 0], [0, .05], [.05, .07], [.07, .32], [.03, .36], [.03, .40]], hex('#2B2624'), .5, .05));
  const vase = lathe([[.07, 0], [.09, .02], [.20, .17], [.22, .28], [.14, .42], [.07, .48], [.11, .55], [.10, .55]], (k) => (k > .3 && k < .62 ? hex('#EDE7D8') : hex('#2A5F8C')), .75, 28);
  const shard = raise([[-.07, -.04], [.05, -.06], [.08, .04], [-.02, .07]], [[0, 0], [.012, .03]], hex('#2A5F8C'), .7);
  const leaf = new Form().add(box(.5, .74, .07, hex('#6E3B22'), .4, .012)).add(box(.36, .26, .02, hex('#8A5130'), .4, .006).at(0, .08, .035)).add(box(.36, .26, .02, hex('#8A5130'), .4, .006).at(0, .42, .035)).add(box(.36, .26, .02, hex('#8A5130'), .4, .006).at(0, .08, -.035)).add(box(.36, .26, .02, hex('#8A5130'), .4, .006).at(0, .42, -.035));
  const arch = new Form().add(box(.10, .92, .16, BRASS, .93, .02).at(-.48, 0, 0)).add(box(.10, .92, .16, BRASS, .93, .02).at(.48, 0, 0)).add(box(1.06, .10, .17, BRASS, .93, .02).at(0, .86, 0));
  const face = lathe([[0, 0], [.17, 0], [.17, .02], [.145, .03], [0, .03]], hex('#F2EAD4'), .3, 28).add(lathe([[.145, .03], [.175, .034], [.175, .0]], BRASS, .95, 28)), hand = box(.022, .012, .13, DARK, .2, .003).at(0, 0, .055);
  const mirror = new Form().add(box(.98, .92, .05, hex('#A9C4CE'), .97, .008)).add(box(.05, .96, .09, BRASS, .95, .01).at(-.47, 0, 0)).add(box(.05, .96, .09, BRASS, .95, .01).at(.47, 0, 0)).add(box(.99, .05, .09, BRASS, .95, .01).at(0, .92, 0));
  const glint = box(.94, .012, .035, hex('#DDF2F8'), .97, .004), drop = ball(.05, hex('#E7B84B'), .6, 8, 6).sized(1, .3, 1);
  return { fold, drape, plate, lift, post, pane, stand, vase, shard, leaf, arch, face, hand, mirror, glint, drop, items: items() };
}
// what people leave behind in a museum
function items() {
  const red = hex('#B3303F'), blue = hex('#2F6E9E'), tan = hex('#A47B48'), t = (p, c, g = .4, s = 8) => tube(p, c, g, s), disc = (r, h, c, g = .9) => lathe([[r, 0], [r, h], [0, h]], c, g, 22);
  return {
    umbrella: lathe([[.03, 0], [.20, .02], [.13, .13], [0, .18]], red, .2, 8).turned(.9, 0, 0).at(0, .16, .02).add(t([[0, .16, 0, .012], [0, .02, .20, .012], [.05, .02, .24, .012]], WOOD)),
    'opera-glass': new Form().add(lathe([[.05, 0], [.055, .02], [.04, .14], [.05, .16]], BRASS, .95, 14).at(-.06, .02, 0)).add(lathe([[.05, 0], [.055, .02], [.04, .14], [.05, .16]], BRASS, .95, 14).at(.06, .02, 0)).add(t([[-.05, .1, 0, .018], [.05, .1, 0, .018]], DARK)),
    glove: ball(.08, blue, .1).sized(1, .4, 1.1).at(0, .05, 0).add([-.055, -.018, .02, .055].reduce((f, x) => f.add(t([[x, .05, .05, .022], [x * 1.3, .05, .16, .018]], blue, .1)), new Form())).add(t([[.07, .05, 0, .024], [.13, .05, .06, .018]], blue, .1)),
    lantern: new Form().add(disc(.09, .03, BRASS)).add(ball(.07, hex('#FFD98A'), .3).at(0, .11, 0)).add(disc(.08, .03, BRASS).at(0, .18, 0)).add(t([[-.06, .21, 0, .01], [0, .29, 0, .01], [.06, .21, 0, .01]], BRASS, .95, 6)),
    magnifier: t(Array.from({ length: 17 }, (_, k) => [Math.cos(k * Math.PI / 8) * .09, .04, Math.sin(k * Math.PI / 8) * .09 - .05, .015]), BRASS, .95).add(t([[0, .04, .05, .018], [0, .04, .20, .022]], WOOD)),
    watch: disc(.10, .03, BRASS).add(disc(.08, .035, IVORY, .3)).add(t([[0, .02, -.10, .012], [.05, .02, -.17, .010], [.14, .02, -.15, .010], [.16, .02, -.05, .010]], BRASS, .95, 6)).at(0, .02, .03),
    compass: disc(.12, .04, BRASS).add(disc(.10, .045, IVORY, .3)).add(raise([[-.02, 0], [0, -.09], [.02, 0], [0, .09]], [[0, .045], [.004, .055]], red, .3)),
    teacup: lathe([[.04, 0], [.05, .01], [.10, .10], [.105, .12], [.09, .12], [.05, .03], [0, .03]], hex('#F2EEE4'), .7, 20).add(lathe([[.0, 0], [.14, .015], [.15, .025]], hex('#F2EEE4'), .7, 20).at(0, -.01, 0)).add(t([[.09, .09, 0, .012], [.15, .08, 0, .012], [.08, .03, 0, .012]], blue, .5, 6)),
    scarab: ball(.10, hex('#1F8E8E'), .85).sized(.85, .55, 1.15).at(0, .05, 0).add(ball(.05, hex('#1F6E78'), .85).at(0, .05, .12)).add(t([[0, .108, -.10, .008], [0, .112, .06, .008]], BRASS, .95, 5)),
    spyglass: t([[0, .06, -.16, .05], [0, .06, -.02, .05]], hex('#5A3220'), .4, 12).add(t([[0, .06, 0, .038], [0, .06, .10, .038]], BRASS, .95, 12)).add(t([[0, .06, .10, .028], [0, .06, .20, .028]], BRASS, .95, 12)),
    comb: box(.26, .03, .06, hex('#D6A650'), .6, .006).at(0, .02, -.05).add(Array.from({ length: 9 }).reduce((f, _, k) => f.add(box(.014, .025, .13, hex('#D6A650'), .6, .003).at((k - 4) * .029, .02, .03)), new Form())),
    shell: ball(.11, hex('#F0C6B0'), .6).sized(1, .4, 1).at(0, .04, 0).add([-2, -1, 0, 1, 2].reduce((f, k) => f.add(t([[0, .06, -.09, .012], [k * .05, .07, .07, .014]], hex('#D98E78'), .5, 6)), new Form())),
    tweezers: t([[-.02, .03, -.15, .014], [-.05, .03, 0, .012], [-.01, .03, .17, .007]], STEEL, .95).add(t([[.02, .03, -.15, .014], [.05, .03, 0, .012], [.01, .03, .17, .007]], STEEL, .95)),
    torch: t([[0, .06, -.15, .045], [0, .06, .06, .045]], hex('#3A3F45'), .5, 12).add(lathe([[.045, 0], [.075, .07], [.07, .08], [0, .075]], hex('#F2E2B8'), .6, 16).turned(Math.PI / 2, 0, 0).at(0, .06, .07)),
    ticket: box(.26, .012, .14, red, .1, .003).turned(0, .4, 0).at(0, .02, 0).add(box(.20, .014, .015, IVORY, .1, .002).turned(0, .4, 0).at(0, .024, -.02)),
  };
}

export function cast(keep) {
  const all = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, f instanceof Form ? keep(f) : all(f)]));
  return { crew: CREW.map((c) => all(cleaner(c))), armour: all(armour()), bust: all(bust()), moth: all(moth()), bones: all(skeleton()), cat: all(cat()), wax: all(wax()), guests: [0, 1, 2].map((k) => all(guest(k))), whale: all(whale()), things: all(things()) };
}

// ---- poses. Each puts its parts on `out`. m is where the feet are and which way it faces.
const put = (out, f, m, more) => out.push({ f, m, ...more });
export function poseCleaner(out, k, m, { walk, slide, t, caught, stun }, more) {
  const s = Math.sin(walk), go = 1 - slide, bob = Math.abs(Math.cos(walk)) * .03 * go, lean = slide * .30 + (caught ? 0 : .08), b = chain(m, move(0, bob - slide * .03, 0), turnX(lean), stun ? turnZ(Math.sin(t * 18) * .18) : turnZ(s * .04 * go));
  put(out, k.body, b, more);
  put(out, k.head, chain(b, move(0, .735, .01), turnX(-lean * .8), turnZ(stun ? Math.sin(t * 14) * .3 : 0)), more);
  for (const q of [-1, 1]) put(out, k.leg, chain(m, move(q * .075, .235 + bob - slide * .03, 0), turnX(q * s * .75 * go + slide * (q > 0 ? -.55 : .5))), more);
  if (caught) { for (const q of [-1, 1]) put(out, k.arm, chain(b, move(q * .155, .58, .02), turnX(-2.1 + Math.sin(t * 9 + q) * .25), turnZ(q * .25)), more); return; }
  for (const q of [-1, 1]) put(out, k.arm, chain(b, move(q * .15, .575, .01), turnZ(q * -.38), turnX(-.45 - q * .25)), more);
  put(out, k.mop, chain(m, move(Math.sin(walk * .5) * .06 * go, 0, 0), turnY(Math.sin(walk * .5) * .22 * go)), more);
}
export function poseArmour(out, k, m, { walk, t, still }) {
  const s = Math.sin(walk), b = chain(m, move(0, Math.abs(s) * .03, 0), turnZ(s * .07));
  put(out, k.body, b); put(out, k.head, chain(b, move(0, .77, .0), turnY(still ? Math.sin(t * 2) * .35 : 0)));
  for (const q of [-1, 1]) put(out, k.leg, chain(m, move(q * .095, .37 + Math.abs(s) * .02, 0), turnX(q * s * .6)));
  put(out, k.arm, chain(b, move(-.235, .69, 0), turnX(s * .5))); put(out, k.arm, chain(b, move(.235, .69, 0), turnX(-.35)));
  put(out, k.pike, chain(b, move(.255, .0, .20), turnX(.05)));
}
export function poseBust(out, k, m, { still, t, v }) {
  const j = still ? 0 : Math.sin(t * 22) * .03 * Math.min(1, v / 4), b = chain(m, turnZ(j), turnX(still ? 0 : .07));
  put(out, k.base, b); put(out, k.top, b); put(out, k.eyes, b, still ? { tint: [.55, .55, .52, 1] } : { tint: [1, .22, .12, 1], glow: 1.6 });
}
export function poseMoths(out, k, m, { t }) {
  for (let n = 0; n < 6; n++) {
    const a = t * (1.6 + n * .13) + n * 1.05, r = .12 + .20 * ((n * 37 % 10) / 10), x = Math.cos(a) * r, z = Math.sin(a * 1.13) * r, y = .50 + .16 * Math.sin(t * 2.1 + n * 2), f = Math.sin(t * 26 + n * 1.7) * .95, b = chain(m, move(x, y, z), turnY(-a + Math.PI), size(1.15)), more = { glow: .30, quiet: n > 3 };
    put(out, k.body, b, more); put(out, k.wing, chain(b, turnZ(f)), more); put(out, k.mirror, chain(b, turnZ(-f)), more);
  }
}
export function poseSkeleton(out, k, spots, { walk, t }) {
  spots.forEach((q, n) => {
    const m = q.m, s = Math.sin(walk - n * 1.4);
    if (n === 0) { put(out, k.skull, chain(m, move(0, .05 + Math.sin(walk * 2) * .02, 0), turnX(.05 + Math.max(0, Math.sin(t * 6)) * .10), size(1.15))); return; }
    if (n === spots.length - 1 && n > 1) { put(out, k.tail, chain(m, turnY(Math.sin(t * 5) * .35))); return; }
    put(out, k.rib, chain(m, move(0, Math.abs(s) * .02, 0), size(1 - n * .05)));
    if (n % 2) for (const w of [-1, 1]) put(out, k.leg, chain(m, move(w * .12, 0, 0), turnX(w * s * .5)));
  });
}
export function poseCat(out, k, m, { walk, dash, moving, t }) {
  if (!moving) { put(out, k.sit, m); put(out, k.head, chain(m, move(0, .50, .03), turnY(Math.sin(t * .9) * .45), size(1.15))); return; }
  const s = Math.sin(walk * (dash ? 1.4 : 1)), b = chain(m, move(0, dash ? Math.abs(s) * .07 : 0, 0), turnX(dash ? s * .14 : 0));
  put(out, k.run, b); put(out, k.head, chain(b, move(0, .40, .30), size(1.1)));
  for (const [x, z, q] of [[-.05, .18, 1], [.05, .18, dash ? .8 : -1], [-.05, -.20, -1], [.05, -.20, dash ? -.8 : 1]]) put(out, k.leg, chain(b, move(x, .25, z), turnX(s * q * .9)));
}
export function poseWax(out, k, m, { t, covered }) {
  const b = chain(m, turnZ(covered ? 0 : Math.sin(t * 7) * .07));
  put(out, k.pot, b); put(out, k.lid, covered ? chain(b, move(0, .345, 0)) : chain(b, move(.10, .40 + Math.abs(Math.sin(t * 7)) * .05, 0), turnZ(-.5)));
}
export function poseGuest(out, k, m, { walk, t }) {
  const s = Math.sin(walk), b = chain(m, turnZ(s * .05));
  put(out, k.body, b); put(out, k.head, chain(b, move(0, .70, 0), turnY(Math.sin(t * 1.3) * .6))); for (const q of [-1, 1]) put(out, k.leg, chain(m, move(q * .07, .20, 0), turnX(q * s * .6)));
}
