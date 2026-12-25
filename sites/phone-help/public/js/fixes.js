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
const HOME_WIFI = (title) => list(title, row('Home Wi-Fi', 'wifi', '#2b7de9'), 1);
const join = (title) => ({ say: 'wifi.name1', note: 'wifi.pass', on: HOME_WIFI(title), do: 'row', at: 'row' });
const BUDS = (title) => list(title, row('Earphones', 'ear', '#17162b'), 1);
const pair = (title) => ({ say: 'ear.pick', on: BUDS(title), do: 'row', at: 'row' });
const OWN = (title) => list(title, row('{lang}', 'globe', '#0e7c5a'), 1);
const own = (title, note) => ({ say: 'language.pick', note, on: OWN(title), do: 'row', at: 'row' });
const day = '2026-12-24', apple = 'https://support.apple.com/', goog = 'https://support.google.com/', sam = 'https://www.samsung.com/';
const seen = (iphone, google, samsung) => ({ iphone: { version: 'iOS 27', on: day, urls: iphone.map((u) => apple + u) }, google: { version: 'Android and Pixel help pages', on: day, urls: google.map((u) => goog + u) }, samsung: { version: 'One UI', on: day, urls: samsung.map((u) => sam + u) } });

export const FIXES = {
  ring: {
    color: '#ffb81c', ink: '#231200', shade: '#d99200', hand: 0,
    iphone: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Sounds & Haptics', 'sound', '#e0457b')) },
      { say: 'ring.i2', on: list('Settings', row('Sounds & Haptics', 'sound', '#e0457b')), do: 'tap', at: 'row', to: iSounds(true) },
      { say: 'ring.i3', on: iSounds(true), do: 'switch' },
      { say: 'ring.i4', on: iSounds(false), do: 'slide', then: 'rings' },
    ],
    google: [
      { say: 'ring.g1', on: ['volume', { stage: 'mode' }], do: 'side', button: 'long-top', show: 'pill' },
      { say: 'ring.g2', on: ['volume', { stage: 'mode' }], do: 'pick' },
      { say: 'ring.g3', on: ['volume', { stage: 'more' }], do: 'more', then: 'rings' },
    ],
    samsung: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Sounds and vibration', 'sound', '#7a5af0')) },
      { say: 'ring.s2', on: list('Settings', row('Sounds and vibration', 'sound', '#7a5af0')), do: 'tap', at: 'row', to: sModes(1) },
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
    color: '#ff6b4a', ink: '#2a0a00', shade: '#d9482a', hand: 1,
    iphone: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Appearance', 'letters', '#2b7de9')) },
      { say: 'text.i2', note: 'text.i2.note', on: list('Settings', row('Appearance', 'letters', '#2b7de9')), do: 'tap', at: 'row', to: list('Appearance', row('Text Size', 'size', '#5b6172'), 1) },
      { say: 'text.i3', on: list('Appearance', row('Text Size', 'size', '#5b6172'), 1), do: 'tap', at: 'row', to: ['letters', { title: 'Text Size' }] },
      { say: 'text.i4', on: ['letters', { title: 'Text Size' }], do: 'grow' },
    ],
    google: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Display & touch', 'sun', '#e88a1a')) },
      { say: 'text.g2', note: 'text.g2.note', on: list('Settings', row('Display & touch', 'sun', '#e88a1a')), do: 'tap', at: 'row', to: list('Display & touch', row('Display size and text', 'size', '#5b6172'), 1) },
      { say: 'text.g3', on: list('Display & touch', row('Display size and text', 'size', '#5b6172'), 1), do: 'tap', at: 'row', to: ['letters', { title: 'Font size' }] },
      { say: 'text.g4', on: ['letters', { title: 'Font size' }], do: 'grow' },
    ],
    samsung: [
      { say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: list('Settings', row('Display', 'sun', '#3aa655')) },
      { say: 'text.s2', on: list('Settings', row('Display', 'sun', '#3aa655')), do: 'tap', at: 'row', to: list('Display', row('Font size and style', 'size', '#5b6172'), 1) },
      { say: 'text.s3', on: list('Display', row('Font size and style', 'size', '#5b6172'), 1), do: 'tap', at: 'row', to: ['letters', { title: 'Font size' }] },
      { say: 'text.s4', on: ['letters', { title: 'Font size' }], do: 'grow' },
    ],
    checked: {
      iphone: { version: 'iOS 27', on: '2026-12-24', urls: ['https://support.apple.com/guide/iphone/iphd6804774e/ios'] },
      google: { version: 'Pixel help page, undated', on: '2026-12-24', urls: ['https://support.google.com/pixelphone/answer/6111557', 'https://support.google.com/accessibility/answer/11183305'] },
      samsung: { version: 'One UI, page of 2026-11-25', on: '2026-12-24', urls: ['https://www.samsung.com/mx/support/mobile-devices/how-to-adjust-the-font-size-and-style-on-your-galaxy-phone'] },
    },
  },
  dark: {
    color: '#1d1a52', ink: '#ffffff', shade: '#120f38', lit: '#ffc64a', hand: 2,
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
    color: '#19b5c9', ink: '#00252b', shade: '#0a8fa1', hand: 3,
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
    color: '#7a1450', ink: '#ffffff', shade: '#560b37', hand: 0, end: 'told',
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
    color: '#0e7c5a', ink: '#ffffff', shade: '#085a40', hand: 1,
    iphone: [...menu([['Battery', 'battery'], ['Power Mode', 'battery', '', 'battery.i.note']], page('Power Mode', null, flip('Low Power Mode', 'battery', false))), turn('do.on', page('Power Mode', null, flip('Low Power Mode', 'battery', false)), 'Low Power Mode', 'battery.after')],
    google: [...menu([['Battery', 'battery'], ['Battery Saver', 'battery']], page('Battery Saver', flip('Battery Saver', 'battery', false), null)), turn('do.switch', page('Battery Saver', flip('Battery Saver', 'battery', false), null), '', 'battery.after')],
    samsung: [...menu([['Battery', 'battery'], ['Power saving', 'battery']], page('Power saving', flip('Power saving', 'battery', false), null)), turn('do.switch', page('Power saving', flip('Power saving', 'battery', false), null), '', 'battery.after')],
    checked: seen(['en-us/101604', 'en-us/120745'], ['android/answer/7664692', 'pixelphone/answer/6187458'], ['us/support/answer/ANS10002534']),
  },
  charge: {
    color: '#ffb81c', ink: '#231200', shade: '#d99200', hand: 2,
    all: [tell('charge.1', 'cablein'), tell('charge.2', 'wallswap', { note: 'charge.2.note' }), tell('charge.3', 'brushport', { note: 'charge.3.note' }), tell('charge.4', 'halfhour')],
    checked: { iphone: { on: day, urls: [`${apple}en-us/108805`] }, google: { on: day, urls: [`${goog}pixelphone/answer/7167687`] }, samsung: { on: day, urls: [`${sam}uk/support/mobile-devices/what-to-do-if-your-phone-is-not-charging`] } },
  },
  storage: {
    color: '#6a45d8', ink: '#ffffff', shade: '#4a2aa8', hand: 3,
    iphone: [...menu([['Apps', 'apps'], ['App Store', 'apps']], page('App Store', null, flip('Offload Unused Apps', 'box', false))), turn('do.on', page('App Store', null, flip('Offload Unused Apps', 'box', false)), 'Offload Unused Apps', 'storage.keep')],
    google: [...menu([['Apps', 'apps']], list('Apps', row(' ', 'photo', '#c2418f'), 2)), { say: 'storage.g3', on: list('Apps', row(' ', 'photo', '#c2418f'), 2), do: 'tap', at: 'row', to: list(' ', row('Archive', 'box', '#6a45d8'), 1) }, { say: 'do.tap', w: 'Archive', note: 'storage.g4.note', on: list(' ', row('Archive', 'box', '#6a45d8'), 1), do: 'row', at: 'row' }],
    samsung: [...menu([['Device care', 'care'], ['Storage', 'box'], ['Unused apps', 'apps']], list('Unused apps', row('Archive app(s)', 'box', '#6a45d8'), 3)), { say: 'storage.s5', note: 'storage.keep', on: list('Unused apps', row('Archive app(s)', 'box', '#6a45d8'), 3), do: 'row', at: 'row', y: 270 }],
    checked: seen(['guide/iphone/iph47c931112/ios'], ['android/answer/15523443', 'android/answer/7431795'], ['us/support/answer/ANS10004612', 'ca/support/mobile-devices/use-device-care-on-your-samsung-galaxy']),
  },
  slow: {
    color: '#8fd0ff', ink: '#06223a', shade: '#5cabe2', hand: 0,
    iphone: [{ say: 'slow.i1', note: 'slow.i1.note', on: S.home, do: 'squeeze', buttons: ['down', 'power'], to: ['powermenu', {}] }, { say: 'slow.i2', on: ['powermenu', {}], do: 'slideoff' }, { say: 'slow.i3', on: ['powermenu', {}], do: 'squeeze', buttons: ['power'], then: 'start' }],
    google: [{ say: 'slow.g1', note: 'slow.g1.note', on: S.home, do: 'squeeze', buttons: ['power', 'long'], top: true, to: ['powermenu', {}] }, { say: 'do.tap', w: 'Restart', note: 'slow.wait', on: ['powermenu', {}], do: 'restart' }],
    samsung: [{ say: 'dark.s1', on: ['panel', { open: 0, tile: 'power' }], do: 'pull', from: 'corner' }, { say: 'slow.s2', on: ['panel', { tile: 'power' }], do: 'row', at: 'tile' }, { say: 'slow.s3', note: 'slow.wait', w: 'Restart', on: ['powermenu', {}], do: 'restart' }],
    checked: seen(['en-us/118259'], ['android/answer/7667018', 'pixelphone/answer/7374159'], ['us/support/answer/ANS10001953', 'ca/support/mobile-devices/samsung-galaxy-device-appears-to-be-slow-or-unresponsive']),
  },
  wifi: {
    color: '#2c5be0', ink: '#ffffff', shade: '#1d3fa6', hand: 1,
    iphone: [...menu([['Wi-Fi', 'wifi']], page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null)), turn('do.on', page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null), 'Wi-Fi'), join('Wi-Fi')],
    google: [...menu([['Network & internet', 'wifi'], ['Internet', 'wifi']], page('Internet', flip('Wi-Fi', 'wifi', false), null, null)), turn('do.on', page('Internet', flip('Wi-Fi', 'wifi', false), null, null), 'Wi-Fi'), join('Internet')],
    samsung: [...menu([['Connections', 'wifi'], ['Wi-Fi', 'wifi']], page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null)), turn('do.on', page('Wi-Fi', flip('Wi-Fi', 'wifi', false), null, null), 'Wi-Fi'), join('Wi-Fi')],
    checked: seen(['en-us/111786'], ['android/answer/9075847', 'pixelphone/answer/2819583'], ['us/support/answer/ANS10002546']),
  },
  data: {
    color: '#ff8a1f', ink: '#2a1200', shade: '#d66a05', hand: 2,
    iphone: [{ say: 'open.settings', on: S.home, do: 'tap', at: 'settings', to: page('Settings', flip('Airplane Mode', 'plane', true), null, null) }, turn('do.off', page('Settings', flip('Airplane Mode', 'plane', true), null, null), 'Airplane Mode'),
      { say: 'do.tap', w: 'Mobile Data', note: 'data.i.note', on: list('Settings', row('Mobile Data', 'bars', '#3aa655')), do: 'tap', at: 'row', to: page('Mobile Data', flip('Mobile Data', 'bars', false), null) }, turn('do.on', page('Mobile Data', flip('Mobile Data', 'bars', false), null), 'Mobile Data', 'data.plan')],
    google: [...menu([['Network & internet', 'wifi']], page('Network & internet', null, flip('Airplane mode', 'plane', true), null)), turn('do.off', page('Network & internet', null, flip('Airplane mode', 'plane', true), null), 'Airplane mode'),
      { say: 'do.tap', w: 'SIMs', on: list('Network & internet', row('SIMs', 'bars', '#3aa655'), 1), do: 'tap', at: 'row', to: page('SIMs', null, flip('Mobile data', 'bars', false)) }, turn('do.on', page('SIMs', null, flip('Mobile data', 'bars', false)), 'Mobile data', 'data.plan')],
    samsung: [...menu([['Connections', 'wifi']], page('Connections', null, flip('Airplane mode', 'plane', true), null)), turn('do.off', page('Connections', null, flip('Airplane mode', 'plane', true), null), 'Airplane mode'),
      { say: 'do.tap', w: 'Data usage', on: list('Connections', row('Data usage', 'bars', '#3aa655'), 3), do: 'tap', at: 'row', to: page('Data usage', null, flip('Mobile data', 'bars', false)) }, turn('do.on', page('Data usage', null, flip('Mobile data', 'bars', false)), 'Mobile data', 'data.plan')],
    checked: seen(['en-in/109323', 'en-ae/109323'], ['pixelphone/answer/14116080'], ['au/support/mobile-devices/troubleshoot-mobile-data-connection-issues-samsung-galaxy-device']),
  },
  hot: {
    color: '#e3342f', ink: '#ffffff', shade: '#a81f1b', hand: 0,
    all: [tell('hot.1', 'shade'), tell('hot.2', 'unplug'), tell('hot.3', 'caseoff'), tell('hot.4', 'coolrest', { note: 'hot.4.note' })],
    checked: { iphone: { on: day, urls: [`${apple}en-us/118431`] }, google: { on: day, urls: [`${goog}android/answer/7664692`] }, samsung: { on: day, urls: [`${sam}uk/support/mobile-devices/stop-phone-heating-in-hot-weather`, `${sam}us/support/troubleshoot/TSG10013287`] } },
  },
  sleep: {
    color: '#1d1a52', ink: '#ffffff', shade: '#120f38', hand: 3,
    iphone: [...menu([['Display & Brightness', 'sun'], ['Auto-Lock', 'lock']], TIMES('Auto-Lock')), longer('Auto-Lock')],
    google: [...menu([['Display & touch', 'sun', '', 'text.g2.note'], ['Screen timeout', 'clock']], TIMES('Screen timeout')), longer('Screen timeout')],
    samsung: [...menu([['Display', 'sun'], ['Screen timeout', 'clock']], TIMES('Screen timeout')), longer('Screen timeout')],
    checked: seen(['guide/iphone/iph7117338a8/ios'], ['pixelphone/answer/6090612'], ['us/support/answer/ANS10002534']),
  },
  torch: {
    color: '#5a2742', ink: '#ffffff', shade: '#3d1529', hand: 1,
    iphone: [{ say: 'dark.i1', note: 'dark.i1.note', on: ['panel', { open: 0, tile: 'torch' }], do: 'pull', from: 'corner' }, { say: 'torch.2', on: ['panel', { tile: 'torch' }], do: 'row', at: 'tile', then: 'beam', y: 90 }],
    google: [{ say: 'dark.g1', on: ['panel', { open: 0, tile: 'torch' }], do: 'pull', from: 'top', twice: true }, { say: 'torch.2', note: 'torch.note', on: ['panel', { tile: 'torch' }], do: 'row', at: 'tile', then: 'beam', y: 90 }],
    samsung: [{ say: 'dark.s1', on: ['panel', { open: 0, tile: 'torch' }], do: 'pull', from: 'corner' }, { say: 'torch.2', note: 'torch.note', on: ['panel', { tile: 'torch' }], do: 'row', at: 'tile', then: 'beam', y: 90 }],
    checked: seen(['guide/iphone/iphf574afb44/ios'], ['android/answer/9083864'], ['us/support/answer/ANS10003351']),
  },
  ear: {
    color: '#ff9ec4', ink: '#3a0a20', shade: '#e8749f', hand: 0,
    iphone: [tell('ear.1', 'budsopen', { note: 'ear.1.note' }), ...menu([['Bluetooth', 'blue']], BUDS('Bluetooth')), pair('Bluetooth')],
    google: [tell('ear.1', 'budsopen', { note: 'ear.1.note' }), ...menu([['Connected devices', 'blue'], ['Pair new device', 'blue']], BUDS('Pair new device')), pair('Pair new device')],
    samsung: [tell('ear.1', 'budsopen', { note: 'ear.1.note' }), ...menu([['Connections', 'wifi'], ['Bluetooth', 'blue']], BUDS('Bluetooth')), pair('Bluetooth')],
    checked: seen(['guide/iphone/iph3c50f191/ios'], ['pixelphone/answer/2819579', 'android/answer/9417604'], ['us/support/troubleshoot/TSG10013267']),
  },
  language: {
    color: '#b7d84b', ink: '#1b2600', shade: '#8fb021', hand: 3,
    iphone: [...menu([['General', 'settings'], ['Language & Region', 'globe'], ['Add Language', 'globe']], OWN('Add Language')), own('Add Language')],
    google: [...menu([['System', 'settings'], ['Language & region', 'globe'], ['Preferred Language', 'globe'], ['Add a language', 'globe']], OWN('Add a language')), own('Add a language', 'language.g.note')],
    samsung: [...menu([['General management', 'settings'], ['Language', 'globe'], ['Add language', 'globe']], OWN('Add language')), own('Add language', 'language.s.note')],
    checked: seen(['guide/iphone/iphce20717a3/ios'], ['pixelphone/answer/12571227'], ['ae/support/mobile-devices/how-can-you-change-the-language-on-your-galaxy-phone']),
  },
  update: {
    color: '#19b5c9', ink: '#00252b', shade: '#0a8fa1', hand: 1,
    iphone: [...menu([['General', 'settings'], ['Software Update', 'down'], ['Download and Install', 'down', 'update.last', 'update.wait']])],
    google: [...menu([['System', 'settings', '', 'update.first'], ['Software updates', 'down']]), { say: 'update.g', note: 'update.wait', on: list('Software updates', row(' ', 'down', '#3aa655'), 1), do: 'row', at: 'row' }],
    samsung: [...menu([['Software update', 'down', '', 'update.first'], ['Download and install', 'down', 'update.last', 'update.s.note']])],
    checked: seen(['en-us/118575'], ['android/answer/7680439'], ['us/support/answer/ANS10002027', 'ca/support/mobile-devices/samsung-galaxy-device-appears-to-be-slow-or-unresponsive']),
  },
  block: {
    color: '#ff6b4a', ink: '#2a0a00', shade: '#d9482a', hand: 2,
    iphone: [{ say: 'block.open', on: ['home', { mark: 'phone' }], do: 'tap', at: 'app', to: ['calls', { title: 'Recents' }] }, { say: 'block.pick', on: ['calls', { title: 'Recents' }], do: 'tap', at: 'row', to: ['calls', { title: 'Block Caller', stage: 1 }] }, { say: 'block.last', w: 'Block Caller', on: ['calls', { title: 'Block Caller', stage: 1 }], do: 'row', at: 'block', y: 360 }],
    google: [{ say: 'block.open', note: 'block.g.note', on: ['home', { mark: 'phone' }], do: 'tap', at: 'app', to: ['calls', { title: 'Call history' }] }, { say: 'block.pick', on: ['calls', { title: 'Call history' }], do: 'tap', at: 'row', to: ['calls', { title: 'Block / report spam', stage: 1 }] }, { say: 'block.last', w: 'Block / report spam', on: ['calls', { title: 'Block / report spam', stage: 1 }], do: 'row', at: 'block', y: 360 }],
    samsung: [{ say: 'block.open', on: ['home', { mark: 'phone' }], do: 'tap', at: 'app', to: ['calls', { title: 'Recents' }] }, { say: 'block.pick', on: ['calls', { title: 'Recents' }], do: 'tap', at: 'row', to: ['calls', { title: 'Block', stage: 1 }] }, { say: 'block.last', w: 'Block', on: ['calls', { title: 'Block', stage: 1 }], do: 'row', at: 'block', y: 360 }],
    checked: seen(['en-us/111104'], ['phoneapp/answer/6325463'], ['us/support/answer/ANS10003438']),
  },
  // Lessons: the same pictures on every phone. end says where the last button leads.
  lost: {
    color: '#0e7c5a', ink: '#ffffff', shade: '#085a40', hand: 1, end: 'know', kinds: true,
    all: [tell('lost.1', 'ringit'), tell('lost.2', 'findmap', { w: { iphone: 'icloud.com/find', google: 'android.com/find', samsung: 'android.com/find' } }), tell('lost.3', 'locklost', { note: 'lost.3.note' }), tell('lost.4', 'simstop'), tell({ in: 'lost.in5', ae: 'lost.ae5' }, 'report')],
    checked: { iphone: { on: day, urls: [`${apple}en-us/101593`] }, google: { on: day, urls: [`${goog}android/answer/6160491`] }, in: { on: day, urls: ['https://sancharsaathi.gov.in/'] }, ae: { on: day, urls: ['https://tdra.gov.ae/en/consumer-tool-hub/topics/stolen-phone', 'https://www.dubaipolice.gov.ae/app/services/lost-and-found/report-lost-item'] } },
  },
  link: {
    color: '#ffb81c', ink: '#231200', shade: '#d99200', hand: 0, end: 'told', told: 'link.told',
    all: [tell('link.1', 'linkcomes'), tell('link.2', 'linkno'), tell('link.3', 'linkcheck'), tell('link.4', 'linkbin')],
    checked: { in: { on: day, urls: ['https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf'] }, ae: { on: day, urls: ['https://u.ae/en/information-and-services/justice-safety-and-the-law/cyber-safety-and-digital-security'] } },
  },
  details: {
    color: '#ff6b4a', ink: '#2a0a00', shade: '#d9482a', hand: 2, end: 'told',
    all: [tell('details.1', 'cardparts'), tell('details.2', 'secret'), tell('details.3', 'nophoto'), tell('details.4', 'bankapp')],
    checked: { in: { on: day, urls: ['https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf', 'https://rbikehtahai.rbi.org.in/rbi-cautions.html'] }, ae: { on: day, urls: ['https://fraud.gov.ae/'] } },
  },
  password: {
    color: '#6a45d8', ink: '#ffffff', shade: '#4a2aa8', hand: 3, end: 'know',
    all: [tell('password.1', 'threewords', { note: 'password.1.note' }), tell('password.2', 'joinwords'), tell('password.3', 'twodoors'), tell('password.4', 'savepass'), tell('password.5', 'isityou', { note: 'password.5.note' })],
    checked: { in: { on: day, urls: ['https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2022-0026&pageid=PUBVLNOTES02'] }, ae: { on: day, urls: ['https://csc.gov.ae/en/w/two-factor-authentication'] }, uk: { on: day, urls: ['https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/use-a-strong-and-separate-password-for-email'] } },
  },
  vpn: {
    color: '#5a2742', ink: '#ffffff', shade: '#3d1529', hand: 0, end: 'know',
    all: [tell('vpn.1', 'tunnel'), tell('vpn.2', 'watcher'), tell({ ae: 'vpn.ae3', in: 'vpn.in3', none: 'vpn.any3' }, 'lawful'), tell('vpn.4', 'waithome')],
    checked: { ae: { on: day, urls: ['https://tdra.gov.ae/en/About/tdra-sectors/information-and-digital-government/departments/policy-and-programs-department/internet-guidelines', 'https://www.uaelegislation.gov.ae/en/legislations/1526/download'] }, in: { on: '2026-12-25', urls: ['https://www.cert-in.org.in/PDF/FAQs_on_CyberSecurityDirections_May2022.pdf', 'https://jammu.nic.in/document/prohibition-on-the-use-of-virtual-private-network-vpn-applications-within-a-specified-two-02-kilometre-belt-form-the-international-border-towards-the-city-of-jammu-under-section-163-of-the-bharat'] }, sg: { on: day, urls: ['https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2024-011'] } },
  },
  email: {
    color: '#2c5be0', ink: '#ffffff', shade: '#1d3fa6', hand: 1, end: 'mail',
    all: [tell('email.1', 'mailbox'), tell('email.2', 'signup', { note: 'email.2.note' }), tell('email.3', 'myname'), tell('email.4', 'wayback'), tell('email.5', 'keepsafe')],
    checked: { google: { on: day, urls: [`${goog}accounts/answer/27441`] }, yahoo: { on: day, urls: ['https://help.yahoo.com/kb/SLN2056.html'] } },
  },
  ai: {
    color: '#ff8a1f', ink: '#2a1200', shade: '#d66a05', hand: 2, end: 'try',
    all: [tell('ai.1', 'askanswer'), tell('ai.2', 'anything'), tell('ai.3', 'showletter'), tell('ai.4', 'maybewrong'), tell('ai.5', 'freestart')],
    checked: { gemini: { on: day, urls: [`${goog}gemini/answer/14579631`, `${goog}gemini/answer/16279220`] } },
  },
  talk: {
    color: '#7a1450', ink: '#ffffff', shade: '#560b37', hand: 3, end: 'try',
    all: [tell('talk.1', 'findmic', { note: 'talk.1.note' }), tell('talk.2', 'allowmic'), tell('talk.3', 'speaking'), tell('talk.4', 'itanswers'), tell('talk.5', 'hangtalk')],
    checked: { gemini: { on: day, urls: [`${goog}gemini/answer/15274899`, `${goog}gemini/answer/14579026`] } },
  },
};
// The subjects, each with its own page of pictures, and the twelve pictures on the front page.
export const GROUPS = {
  see: ['text', 'dark', 'sleep', 'bigger', 'nightlight', 'darkmode', 'magnify', 'readme', 'talking', 'captions', 'rotate', 'wallpaper'],
  calls: ['ring', 'speaker', 'ringtone', 'novideo', 'quiet', 'alarm', 'contact', 'block', 'unknown', 'emergencycall', 'sosinfo'],
  fix: ['frozen', 'slow', 'battery', 'charge', 'hot', 'storage', 'update', 'wet', 'badapp', 'missing', 'clock', 'popups'],
  net: ['wifi', 'data', 'nosim', 'datause', 'hotspot', 'roaming', 'wificall', 'location', 'map_go', 'map_off'],
  apps: ['photosave', 'photosdel', 'photosback', 'sendphoto', 'screenshot', 'getapp', 'delapp', 'appupdate', 'download', 'yt_find', 'yt_caps'],
  day: ['torch', 'ear', 'language', 'keyboard', 'dictate', 'qr', 'translate', 'newphone', 'appquiet'],
  wa: ['wa_get', 'wa_call', 'wa_voice', 'wa_photo', 'wa_place', 'wa_block', 'wa_group', 'wa_delete', 'wa_move', 'wa_pin', 'wa_linked', 'wa_stolen'],
  safe: ['lost', 'details', 'password', 'vpn', 'setpin', 'finger', 'findset', 'spying', 'history'],
  scams: ['sc_money', 'scam', 'link', 'sc_voice', 'sc_arrest', 'sc_remote', 'sc_care', 'sc_job', 'sc_loan', 'sc_prize', 'sc_file', 'sc_sim', 'sc_photo', 'sc_shop', 'sc_invest', 'sc_dial', 'sc_hacked', 'sc_kids'],
  mail: ['email', 'gm_forgot', 'gm_junk', 'gm_attach', 'gm_full', 'gm_who', 'upi_pay', 'upi_wrong', 'digilocker', 'uaepass'],
  aiapps: ['ai', 'talk', 'ai_which', 'ai_real', 'ai_signin', 'ai_ask', 'ai_letter', 'ai_translate', 'ai_write', 'ai_health', 'ai_medicine', 'ai_cook', 'ai_english', 'ai_form', 'ai_cv', 'ai_complain', 'ai_school', 'ai_trip', 'ai_scam', 'ai_check', 'ai_camera', 'ai_picture', 'ai_scheme', 'ai_phone', 'ai_slow', 'ai_limit', 'ai_meta', 'ai_private', 'ai_delete', 'ai_train'],
};
export const TOP = ['ring', 'text', 'battery', 'wifi', 'storage', 'frozen', 'sc_money', 'scam', 'wa_photo', 'gm_forgot', 'lost', 'ai'];

