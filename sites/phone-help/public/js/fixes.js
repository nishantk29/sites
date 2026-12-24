// Every fix, as data. A step names its words (lang/*.json), the screen it starts on, what the finger does, and the screen
// that follows. checked: where the maker says so, and for which version. scripts and tests read this too.
const S = { // the screens in use, by short name
  home: ['home', {}],
};
const row = (label, ic, color) => [label, ic, color];
const list = (title, r, at = 2, n = 6) => ['list', { title, rows: Array.from({ length: n }, (_, i) => (i === at ? r : null)) }];

const iSounds = (on, v = 0.08) => ['controls', { title: 'Sounds & Haptics', parts: [{ switch: 'Silent mode', on, icon: 'belloff' }, null, { slider: 'Ringtone', v, icon: 'bell' }] }];
const sModes = (pick) => ['controls', { title: 'Sounds and vibration', parts: [{ choice: [['Sound', 'sound'], ['Vibrate', 'buzz'], ['Mute', 'mute']], pick }] }];
const sVolume = ['controls', { title: 'Volume', parts: [{ slider: 'Ringtone', v: 0.06, icon: 'bell' }, null, null] }];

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
    color: '#7a1450', ink: '#ffffff', shade: '#560b37', hand: 0, lesson: true,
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
};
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
export const WORD_ICONS = { Settings: 'settings', 'Sounds & Haptics': 'sound', 'Sounds and vibration': 'sound', 'Silent mode': 'belloff', Ringtone: 'bell', Ring: 'bell', 'Ring volume': 'bell', Sound: 'sound', 'Display & touch': 'sun', Display: 'sun', Appearance: 'letters', 'Text Size': 'size', 'Display size and text': 'size', 'Font size and style': 'size' };

export const COUNTRIES = {
  in: { emergency: '112', report: '1930', zones: /Asia\/(Kolkata|Calcutta)/, store: { iphone: 'in' } },
  ae: { emergency: '999', report: '999', zones: /Asia\/(Dubai|Muscat)/, store: { iphone: 'ae' } },
};
// Offered in both countries on the makers' own lists, 2026-12-21. Gemini leads on Android because it comes with many of the phones.
export const APPS = [
  { name: 'Gemini', maker: 'Google', play: 'com.google.android.apps.bard', ios: '6477489729' },
  { name: 'ChatGPT', maker: 'OpenAI', play: 'com.openai.chatgpt', ios: '6448311069' },
  { name: 'Claude', maker: 'Anthropic', play: 'com.anthropic.claude', ios: '6473753684' },
  { name: 'Copilot', maker: 'Microsoft', play: 'com.microsoft.copilot', ios: '6472538445' },
];
