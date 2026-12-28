// Every fix, as data. A step names its words (lang/*.json), the screen it starts on, what the finger does, and the screen
// that follows. checked: where the maker says so, and for which version. scripts and tests read this too.
import { STORIES } from './stories.js';
import { MORE } from './more.js';
import { flip, list, page, row, rowOf, walk } from './steps.js';

const S = { // the screens in use, by short name
  home: ['home', {}],
};

const iSounds = (on, v = 0.08) => ['controls', { title: 'Sounds & Haptics', parts: [{ switch: 'Silent mode', on, icon: 'belloff' }, null, { slider: 'Ringtone', v, icon: 'bell' }] }];
const sModes = (pick) => ['controls', { title: 'Sounds and vibration', parts: [{ choice: [['Sound', 'sound'], ['Vibrate', 'buzz'], ['Mute', 'mute']], pick }] }];
const sVolume = ['controls', { title: 'Volume', parts: [{ slider: 'Ringtone', v: 0.06, icon: 'bell' }, null, null] }];

// Most fixes walk down the menus: open Settings, tap a row, tap a row. menu() writes those steps from the rows alone.
const say = { tap: 'do.tap', on: 'do.on', off: 'do.off' };
function menu(rows, last, title = 'Settings') {
  const pages = rows.map((r, i) => list(i ? rows[i - 1][0] : title, rowOf(r, i), i ? 1 : 2));
  return [{ say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: pages[0] },
    ...rows.map((r, i) => ({ say: r[2] || say.tap, w: r[0], note: r[3], on: pages[i], do: pages[i + 1] || last ? 'tap' : 'row', at: 'row', to: pages[i + 1] || last }))];
}
const turn = (key, on, w, note) => ({ say: key, w, note, on, do: 'switch' });
const tell = (id, story, more = {}) => ({ say: id, on: ['story', STORIES[story]], do: 'story', ...more });
const TIMES = (title) => page(title, { choice: [['30 s', 'clock'], ['2 min', 'clock'], ['5 min', 'clock']], pick: 0 });
const longer = (title) => ({ say: 'sleep.pick', on: TIMES(title), do: 'choose', pick: 2 });
const HOME_WIFI = (title) => list(title, row('Home Wi-Fi', 'wifi', '#0a7aff'), 1);
const join = (title) => ({ say: 'wifi.name1', note: 'wifi.pass', on: HOME_WIFI(title), do: 'row', at: 'row' });
const BUDS = (title) => list(title, row('Earphones', 'ear', '#17162b'), 1);
const pair = (title) => ({ say: 'ear.pick', on: BUDS(title), do: 'row', at: 'row' });
const OWN = (title) => list(title, row('{lang}', 'globe', '#0e7c5a'), 1);
const own = (title, note) => ({ say: 'language.pick', note, on: OWN(title), do: 'row', at: 'row' });
const day = '2026-12-24', apple = 'https://support.apple.com/', goog = 'https://support.google.com/', sam = 'https://www.samsung.com/';
const seen = (iphone, google, samsung) => ({ iphone: { version: 'iOS 27', on: day, urls: iphone.map((u) => apple + u) }, google: { version: 'Android and Pixel help pages', on: day, urls: google.map((u) => goog + u) }, samsung: { version: 'One UI', on: day, urls: samsung.map((u) => sam + u) } });