// The answers in more.js, made into steps.
const PAINTS = [['#ffb81c', '#231200', '#d99200'], ['#2c5be0', '#ffffff', '#1d3fa6'], ['#ff6b4a', '#2a0a00', '#d9482a'], ['#0e7c5a', '#ffffff', '#085a40'], ['#ff9ec4', '#3a0a20', '#e8749f'], ['#6a45d8', '#ffffff', '#4a2aa8'], ['#b7d84b', '#1b2600', '#8fb021'], ['#7a1450', '#ffffff', '#560b37'], ['#19b5c9', '#00252b', '#0a8fa1'], ['#e3342f', '#ffffff', '#a81f1b'], ['#8fd0ff', '#06223a', '#5cabe2']];
const makers = { iphone: 'iOS 27', google: 'Android and Pixel help pages', samsung: 'One UI' };
// On the front page these stand beside older pictures of the same colour.
const ASIDE = { sc_money: 9, wa_photo: 2, gm_forgot: 4 };
// Pictures that touch, side by side or one above the other, never share a colour, at two, three, four or six in a row.
const APART = [1, 2, 3, 4, 6];
for (const ids of Object.values(GROUPS)) ids.forEach((id, i) => {
  const m = MORE[id]; if (!m) return;
  const near = APART.flatMap((n) => [ids[i - n], ids[i + n]]).map((x) => FIXES[x]?.color || PAINTS[ASIDE[x]]?.[0]);
  const free = PAINTS.map((_, k) => PAINTS[(k * 4 + i * 3) % PAINTS.length]).find((p) => !near.includes(p[0]));
  const [color, ink, shade] = PAINTS[ASIDE[id]] || free || PAINTS[i % PAINTS.length], { urls, android } = m;
  const steps = m.all ? { all: walk(m.all) } : { iphone: walk(m.iphone), google: walk(m.google || android), samsung: walk(m.samsung || android) };
  const checked = Array.isArray(urls) ? { official: { on: '2026-12-25', urls } } : Object.fromEntries(Object.entries(urls).map(([k, u]) => [k, { version: makers[k], on: '2026-12-25', urls: u }]));
  FIXES[id] = { color, ink, shade, hand: i % 4, end: m.end, only: m.only, ...steps, checked };
});
export const ASK = { color: '#0e7c5a', ink: '#ffffff', shade: '#085a40', hand: 1 };

