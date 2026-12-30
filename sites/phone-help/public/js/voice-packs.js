// The listening packs: TinyASR's models (github.com/dkaraush/tinyasr, Apache 2.0), at one fixed commit. tools/voice-packs.mjs fetches
// them when the site is released, checks each against its sum here, and cuts it into pieces: Cloudflare takes files up to 25 MiB.
export const COMMIT = 'c2e03f26442ab2e4b9e14c3919a85eede2f86d84';
export const PIECE = 20_000_000;
// name: [bytes, sha256, the languages that use it]
export const PACKS = {
  'am': [36730123, '51a75b6df8bdc1b1d220015c5a9849499dfe63b8e1c59b7e9d4fa5777f6bb827', 'am'],
  'ar': [31288207, '5fe1ead077de58c3ad899b9ca8f25bf64797872ca8f8a380d41a8ed927e8cbb4', 'ar'],
  'be': [36771925, '550c75a2e67f7d9a8f9a294a30d174ea3d4e6823035ce7905581f034c406f744', 'be'],
  'bg-sr-hr-bs-sl-mk': [36792926, '633afa5ce0d5f8395bf340c40d74135e8c688e9039d7a29b2f3793ceb1fe55a9', 'bg sr hr bs sl mk'],
  'bn': [35834382, 'acf676cdf33b97072f83224a5af7af105f1a4d86d7e448b6a4afc5d387cba791', 'bn'],
  'el': [35845004, 'd3f8672c1908d2bcc34c92ee33b32ea89deea0c0e94559b923d5b4a7f3cc2361', 'el'],
  'en-es-it-pt': [32201841, '7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20', 'en es it pt'],
  'en-km': [30127841, '3c967ecf85208ef859f8610084df306b844f01a82f072aeda1413f960774d590', 'km'],
  'en-ru-uk': [33400935, '5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53', 'ru uk'],
  'fa': [35815700, 'aaec798b1752cac92070a21f76ade1eb5773d118990345006f92891978a81514', 'fa'],
  'fr-de': [32274593, 'bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226', 'fr de'],
  'gu-bn-pa-si-or-as': [38290793, '5199fb8981ed019731d7baa1b078043607814b9c10ee76f0ef741a4583d9c83d', 'gu pa si or as'],
  'he': [37799563, 'dcda824d137c690816796803af6dfccaab82beb3a1d9387e446803b12aa2d365', 'he'],
  'hi-mr-ur': [31845599, '5f537351717b1770462a9d5b5c073e02a8f861b7610afcf517f7b7127cff3840', 'hi mr ur'],
  'hu-fi-et': [37774766, '1a9748a89206e1dd0d34111d36e9c26e6ce81118da9258287601adcaaebca353', 'hu fi et'],
  'id-ms': [31307751, '6182c427226c7ac59e92690fb86cde8414eba8ecb41af1d048bfb19d0e552756', 'id ms'],
  'ja': [38764152, 'a45ae9ceefd835f445129186d305162ee40a2c7603b2c8bd762e4a51cbb303d7', 'ja'],
  'ka-hy': [36813389, '28977ea8f4dae34968e1bc8f717dc8c34773fdbad97e5991c4fa369e22e5d73b', 'ka hy'],
  'kk-ky': [37766871, '8cebf29c2f128fbbeed46a93681f47303dc80d0418a723671ba56fe2c2da1f06', 'kk ky'],
  'ko': [37771646, '90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0', 'ko'],
  'lt-lv': [36807639, '908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991', 'lt lv'],
  'mn': [36715471, '4ad0c074a4996f2e7de27a96504b5967fb53dc218b1c701c7c7b34d87f50f295', 'mn'],
  'my': [35838550, 'd0deec7b8c745e5f66424c3b98e745d300b0c5f881372a040216dfcbdffda7ce', 'my'],
  'nl-sv-no-da-is-af': [38278216, 'f3953e13b986071c11fc333ae6d9ca973fc0a67e9364fb5203e4ac7082e8d234', 'nl sv no da is af'],
  'pl-cs-sk': [31813790, '571550b959e5214de3d8426db75cf108eda63bb532795200c32f0838fbb91849', 'pl cs sk'],
  'ro-sq': [36809390, '3ded1e7a2330cf38ebabbf1521d90f91ab6f3c32fbf01be009910fc190546d91', 'ro sq'],
  'ta-te-kn-ml': [38749394, '650a602c38c3472f0edc7aed79419fa059dc1b8887dc2e49e2333503add04853', 'ta te kn ml'],
  'th-lo': [36804890, 'eb8454822468b5d6b84846cd51ad92b1714278d435cefb818f8b43de68916e5c', 'th lo'],
  'tr-az': [31313514, '84120b4649fa4d0d44888ef149d03cac9e4cdfd895d3dd17739f07cc63c85f67', 'tr az'],
  'uz': [34192850, '525696fb30a35ca5adb5615faec55553f451b9c2aa5401b33fa15bec2ae833b6', 'uz'],
  'vi': [36794081, '3181dd5e2382c447fb09e204b90dd43f5cf93d44dab32ee20bb2b162cee139bb', 'vi'],
  'zh': [37248441, '5c381dab6ed388ac485c957835e3fe0d67edaebf00c98163b0666dabab478eea', 'zh-Hans zh-Hant'],
};
// The program that runs a pack, in two builds (the first for newer browsers), and the part that finds speech among silence.
export const ENGINE = {
  'relaxed.wasm': ['web/tinyasr-relaxed.wasm', 881201, '02f5b68c069a71596817992adfdfeb1657e979b39fdb9463c48ecbef7acf1e1d'],
  'plain.wasm': ['web/tinyasr.wasm', 885977, 'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7'],
  'speech.bin': ['models/silero_vad.onnx.gz', 1936861, '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13'],
};
// What a pack calls a language, where that is not our own code.
export const CALLED = { no: 'no-Bokmål', uz: 'uz-Latn' };
const OF = Object.fromEntries(Object.entries(PACKS).flatMap(([name, [, , langs]]) => langs.split(' ').map((l) => [l, name])));
export const packOf = (lang) => OF[lang];
export const megabytes = (lang) => Math.round(PACKS[OF[lang]][0] / 1e6);
// A new sum gives new addresses, so a phone never mixes the pieces of two packs.
export const pieces = (name) => { const [bytes, sum] = PACKS[name]; return Array.from({ length: Math.ceil(bytes / PIECE) }, (_, i) => `${name}.${sum.slice(0, 8)}.${i + 1}.bin`); };