// Advice and what-ifs that close an answer. They stand in the line of steps with a mark of their own, not a number.
export const TIPS = new Set(['link.4', 'lost.in5', 'emergencycall.g4', 'badapp.g3', 'popups.g1', 'roaming.i2', 'sc_voice.4', 'sc_voice.5', 'sc_care.4', 'sc_job.5', 'sc_prize.5', 'sc_sim.5', 'sc_shop.5', 'ai_real.5', 'ai_signin.4', 'ai_ask.4', 'ai_medicine.5', 'ai_form.4', 'ai_complain.5', 'ai_school.5', 'ai_check.4', 'ai_phone.4', 'ai_phone.5', 'ai_limit.4', 'ai_private.5']);
export const FIXES = {
  ring: {
    hand: 0,
    iphone: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Sounds & Haptics', 'sound', '#ff2d55')) },
      { say: 'ring.i2', on: list('Settings', row('Sounds & Haptics', 'sound', '#ff2d55')), do: 'tap', at: 'row', to: iSounds(true) },
      { say: 'ring.i3', on: iSounds(true), do: 'switch' },
      { say: 'ring.i4', on: iSounds(false), do: 'slide', then: 'rings' },
    ],
    google: [
      { say: 'ring.g1', on: ['volume', { stage: 'mode' }], do: 'side', button: 'long-top', show: 'pill' },
      { say: 'ring.g2', on: ['volume', { stage: 'mode' }], do: 'pick' },
      { say: 'ring.g3', on: ['volume', { stage: 'more' }], do: 'more', then: 'rings' },
    ],
    samsung: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Sounds and vibration', 'sound', '#ff2d55')) },
      { say: 'ring.s2', on: list('Settings', row('Sounds and vibration', 'sound', '#ff2d55')), do: 'tap', at: 'row', to: sModes(1) },
      { say: 'ring.s3', on: sModes(1), do: 'choose' },
      { say: 'ring.s4', on: sVolume, do: 'slide', then: 'rings' },
    ],
    checked: {
      iphone: { version: 'iOS 27', on: '2026-12-24', urls: ['https://support.apple.com/guide/iphone/iph81c7fd7d1/ios', 'https://support.apple.com/guide/iphone/iph07c867f28/ios'] },
      google: { version: 'Android 14 and later', on: '2026-12-24', urls: ['https://support.google.com/android/answer/9082609'] },
      samsung: { version: 'One UI, page of 2025-09-19', on: '2026-12-24', urls: ['https://www.samsung.com/us/support/answer/ANS00089085'] },
    },
  },
  text: {
    hand: 1,
    iphone: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Appearance', 'letters', '#0a7aff')) },
      { say: 'text.i2', note: 'text.i2.note', on: list('Settings', row('Appearance', 'letters', '#0a7aff')), do: 'tap', at: 'row', to: list('Appearance', row('Text Size', 'size', '#0a7aff'), 1) },
      { say: 'text.i3', on: list('Appearance', row('Text Size', 'size', '#0a7aff'), 1), do: 'tap', at: 'row', to: ['letters', { title: 'Text Size' }] },
      { say: 'text.i4', on: ['letters', { title: 'Text Size' }], do: 'grow' },
    ],
    google: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Display & touch', 'sun', '#0a7aff')) },
      { say: 'text.g2', note: 'text.g2.note', on: list('Settings', row('Display & touch', 'sun', '#0a7aff')), do: 'tap', at: 'row', to: list('Display & touch', row('Display size and text', 'size', '#0a7aff'), 1) },
      { say: 'text.g3', on: list('Display & touch', row('Display size and text', 'size', '#0a7aff'), 1), do: 'tap', at: 'row', to: ['letters', { title: 'Font size' }] },
      { say: 'text.g4', on: ['letters', { title: 'Font size' }], do: 'grow' },
    ],
    samsung: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Display', 'sun', '#0a7aff')) },
      { say: 'text.s2', on: list('Settings', row('Display', 'sun', '#0a7aff')), do: 'tap', at: 'row', to: list('Display', row('Font size and style', 'size', '#0a7aff'), 1) },
      { say: 'text.s3', on: list('Display', row('Font size and style', 'size', '#0a7aff'), 1), do: 'tap', at: 'row', to: ['letters', { title: 'Font size' }] },
      { say: 'text.s4', on: ['letters', { title: 'Font size' }], do: 'grow' },
    ],
    checked: {
      iphone: { version: 'iOS 27', on: '2026-12-24', urls: ['https://support.apple.com/guide/iphone/iphd6804774e/ios'] },
      google: { version: 'Pixel help page, undated', on: '2026-12-24', urls: ['https://support.google.com/pixelphone/answer/6111557', 'https://support.google.com/accessibility/answer/11183305'] },
      samsung: { version: 'One UI, page of 2026-11-25', on: '2026-12-24', urls: ['https://www.samsung.com/mx/support/mobile-devices/how-to-adjust-the-font-size-and-style-on-your-galaxy-phone'] },
    },
  },
  dark: {
    hand: 2,
    iphone: [
      { say: 'dark.i1', note: 'dark.i1.note', on: ['panel', { open: 0 }], do: 'pull', from: 'corner' },
      { say: 'dark.i2', on: ['panel', {}], do: 'brighten', how: 'tall' },
    ],
    google: [
      { say: 'dark.g1', on: ['panel', { open: 0 }], do: 'pull', from: 'top', twice: true },
      { say: 'dark.g2', on: ['panel', {}], do: 'brighten', how: 'wide' },
    ],
    samsung: [
      { say: 'dark.s1', on: ['panel', { open: 0 }], do: 'pull', from: 'corner' },
      { say: 'dark.s2', on: ['panel', {}], do: 'brighten', how: 'wide' },
    ],
    checked: {
      iphone: { version: 'iOS 27', on: '2026-12-24', urls: ['https://support.apple.com/guide/iphone/iph60ba71065/ios', 'https://support.apple.com/en-us/108330'] },
      google: { version: 'Android 13 and later', on: '2026-12-24', urls: ['https://support.google.com/android/answer/9083864'] },
      samsung: { version: 'One UI 7 and later', on: '2026-12-24', urls: ['https://www.samsung.com/us/support/answer/ANS10002874'] },
    },
  },
  frozen: {
    hand: 3,
    iphone: [
      { say: 'frozen.i1', on: ['stuck', {}], do: 'side', button: 'up' },
      { say: 'frozen.i2', on: ['stuck', {}], do: 'side', button: 'down' },
      { say: 'frozen.i3', on: ['stuck', {}], do: 'hold', button: 'power', then: 'restart' },
    ],
    google: [
      { say: 'frozen.g1', on: ['stuck', {}], do: 'hold', button: 'power' },
      { say: 'frozen.g2', on: ['stuck', {}], do: 'release', button: 'power', then: 'restart' },
    ],
    samsung: [
      { say: 'frozen.s1', on: ['stuck', {}], do: 'hold', button: 'both' },
      { say: 'frozen.s2', note: 'frozen.s2.note', on: ['stuck', {}], do: 'release', button: 'both', then: 'restart' },
    ],
    checked: {
      iphone: { version: 'iOS 27', on: '2026-12-24', urls: ['https://support.apple.com/guide/iphone/iph8903c3ee6/ios'] },
      google: { version: 'Pixel help page, undated', on: '2026-12-24', urls: ['https://support.google.com/pixelphone/answer/7374159', 'https://support.google.com/android/answer/7664998'] },
      samsung: { version: 'page of 2026-09-22', on: '2026-12-24', urls: ['https://www.samsung.com/us/support/troubleshoot/TSG10013514', 'https://www.samsung.com/sa_en/support/mobile-devices/how-to-reboot-a-frozen-galaxy-device'] },
    },
  },
  // The lesson. The same steps on every phone; the fifth differs by country.
  scam: {
    hand: 0, end: 'told',
    all: [
      { say: 'scam.1', on: ['call', {}], do: 'calling' },
      { say: 'scam.2', on: ['call', { asks: false }], do: 'asking' },
      { say: 'scam.3', on: ['call', { asks: true }], do: 'hangup' },
      { say: 'scam.4', on: ['card', {}], do: 'flip' },
      { say: { in: 'scam.in5', ae: 'scam.ae5' }, on: ['pay', {}], do: 'coins' },
    ],
    checked: {
      in: { on: '2026-12-24', urls: ['https://sancharsaathi.gov.in/SancharSaathiDocuments/KeepYourselfAwareDocuments/UPIFraudAlert.pdf', 'https://rbikehtahai.rbi.org.in/rbi-cautions.html', 'https://i4c.mha.gov.in/FAQ.aspx'] },
      ae: { on: '2026-12-24', urls: ['https://fraud.gov.ae/', 'https://u.ae/en/information-and-services/justice-safety-and-the-law/Safety/handling-emergencies'] },
    },
  },
  battery: {
    hand: 1,
    iphone: [...menu([['Battery', 'battery'], ['Power Mode', 'battery', '', 'battery.i.note']], page('Power Mode', null, flip('Low Power Mode', 'battery', false))), turn('do.on', page('Power Mode', null, flip('Low Power Mode', 'battery', false)), 'Low Power Mode', 'battery.after')],
    google: [...menu([['Battery', 'battery'], ['Battery Saver', 'battery']], page('Battery Saver', flip('Battery Saver', 'battery', false), null)), turn('do.switch', page('Battery Saver', flip('Battery Saver', 'battery', false), null), '', 'battery.after')],
    samsung: [...menu([['Battery', 'battery'], ['Power saving', 'battery']], page('Power saving', flip('Power saving', 'battery', false), null)), turn('do.switch', page('Power saving', flip('Power saving', 'battery', false), null), '', 'battery.after')],
    checked: seen(['en-us/101604', 'en-us/120745'], ['android/answer/7664692', 'pixelphone/answer/6187458'], ['us/support/answer/ANS10002534']),
  },
  charge: {
    hand: 2,
    all: [tell('charge.1', 'cablein'), tell('charge.2', 'wallswap', { note: 'charge.2.note' }), tell('charge.3', 'brushport', { note: 'charge.3.note' }), tell('charge.4', 'halfhour')],
    checked: { iphone: { on: day, urls: [`${apple}en-us/108805`] }, google: { on: day, urls: [`${goog}pixelphone/answer/7167687`] }, samsung: { on: day, urls: [`${sam}uk/support/mobile-devices/what-to-do-if-your-phone-is-not-charging`] } },
  },
  storage: {
    hand: 3,
    iphone: [...menu([['Apps', 'apps'], ['App Store', 'apps']], page('App Store', null, flip('Offload Unused Apps', 'box', false))), turn('do.on', page('App Store', null, flip('Offload Unused Apps', 'box', false)), 'Offload Unused Apps', 'storage.keep')],
    google: [...menu([['Apps', 'apps']], list('Apps', row(' ', 'photo', '#c2418f'), 2)), { say: 'storage.g3', on: list('Apps', row(' ', 'photo', '#c2418f'), 2), do: 'tap', at: 'row', to: list(' ', row('Archive', 'box', '#6a45d8'), 1) }, { say: 'do.tap', w: 'Archive', note: 'storage.g4.note', on: list(' ', row('Archive', 'box', '#6a45d8'), 1), do: 'row', at: 'row' }],
    samsung: [...menu([['Device care', 'care'], ['Storage', 'box'], ['Unused apps', 'apps']], list('Unused apps', row('Archive app(s)', 'box', '#6a45d8'), 3)), { say: 'storage.s5', note: 'storage.keep', on: list('Unused apps', row('Archive app(s)', 'box', '#6a45d8'), 3), do: 'row', at: 'row', y: 270 }],
    checked: seen(['guide/iphone/iph47c931112/ios'], ['android/answer/15523443', 'android/answer/7431795'], ['us/support/answer/ANS10004612', 'ca/support/mobile-devices/use-device-care-on-your-samsung-galaxy']),
  },
  slow: {
    hand: 0,
    iphone: [{ say: 'slow.i1', note: 'slow.i1.note', on: S.home, do: 'squeeze', buttons: ['down', 'power'], to: ['powermenu', {}] }, { say: 'slow.i2', on: ['powermenu', {}], do: 'slideoff' }, { say: 'slow.i3', on: ['powermenu', {}], do: 'squeeze', buttons: ['power'], then: 'start' }],
    google: [{ say: 'slow.g1', note: 'slow.g1.note', on: S.home, do: 'squeeze', buttons: ['power', 'long'], top: true, to: ['powermenu', {}] }, { say: 'do.tap', w: 'Restart', note: 'slow.wait', on: ['powermenu', {}], do: 'restart' }],
    samsung: [{ say: 'dark.s1', on: ['panel', { open: 0, tile: 'power' }], do: 'pull', from: 'corner' }, { say: 'slow.s2', on: ['panel', { tile: 'power' }], do: 'row', at: 'tile' }, { say: 'slow.s3', note: 'slow.wait', w: 'Restart', on: ['powermenu', {}], do: 'restart' }],
    checked: seen(['en-us/118259'], ['android/answer/7667018', 'pixelphone/answer/7374159'], ['us/support/answer/ANS10001953', 'ca/support/mobile-devices/samsung-galaxy-device-appears-to-be-slow-or-unresponsive']),
  },
  wifi: {
    hand: 1,
    iphone: [...menu([['Wi-Fi', 'wifi']], page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null)), turn('do.on', page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null), 'Wi-Fi'), join('Wi-Fi')],
    google: [...menu([['Network & internet', 'wifi'], ['Internet', 'wifi']], page('Internet', flip('Wi-Fi', 'wifi', false), null, null)), turn('do.on', page('Internet', flip('Wi-Fi', 'wifi', false), null, null), 'Wi-Fi'), join('Internet')],
    samsung: [...menu([['Connections', 'wifi'], ['Wi-Fi', 'wifi']], page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null)), turn('do.on', page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null), 'Wi-Fi'), join('Wi-Fi')],
    checked: seen(['en-us/111786'], ['android/answer/9075847', 'pixelphone/answer/2819583'], ['us/support/answer/ANS10002546']),
  },
  data: {
    hand: 2,
    iphone: [{ say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: page('Settings', flip('Airplane Mode', 'plane', true), null, null) }, turn('do.off', page('Settings', flip('Airplane Mode', 'plane', true), null, null), 'Airplane Mode'),
      { say: 'do.tap', w: 'Mobile Data', note: 'data.i.note', on: list('Settings', row('Mobile Data', 'bars', '#34c759')), do: 'tap', at: 'row', to: page('Mobile Data', flip('Mobile Data', 'bars', false), null) }, turn('do.on', page('Mobile Data', flip('Mobile Data', 'bars', false), null), 'Mobile Data', 'data.plan')],
    google: [...menu([['Network & internet', 'wifi']], page('Network & internet', null, flip('Airplane mode', 'plane', true), null)), turn('do.off', page('Network & internet', null, flip('Airplane mode', 'plane', true), null), 'Airplane mode'),
      { say: 'do.tap', w: 'SIMs', on: list('Network & internet', row('SIMs', 'bars', '#34c759'), 1), do: 'tap', at: 'row', to: page('SIMs', null, flip('Mobile data', 'bars', false)) }, turn('do.on', page('SIMs', null, flip('Mobile data', 'bars', false)), 'Mobile data', 'data.plan')],
    samsung: [...menu([['Connections', 'wifi']], page('Connections', null, flip('Airplane mode', 'plane', true), null)), turn('do.off', page('Connections', null, flip('Airplane mode', 'plane', true), null), 'Airplane mode'),
      { say: 'do.tap', w: 'Data usage', on: list('Connections', row('Data usage', 'bars', '#34c759'), 3), do: 'tap', at: 'row', to: page('Data usage', null, flip('Mobile data', 'bars', false)) }, turn('do.on', page('Data usage', null, flip('Mobile data', 'bars', false)), 'Mobile data', 'data.plan')],
    checked: seen(['en-in/109323', 'en-ae/109323'], ['pixelphone/answer/14116080'], ['au/support/mobile-devices/troubleshoot-mobile-data-connection-issues-samsung-galaxy-device']),
  },
  hot: {
    hand: 0,
    all: [tell('hot.1', 'shade'), tell('hot.2', 'unplug'), tell('hot.3', 'caseoff'), tell('hot.4', 'coolrest', { note: 'hot.4.note' })],
    checked: { iphone: { on: day, urls: [`${apple}en-us/118431`] }, google: { on: day, urls: [`${goog}android/answer/7664692`] }, samsung: { on: day, urls: [`${sam}uk/support/mobile-devices/stop-phone-heating-in-hot-weather`, `${sam}us/support/troubleshoot/TSG10013287`] } },
  },
  sleep: {
    hand: 3,
    iphone: [...menu([['Display & Brightness', 'sun'], ['Auto-Lock', 'lock']], TIMES('Auto-Lock')), longer('Auto-Lock')],
    google: [...menu([['Display & touch', 'sun', '', 'text.g2.note'], ['Screen timeout', 'clock']], TIMES('Screen timeout')), longer('Screen timeout')],
    samsung: [...menu([['Display', 'sun'], ['Screen timeout', 'clock']], TIMES('Screen timeout')), longer('Screen timeout')],
    checked: seen(['guide/iphone/iph7117338a8/ios'], ['pixelphone/answer/6090612'], ['us/support/answer/ANS10002534']),
  },
  torch: {
    hand: 1,
    iphone: [{ say: 'dark.i1', note: 'dark.i1.note', on: ['panel', { open: 0, tile: 'torch' }], do: 'pull', from: 'corner' }, { say: 'torch.2', on: ['panel', { tile: 'torch' }], do: 'row', at: 'tile', then: 'beam', y: 90 }],
    google: [{ say: 'dark.g1', on: ['panel', { open: 0, tile: 'torch' }], do: 'pull', from: 'top', twice: true }, { say: 'torch.2', note: 'torch.note', on: ['panel', { tile: 'torch' }], do: 'row', at: 'tile', then: 'beam', y: 90 }],
    samsung: [{ say: 'dark.s1', on: ['panel', { open: 0, tile: 'torch' }], do: 'pull', from: 'corner' }, { say: 'torch.2', note: 'torch.note', on: ['panel', { tile: 'torch' }], do: 'row', at: 'tile', then: 'beam', y: 90 }],
    checked: seen(['guide/iphone/iphf574afb44/ios'], ['android/answer/9083864'], ['us/support/answer/ANS10003351']),
  },
  ear: {
    hand: 0,
    iphone: [tell('ear.1', 'budsopen', { note: 'ear.1.note' }), ...menu([['Bluetooth', 'blue']], BUDS('Bluetooth')), pair('Bluetooth')],
    google: [tell('ear.1', 'budsopen', { note: 'ear.1.note' }), ...menu([['Connected devices', 'blue'], ['Pair new device', 'blue']], BUDS('Pair new device')), pair('Pair new device')],
    samsung: [tell('ear.1', 'budsopen', { note: 'ear.1.note' }), ...menu([['Connections', 'wifi'], ['Bluetooth', 'blue']], BUDS('Bluetooth')), pair('Bluetooth')],
    checked: seen(['guide/iphone/iph3c50f191/ios'], ['pixelphone/answer/2819579', 'android/answer/9417604'], ['us/support/troubleshoot/TSG10013267']),
  },
  language: {
    hand: 3,
    iphone: [...menu([['General', 'settings'], ['Language & Region', 'globe'], ['Add Language', 'globe']], OWN('Add Language')), own('Add Language')],
    google: [...menu([['System', 'settings'], ['Language & region', 'globe'], ['Preferred Language', 'globe'], ['Add a language', 'globe']], OWN('Add a language')), own('Add a language', 'language.g.note')],
    samsung: [...menu([['General management', 'settings'], ['Language', 'globe'], ['Add language', 'globe']], OWN('Add language')), own('Add language', 'language.s.note')],
    checked: seen(['guide/iphone/iphce20717a3/ios'], ['pixelphone/answer/12571227'], ['ae/support/mobile-devices/how-can-you-change-the-language-on-your-galaxy-phone']),
  },
  update: {
    hand: 1,
    iphone: [...menu([['General', 'settings'], ['Software Update', 'down'], ['Download and Install', 'down', 'update.last', 'update.wait']])],
    google: [...menu([['System', 'settings', '', 'update.first'], ['Software updates', 'down']]), { say: 'update.g', note: 'update.wait', on: list('Software updates', row(' ', 'down', '#3aa655'), 1), do: 'row', at: 'row' }],
    samsung: [...menu([['Software update', 'down', '', 'update.first'], ['Download and install', 'down', 'update.last', 'update.s.note']])],
    checked: seen(['en-us/118575'], ['android/answer/7680439'], ['us/support/answer/ANS10002027', 'ca/support/mobile-devices/samsung-galaxy-device-appears-to-be-slow-or-unresponsive']),
  },
  block: {
    hand: 2,
    iphone: [{ say: 'block.open', on: ['home', { mark: 'phone' }], do: 'tap', at: 'app', to: ['calls', { title: 'Recents' }] }, { say: 'block.pick', on: ['calls', { title: 'Recents' }], do: 'tap', at: 'row', to: ['calls', { title: 'Block Caller', stage: 1 }] }, { say: 'block.last', w: 'Block Caller', on: ['calls', { title: 'Block Caller', stage: 1 }], do: 'row', at: 'block', y: 360 }],
    google: [{ say: 'block.open', note: 'block.g.note', on: ['home', { mark: 'phone' }], do: 'tap', at: 'app', to: ['calls', { title: 'Call history' }] }, { say: 'block.pick', on: ['calls', { title: 'Call history' }], do: 'tap', at: 'row', to: ['calls', { title: 'Block / report spam', stage: 1 }] }, { say: 'block.last', w: 'Block / report spam', on: ['calls', { title: 'Block / report spam', stage: 1 }], do: 'row', at: 'block', y: 360 }],
    samsung: [{ say: 'block.open', on: ['home', { mark: 'phone' }], do: 'tap', at: 'app', to: ['calls', { title: 'Recents' }] }, { say: 'block.pick', on: ['calls', { title: 'Recents' }], do: 'tap', at: 'row', to: ['calls', { title: 'Block', stage: 1 }] }, { say: 'block.last', w: 'Block', on: ['calls', { title: 'Block', stage: 1 }], do: 'row', at: 'block', y: 360 }],
    checked: seen(['en-us/111104'], ['phoneapp/answer/6325463'], ['us/support/answer/ANS10003438']),
  },
  // Lessons: the same pictures on every phone. end says where the last button leads.
  lost: {
    hand: 1, end: 'know', kinds: true,
    all: [tell('lost.1', 'ringit'), tell('lost.2', 'findmap', { w: { iphone: 'icloud.com/find', google: 'android.com/find', samsung: 'android.com/find' } }), tell('lost.3', 'locklost', { note: 'lost.3.note' }), tell('lost.4', 'simstop'), tell({ in: 'lost.in5', ae: 'lost.ae5' }, 'report')],
    checked: { iphone: { on: day, urls: [`${apple}en-us/101593`] }, google: { on: day, urls: [`${goog}android/answer/6160491`] }, in: { on: day, urls: ['https://sancharsaathi.gov.in/'] }, ae: { on: day, urls: ['https://tdra.gov.ae/en/consumer-tool-hub/topics/stolen-phone', 'https://www.dubaipolice.gov.ae/app/services/lost-and-found/report-lost-item'] } },
  },
  link: {
    hand: 0, end: 'told', told: 'link.told',
    all: [tell('link.1', 'linkcomes'), tell('link.2', 'linkno'), tell('link.3', 'linkcheck'), tell('link.4', 'linkbin')],
    checked: { in: { on: day, urls: ['https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf'] }, ae: { on: day, urls: ['https://u.ae/en/information-and-services/justice-safety-and-the-law/cyber-safety-and-digital-security'] } },
  },
  details: {
    hand: 2, end: 'told',
    all: [tell('details.1', 'cardparts'), tell('details.2', 'secret'), tell('details.3', 'nophoto'), tell('details.4', 'bankapp')],
    checked: { in: { on: day, urls: ['https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf', 'https://rbikehtahai.rbi.org.in/rbi-cautions.html'] }, ae: { on: day, urls: ['https://fraud.gov.ae/'] } },
  },
  password: {
    hand: 3, end: 'know',
    all: [tell('password.1', 'threewords', { note: 'password.1.note' }), tell('password.2', 'joinwords'), tell('password.3', 'twodoors'), tell('password.4', 'savepass'), tell('password.5', 'isityou', { note: 'password.5.note' })],
    checked: { in: { on: day, urls: ['https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2022-0026&pageid=PUBVLNOTES02'] }, ae: { on: day, urls: ['https://csc.gov.ae/en/w/two-factor-authentication'] }, uk: { on: day, urls: ['https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/use-a-strong-and-separate-password-for-email'] } },
  },
  vpn: {
    hand: 0, end: 'know',
    all: [tell('vpn.1', 'tunnel'), tell('vpn.2', 'watcher'), tell({ ae: 'vpn.ae3', in: 'vpn.in3', none: 'vpn.any3' }, 'lawful'), tell('vpn.4', 'waithome')],
    checked: { ae: { on: day, urls: ['https://tdra.gov.ae/en/About/tdra-sectors/information-and-digital-government/departments/policy-and-programs-department/internet-guidelines', 'https://www.uaelegislation.gov.ae/en/legislations/1526/download'] }, in: { on: '2026-12-25', urls: ['https://www.cert-in.org.in/PDF/FAQs_on_CyberSecurityDirections_May2022.pdf', 'https://jammu.nic.in/document/prohibition-on-the-use-of-virtual-private-network-vpn-applications-within-a-specified-two-02-kilometre-belt-form-the-international-border-towards-the-city-of-jammu-under-section-163-of-the-bharat'] }, sg: { on: day, urls: ['https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2024-011'] } },
  },
  email: {
    hand: 1, end: 'mail',
    all: [tell('email.1', 'mailbox'), tell('email.2', 'signup', { note: 'email.2.note' }), tell('email.3', 'myname'), tell('email.4', 'wayback'), tell('email.5', 'keepsafe')],
    checked: { google: { on: day, urls: [`${goog}accounts/answer/27441`] }, yahoo: { on: day, urls: ['https://help.yahoo.com/kb/SLN2056.html'] } },
  },
  ai: {
    hand: 2, end: 'try',
    all: [tell('ai.1', 'askanswer'), tell('ai.2', 'anything'), tell('ai.3', 'showletter'), tell('ai.4', 'maybewrong'), tell('ai.5', 'freestart')],
    checked: { gemini: { on: day, urls: [`${goog}gemini/answer/14579631`, `${goog}gemini/answer/16279220`] } },
  },
  talk: {
    hand: 3, end: 'try',
    all: [tell('talk.1', 'findmic', { note: 'talk.1.note' }), tell('talk.2', 'allowmic'), tell('talk.3', 'speaking'), tell('talk.4', 'itanswers'), tell('talk.5', 'hangtalk')],
    checked: { gemini: { on: day, urls: [`${goog}gemini/answer/15274899`, `${goog}gemini/answer/14579026`] } },
  },
};
// The subjects, each with its own page of pictures, and the twelve pictures on the front page.
export const GROUPS = {
  see: ['text', 'dark', 'sleep', 'bigger', 'nightlight', 'darkmode', 'magnify', 'readme', 'talking', 'captions', 'rotate', 'wallpaper'],
  calls: ['ring', 'speaker', 'ringtone', 'novideo', 'quiet', 'alarm', 'contact', 'block', 'unknown', 'emergencycall', 'sosinfo'],
  fix: ['frozen', 'slow', 'battery', 'charge', 'hot', 'storage', 'update', 'wet', 'badapp', 'missing', 'clock', 'popups'],
  net: ['wifi', 'data', 'nosim', 'datause', 'hotspot', 'roaming', 'esim', 'wificall', 'location', 'map_go', 'map_off'],
  apps: ['photosave', 'photosdel', 'photosback', 'sendphoto', 'screenshot', 'getapp', 'delapp', 'appupdate', 'download', 'yt_find', 'yt_caps'],
  day: ['torch', 'ear', 'language', 'keyboard', 'dictate', 'qr', 'translate', 'newphone', 'appquiet'],
  wa: ['wa_get', 'wa_call', 'wa_voice', 'wa_photo', 'wa_place', 'wa_block', 'wa_group', 'wa_delete', 'wa_move', 'wa_pin', 'wa_linked', 'wa_stolen'],
  safe: ['lost', 'details', 'password', 'vpn', 'setpin', 'finger', 'findset', 'spying', 'history'],
  scams: ['sc_money', 'scam', 'link', 'sc_voice', 'sc_arrest', 'sc_remote', 'sc_care', 'sc_job', 'sc_loan', 'sc_prize', 'sc_file', 'sc_sim', 'sc_photo', 'sc_shop', 'sc_invest', 'sc_dial', 'sc_hacked', 'sc_kids'],
  mail: ['email', 'gm_forgot', 'gm_junk', 'gm_attach', 'gm_full', 'gm_who', 'upi_pay', 'upi_wrong', 'digilocker', 'uaepass'],
  aiapps: ['ai', 'talk', 'ai_which', 'ai_real', 'ai_signin', 'ai_ask', 'ai_letter', 'ai_translate', 'ai_write', 'ai_health', 'ai_medicine', 'ai_cook', 'ai_english', 'ai_form', 'ai_cv', 'ai_complain', 'ai_school', 'ai_trip', 'ai_scam', 'ai_check', 'ai_camera', 'ai_picture', 'ai_scheme', 'ai_phone', 'ai_slow', 'ai_limit', 'ai_meta', 'ai_private', 'ai_delete', 'ai_train'],
};
// What fits a country. An answer marked `only` is for the countries it names, a sentence or a note may differ from one to the next, and
// `none` is what is said everywhere else. Until the country is known, only what holds everywhere is shown.
export const fits = (id, country) => !FIXES[id]?.only || FIXES[id].only.split(' ').includes(country);
const there = (words, country) => (words && typeof words === 'object' ? words[country] ?? words.none : words);
export const stepsFor = (id, kind, country) => (FIXES[id].all || FIXES[id][kind]).map((s) => ({ ...s, say: there(s.say, country), note: there(s.note, country) })).filter((s) => s.say);
export const TOP = ['ring', 'text', 'battery', 'wifi', 'storage', 'frozen', 'sc_money', 'scam', 'wa_photo', 'gm_forgot', 'lost', 'ai'];

