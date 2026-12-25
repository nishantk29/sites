// Ten to noon: the glasshouse, the works that drive every clock, and the whole city again.
import { level } from '../core/track.js';

export const glasshouse = level({ id: 'glasshouse', name: 'Ten o’clock', place: 'The Glasshouse', hour: 10 }, (r) => {
  r.flat(26).door(-5).slope(14, 3).sign('Glass holds for a moment. Keep moving', 'Glass holds for a moment. Keep moving', -6).panes(5).ticks(-24, 8).on('stone').flat(18).door(-6);
  r.gap(6, -1).panes(3).gap(3, 1).panes(3, 4).ticks(-10, 3).on('stone').gap(2, 0).flat(16).cart(-5).flat(12).clock(-5);
  r.slope(40, -13).ticks(-30, 8, 0.6).kick(13, 5.5).arc(0, 6, 22, 3, 4);
  const top = r.fork(17, 4); top.panes(4).door(-12, 1.1).gap(3, 0.5).panes(4).ticks(-18, 6).gap(3, 0.5).panes(3).door(-8, 1.1).on('stone').gap(3, -1).flat(12).door(-4).slope(26, -10);
  r.gap(9, -6).flat(26).crate(-12).ticks(-8, 3).gap(5, 0).flat(30).bar(-18).bar(-8).door(-2).gap(6, 0).flat(24).cart(-10).slope(20, 2);
  r.flat(16).clock(-8).vent(1, 5, 9, 13).gap(9, 4).panes(4).ticks(-18, 5).vent(0, 5, 10, 14).gap(8, 5).panes(3).door(-8, 1.1).on('stone').gap(2, 0).flat(14).door(-2);
  r.slope(50, -18).ticks(-38, 10, 0.6).kick(14, 5).arc(0, 7, 28, 4, 2).gap(6, 0).panes(6, 6).ticks(-34, 7).on('stone').gap(3, -1).flat(20).bar(-8).door(-2).clock(4).flat(12);
  r.dip(30, 5).on('glass', { thin: true }).gap(1.5, 0.3).flat(10).gap(1.5, 0.3).flat(10).gap(1.5, 0.3).flat(10).door(-2, 1.1).gap(1.5, 0.3).flat(10).on('stone').gap(4, -1).flat(18).ticks(-14, 4).slope(44, -15).kick(12, 4).arc(0, 6, 24, 3, 0).gap(6, -1).panes(4).door(-10, 1.1).on('stone').gap(3, -1).flat(34).crate(-16).end(-9);
});

export const works = level({ id: 'works', name: 'Eleven o’clock', place: 'The Works', hour: 11 }, (r) => {
  r.flat(24).door(-5).on('belt', { push: 7 }).sign('The belts run your way. Mostly', 'The belts run your way. Mostly', 0).flat(40).ticks(-30, 7).bar(-6).on('stone').flat(14).cart(-3).flat(12).wheel(0, { r: 6, period: 220 });
  r.fork(13, 12).on('belt', { push: 9 }).flat(26).door(-10).ticks(-20, 4).on('stone').gap(8, 0).flat(14).door(-5).slope(24, -10);
  r.flat(24).on('belt', { push: -4 }).flat(26).crate(-14).crate(-8).on('stone').flat(16).door(-4).slope(20, 2).flat(10).clock(-4);
  // wheel into wheel into wheel
  r.slope(30, -10).ticks(-22, 6, 0.6).flat(8).wheel(0, { r: 6, period: 210, phase: 0.3 }); const b = r.fork(13, 12); b.flat(12).wheel(0, { r: 5, period: 180, phase: 0.6 }); const c = b.fork(11, 10); c.flat(12).door(-6).wheel(0, { r: 4.5, period: 160 }); c.fork(10, 9).flat(18).door(-8).ticks(-5, 3).slope(24, -8).gap(6, -4).slope(20, -7); c.flat(26).slope(24, -9); b.flat(30).door(-10).cart(-20).slope(24, -9);
  r.flat(30).bar(-14).on('belt', { push: 8 }).flat(36).ticks(-28, 6).cart(-10).on('stone').flat(24).door(-10).clock(-4);
  r.slope(46, -16).ticks(-36, 10, 0.6).kick(14, 5).arc(0, 6, 24, 3, 2).on('rail', { thin: true }).gap(6, 0).slope(36, -6).ticks(-28, 6).door(-8, 1.3).on('stone').gap(5, -2).flat(16).vent(1, 6, 12, 16).gap(11, 7).on('belt', { push: 9 }).flat(30).ticks(-22, 5).on('stone').flat(12).door(-4).clock(0).flat(8);
  r.slope(40, -14).flat(8).wheel(0, { r: 7, period: 260 }).flat(18).wheel(0, { r: 7, period: 260, phase: 0.5 }); r.fork(14, 14).flat(16).door(-7).ticks(-4, 3).slope(26, -12);
  r.flat(36).crate(-20).bar(-10).door(-2).on('belt', { push: 10 }).flat(30).on('stone').kick(10, 3).arc(0, 5, 18, 3, 0).gap(9, 0).flat(26).end(-9);
});