// The words printed on the phone, only where the maker's own help page shows them in that language. A fix is drawn in a
// language only when every word on its screens is known; otherwise the phone in the picture is in English.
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
  in: { emergency: '112', report: '1930', zones: /Asia\/(Kolkata|Calcutta)/, store: { iphone: 'in' } },
  ae: { emergency: '999', report: '999', zones: /Asia\/(Dubai|Muscat)/, store: { iphone: 'ae' } },
};
// Where a free email address is made, on the makers' own pages.
export const MAIL = [{ name: 'Gmail', maker: 'Google', url: 'https://accounts.google.com/signup' }, { name: 'Yahoo Mail', maker: 'Yahoo', url: 'https://login.yahoo.com/account/create' }];
// Offered in both countries on the makers' own lists, 2026-12-21. Gemini leads on Android because it comes with many of the phones.
export const APPS = [
  { name: 'Gemini', maker: 'Google', play: 'com.google.android.apps.bard', ios: '6477489729' },
  { name: 'ChatGPT', maker: 'OpenAI', play: 'com.openai.chatgpt', ios: '6448311069' },
  { name: 'Claude', maker: 'Anthropic', play: 'com.anthropic.claude', ios: '6473753684' },
  { name: 'Copilot', maker: 'Microsoft', play: 'com.microsoft.copilot', ios: '6472538445' },
];