// The answers in more.js, made into steps.
const makers = { iphone: 'iOS 27', google: 'Android and Pixel help pages', samsung: 'One UI' };
for (const ids of Object.values(GROUPS)) ids.forEach((id, i) => {
  const m = MORE[id]; if (!m) return;
  const { urls, android, on = '2026-12-25' } = m;
  const steps = m.all ? { all: walk(m.all) } : { iphone: walk(m.iphone), google: walk(m.google || android), samsung: walk(m.samsung || android) };
  const checked = Array.isArray(urls) ? { official: { on, urls } } : Object.fromEntries(Object.entries(urls).map(([k, u]) => [k, { version: makers[k], on, urls: u }]));
  FIXES[id] = { hand: i % 4, end: m.end, only: m.only, also: m.also, ...steps, checked };
});
// Every name, its order and its switch read again beside the makers' pages on 2026-12-28. On Samsung only these: the rest still carry their first date.
const SAMSUNG_AGAIN = ['ring', 'dark', 'frozen', 'battery', 'storage', 'slow', 'wifi', 'data', 'sleep', 'torch', 'ear', 'language', 'update', 'block', 'talking', 'rotate', 'wallpaper', 'ringtone', 'unknown', 'popups', 'nosim', 'datause', 'hotspot', 'roaming', 'wificall',
  'photosave', 'photosback', 'getapp', 'appupdate', 'download', 'keyboard', 'dictate', 'qr', 'appquiet', 'setpin', 'finger', 'findset', 'spying', 'history'];