export const noon = level({ id: 'noon', name: 'Noon', place: 'The Whole City', hour: 12, spare: 60, onlyWatch: true }, (r) => {
  r.flat(20).sign('Nobody tops up the watch today', 'Nobody tops up the watch today', -10).door(-2).slope(50, -16).ticks(-38, 10, 0.6).kick(14, 5).arc(0, 6, 24, 3, 2).gap(9, 0).flat(18).door(-8).gap(6, 0).slope(9, 3).slope(13, -5).gap(6, 0).slope(9, 3).slope(13, -5).ticks(-8, 3, 0.6).gap(6, 0).flat(16).clock(-8);
  r.vent(1, 5, 9, 13).gap(9, 4).flat(14).vent(1, 5, 9, 13).gap(9, 4).flat(18).door(-8).ticks(-4, 3).on('wet').slope(50, -17).ticks(-38, 9, 0.8).kick(12, 3.5).arc(0, 5, 20, 3, 0).on('stone').gap(9, -1).flat(14).hook(8, 9.4, { amp: 0.35 }).gap(20, 1).flat(18).door(-8).clock(-3);
  r.kick(8, 1.8).on('rail', { thin: true }).gap(5, 0).slope(40, -8).ticks(-32, 8).gap(7, 1).slope(36, -7).door(-16, 1.3).on('stone').gap(5, -2).flat(24).cart(-10).flat(12).wheel(0, { r: 6, period: 220 });
  r.fork(13, 12).flat(20).door(-9).ticks(-6, 3).slope(24, -10); r.flat(50).bar(-24).cart(-8).door(-2).flat(14).clock(-6);
  r.flood(2, 230, 14).on('wet').slope(60, -18).ticks(-46, 11, 0.7).kick(10, 3).arc(0, 5, 22, 3, 0).gap(9, -2).slope(50, -14).door(-24).bar(-4).slope(40, -10).ticks(-28, 6, 0.7).on('stone').slope(24, 5).flat(16).clock(-6);
  r.cart(4).cart(12).arc(4, 5, 8, 0.8).flat(26).crowd(-4).flat(22).door(-8).spin(0).flat(26).ticks(-18, 5).kick(12, 4).arc(0, 6, 26, 3, 3).gap(6, 0).panes(5).ticks(-22, 6).on('stone').gap(3, 0).flat(16).door(-6).clock(0).flat(8);
  r.on('belt', { push: 8 }).flat(30).bar(-10).on('stone').flat(10).wheel(0, { r: 6, period: 200, phase: 0.2 }).flat(14).lift(0, [6, 12]); r.fork(2, 6).flat(24).door(-10).slope(30, -6); r.fork(2, 12).flat(18).door(-8).ticks(-5, 3).gap(7, -2).slope(40, -10);
  r.gap(66, 0).slope(50, -18).ticks(-38, 10, 0.6).kick(14, 5).arc(0, 7, 28, 4, 1).gap(9, 0).flat(20).door(-9).cart(-2).flat(20).slope(30, 8).flat(26).door(-16).end(-8);
});
