// Four to six: the fish dock, the tram sheds and the bell tower, as the sky turns.
import { level } from '../core/track.js';

export const dock = level({ id: 'dock', name: 'Four o’clock', place: 'The Fish Dock', hour: 4 }, (r) => {
  r.flat(26).door(-6).on('wet').slope(40, -12).ticks(-30, 7, 0.8).kick(10, 2.5).arc(0, 5, 16, 3, -2).on('stone').gap(9, -3).flat(20).crate(-8).door(-3);
  r.flat(8).sign('Jump to catch a crane. Jump again to let go', 'Jump to catch a crane. Jump again to let go', -8).hook(8, 9.4, { amp: 0.35 }).gap(20, 1).flat(20).ticks(-14, 4).door(-4);
  r.cart(4).flat(14).clock(-3).on('wet').slope(46, -16).ticks(-36, 9, 0.8).dip(26, 4).kick(12, 4).arc(0, 6, 24, 3, 1).on('stone');
  const up = r.fork(20, 2.5); up.flat(20).door(-10).hook(8, 9.4, { amp: 0.4, phase: 0.3 }).gap(20, 1).flat(16).door(-6).on('wet').slope(24, -9);
  r.gap(9, -7).flat(24).crate(-14).crate(-12.8).ticks(-9, 3).gap(5, 0).flat(28).bar(-14).door(-6).gap(6, 0).flat(18).cart(-8).slope(16, 2);
  r.flat(18).clock(-10).hook(7, 9.2, { amp: 0.4 }).hook(17, 9.8, { amp: 0.4, phase: 0.45 }).arc(10, 4, 7, 1, 1).gap(29, 1.5).flat(22).door(-12).ticks(-8, 3);
  r.on('wet').slope(30, -10).hump(20, 3).slope(30, -10).ticks(-24, 7, 0.8).hump(20, 3).on('stone').flat(14).arch(-5).door(1).flat(10).cart(-3).flat(12).clock(-3);
  r.on('wet').slope(60, -22).ticks(-50, 14, 0.8).kick(14, 5).arc(0, 7, 30, 4, 2).on('stone').hook(26, 9.5, { amp: 0.3 });
  r.fork(38, 4).flat(20).door(-9).ticks(-5, 3).slope(20, -8);
  r.gap(9, -6).flat(46).ticks(-30, 6).crate(-14).door(-5).flat(10).bar(-2).dip(24, 4).flat(26).end(-9);
});

export const trams = level({ id: 'trams', name: 'Five o’clock', place: 'Tram Sheds', hour: 5 }, (r) => {
  r.flat(24).door(-5).sign('Land on a rail to ride it', 'Land on a rail to ride it', -6).slope(16, 2.5).on('rail', { thin: true }).gap(3, 0.4).slope(40, -10).ticks(-32, 8, 0.7).on('stone').gap(4, -1.5).flat(34).cart(-22).door(-8);
  r.kick(8, 1.8).on('rail', { thin: true }).gap(4, 0).line(24, 3).ticks(-20, 5).gap(4, 0).line(24, -4).door(-12, 1.3).gap(6, 0).line(20, 0).ticks(-14, 4).on('stone').gap(5, -2).flat(18).clock(-8);
  // two lines, one over the other
  r.slope(44, -15).ticks(-34, 9, 0.6).kick(14, 5).arc(0, 6, 22, 3, 3);
  const over = r.fork(18, 3.5, 'rail', { thin: true }); over.line(28, 0).ticks(-22, 5).door(-6, 1.3).gap(6, 1).slope(30, -4).ticks(-24, 5).gap(7, 1).line(22, 0).door(-8, 1.3).on('stone').gap(5, -4).flat(12);
  r.gap(9, -6).flat(24).cart(-10, { look: 'tram', w: 7, tall: 1.5 }).gap(5, 0).flat(28).bar(-16).door(-8).gap(5, 0).flat(28).cart(-12, { look: 'tram', w: 7, tall: 1.5 }).slope(20, 3);
  r.flat(18).clock(-10).kick(8, 2).on('rail', { thin: true }).gap(5, 0).hump(30, 4).ticks(-22, 5).gap(5, 0).hump(30, 5).door(-15, 1.4).gap(6, 0).slope(30, -9).ticks(-22, 6).on('stone').gap(6, -1).flat(16).bar(-5);
  r.door(4).flat(14).crate(-4).dip(30, 5).flat(12).clock(-4).slope(54, -20).ticks(-42, 12, 0.6).kick(14, 5).arc(0, 7, 28, 4, 2).on('rail', { thin: true }).gap(6, 0);
  r.slope(40, -7).ticks(-32, 7).gap(8, 1).slope(40, -7).door(-22, 1.3).ticks(-14, 4).gap(8, 1).line(18, 0).on('stone').gap(5, -2).flat(24).cart(-9).door(-3).flat(20).end(-9);
});

export const bell = level({ id: 'bell', name: 'Six o’clock', place: 'First Bell', hour: 6 }, (r) => {
  r.flat(26).door(-6).slope(24, -6).ticks(-18, 5, 0.6).flat(12).sign('The notch lets you out: high or low', 'The notch lets you out: high or low', -10).wheel(0);
  r.fork(12, 11).flat(20).door(-10).ticks(-7, 3).slope(20, -9);
  r.flat(40).ticks(-30, 5).cart(-10).flat(24).door(-6).clock(-2);
  r.slope(30, -9).ticks(-22, 6, 0.6).flat(8).wheel(0, { phase: 0.4 });
  const up = r.fork(12, 11); up.flat(16).wheel(0, { r: 5, phase: 0.1 }); up.fork(11, 10).flat(20).door(-9).ticks(-6, 3).slope(24, -10); up.flat(34).door(-10).crate(-20).slope(20, -7);
  r.flat(36).bar(-16).ticks(-12, 4).gap(5, 0).flat(30).cart(-14).door(-5).gap(5, 0).flat(20).slope(20, 3).flat(12).clock(-5);
  r.dip(30, 5).dip(30, 6).ticks(-20, 3, 0.7, 0, 3).slope(40, -14).ticks(-30, 8, 0.6).kick(13, 5).arc(0, 6, 24, 3, 2).gap(9, 0).flat(20).door(-9).flat(6).wheel(0, { r: 7, period: 300, phase: 0.2 });
  r.fork(14, 14).flat(18).door(-8).ticks(-5, 3).gap(6, -2).flat(16).slope(24, -11);
  r.flat(30).crate(-14).crate(-9).ticks(-6, 4).flat(24).arch(-10).slope(20, 3).flat(16).clock(-9).door(-1);
  r.slope(46, -17).ticks(-36, 10, 0.6).flat(8).wheel(0, { period: 200 }).flat(16).wheel(0, { period: 200, phase: 0.5 }).fork(12, 11).flat(18).door(-8).slope(22, -10);
  r.flat(44).ticks(-30, 6).cart(-10).door(-3).flat(26).end(-9);
});