const APPS_AGAIN = ['map_go', 'map_off', 'yt_find', 'yt_caps', 'translate', 'gm_attach', 'gm_junk', 'gm_who', 'wa_get', 'wa_call', 'wa_photo', 'wa_place', 'wa_block', 'wa_group', 'wa_delete', 'wa_move', 'wa_pin', 'wa_linked', 'wa_stolen', 'sc_kids', 'ai_train'];
const NO_MENUS = ['charge', 'heat', 'lost', 'wet', 'newphone']; // nothing in Settings to read again
for (const [id, f] of Object.entries(FIXES)) for (const [k, c] of Object.entries(f.checked)) {
  const again = f.iphone && f.google && !APPS_AGAIN.includes(id) && !NO_MENUS.includes(id) && !f.end ? k === 'iphone' || k === 'google' || (k === 'samsung' && SAMSUNG_AGAIN.includes(id)) : k === 'official' && APPS_AGAIN.includes(id);
  if (again) c.on = '2026-12-28';
}
export const ASK = { hand: 1 };

// The words printed on the phone, only where the maker's own help page shows them in that language. A fix is drawn in a
// language only when every word on its screens is known; otherwise the phone in the picture is in English.
// Languages added later keep these words in their own language file, under `_phone`.
export const LABELS = {
  google: {
    ar: { Settings: 'الإعدادات', Ring: 'الرنين', Vibrate: 'اهتزاز', Mute: 'كتم الصوت', 'Ring volume': 'مستوى صوت الرنين' },
    hi: { Settings: 'सेटिंग', Ring: 'घंटी बजाएं', Vibrate: 'वाइब्रेशन', Mute: 'म्यूट करें', 'Ring volume': 'रिंगटोन का वॉल्यूम' },
  },
  samsung: { ar: { Settings: 'الإعدادات', Display: 'الشاشة', 'Font size and style': 'حجم الخط ونمطه', 'Font size': 'حجم الخط' } },
  iphone: {},
};
export const WORD_ICONS = { Battery: 'battery', 'Wi-Fi': 'wifi', Bluetooth: 'blue', Apps: 'apps', 'Airplane Mode': 'plane', 'Airplane mode': 'plane', 'Device care': 'care', Restart: 'again', Archive: 'box', 'Mobile Data': 'bars', 'Mobile data': 'bars', Settings: 'settings', 'Sounds & Haptics': 'sound', 'Sounds and vibration': 'sound', 'Silent mode': 'belloff', Ringtone: 'bell', Ring: 'bell', 'Ring volume': 'bell', Sound: 'sound', 'Display & touch': 'sun', Display: 'sun', Appearance: 'letters', 'Text Size': 'size', 'Display size and text': 'size', 'Font size and style': 'size' };

export const COUNTRIES = {
  in: { report: '1930', store: { iphone: 'in' } },
  ae: { report: '999', store: { iphone: 'ae' } },
};
// Companies that sell an eSIM for a trip, A to Z. What each says about its data and about sharing it, read on its own help pages on 2026-12-28.
// All three answer in a chat day and night. No prices, which change, and no favourite; none of them pays for its place.
export const FIRMS = [
  { name: 'Airalo', url: 'https://www.airalo.com/', says: ['both', 'share', 'help'] },
  { name: 'Holafly', url: 'https://esim.holafly.com/', says: ['free', 'some', 'help'] },
  { name: 'Saily', url: 'https://saily.com/', says: ['both', 'share', 'help'] },
];
// Where a free email address is made, on the makers' own pages.
export const MAIL = [{ name: 'Gmail', maker: 'Google', url: 'https://accounts.google.com/signup' }, { name: 'Yahoo Mail', maker: 'Yahoo', url: 'https://login.yahoo.com/account/create' }];
// Offered in both countries on the makers' own lists, 2026-12-21. Gemini leads on Android because it comes with many of the phones.
export const APPS = [
  { name: 'Gemini', maker: 'Google', play: 'com.google.android.apps.bard', ios: '6477489729' },
  { name: 'ChatGPT', maker: 'OpenAI', play: 'com.openai.chatgpt', ios: '6448311069' },
  { name: 'Claude', maker: 'Anthropic', play: 'com.anthropic.claude', ios: '6473753684' },
  { name: 'Copilot', maker: 'Microsoft', play: 'com.microsoft.copilot', ios: '6472538445' },
];
