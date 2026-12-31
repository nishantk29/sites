// Sorts a manual into a device type when its title says nothing ("Sony KDL-32S2000 user manual"). The evidence is the
// maker's own model-line code, read off the library itself: Sony KDL, KV, KDF and KE are televisions, Samsung SGH and
// SCH are phones, and so on. A code only appears here when nearly every model that starts with it is that sort of
// thing. Anything else stays in "Everything else": a manual left unsorted is better than one in the wrong place.
const TV = 'TVs and video', AUDIO = 'Audio and DJ', CAM = 'Cameras', KITCHEN = 'Kitchen and laundry', PHONE = 'Phones and tablets';
const PC = 'Computers and printers', AIR = 'Heating, cooling and cleaning';

// [brand, model pattern, type]. The pattern is read against the model in capitals with spaces, dots and dashes taken out.
// The first line that matches wins, so the narrow ones (air conditioners) come before the brand-wide rules below.
const LINES = [
  ['Sony', /^(KDL|KDF|KDS|KDE|KDP|KD|KV|KE|KF|KLV|KP|KPE|PVM|SLV|SLX|SLO|RDR|SDM|MDP|DVP|BDP|DVD)\d?/, TV],
  ['Sony', /^(VGN|VPC|SVE|VAIO|PCG)/, PC],
  ['Sony', /^(CECH|SCPH|CUH|CFI)/, 'Games consoles'],
  ['Sony', /^(MHC|HT|STR|CDP|CDX|ICF|CFD|LBT|MDR|DAV|TC|TA|XM|XR|WM|NW|NWZ|SRS|HCD|CMT|DHC|MZ|MDS|ZS)[A-Z]?\d?/, AUDIO],
  ['Sony', /^(CCD|DCR|HDR|HVR|DSC|NEX|ILCE|MVC|FDR|HXR|PMW|SSC|PJ\d)/, CAM],
  ['Samsung', /^(SGH|SCH|GT|SPH|SMT)\w*\d/, PHONE],
  ['Samsung', /^SM[ABEFGJMNPSTW]\d/, PHONE],
  ['Samsung', /^(BN68|UN|LN|PN|LE|LA|LT|HG|PS|PL|UE|QN|HL|SP|CL)\d{2}/, TV],
  ['Samsung', /^(LTA|LTN|LTM|LTP|LTF)\d/, TV],
  ['Samsung', /^(CS|CB|CK|CL)\d{2}/, TV],
  ['Samsung', /^\d{2}(T|N|M|Q|U|LS|HD|R|S)\d{2}/, TV],
  ['Samsung', /^(BD|DVD|SV|VR)\w*\d/, TV],
  // SyncMaster monitors and signage displays: 2243BWX, 460CXN-2, B2240MH, 570STFT
  ['Samsung', /^(?!\d{3,4}(MHZ|MM))\d{3,4}[A-Z]{2,4}\d?$/, TV],
  ['Samsung', /^B?X?\d{4}[A-Z]{1,2}X?$/, TV],
  ['Samsung', /^CE\d+K/, KITCHEN],
  ['Samsung', /^(CLP|CLX|ML|SCX|SF|SCX)\d/, PC],
  ['Samsung', /^(AS|AST|AMF|AMW|AMH|CH)\d/, AIR],
  ['Samsung', /^A\d{2,3}S?$/, PHONE],
  ['Samsung', /^(HT|HW|MM|MX|WAM)\w*\d/, AUDIO],
  ['Samsung', /^(VP|SMX|HMX|SCD)\w*\d/, CAM],
  ['Samsung', /^(AW|AQ|AR|AVM)\w*\d/, AIR],
  ['JVC', /^(AV|HR|LT|TM|HD)\d/, TV],
  ['JVC', /^(KD|KS|RX|UX|MX|CA|XL)\w*\d/, AUDIO],
  ['JVC', /^GR\w*\d/, CAM],
  ['Pioneer', /^(AVIC|DEH|DEX|DEQ|CDX|DNX|FH|MVH|KEH|SX|VSX|PD|PDR)\w*\d/, AUDIO],
  ['Pioneer', /^(CLD|LD|DV|DVL|PDP|KRP)\w*\d/, TV],
  // Amana also makes air conditioners and furnaces (AAC051SRA), so only its appliance lines count.
  ['Amana', /^(AGR|ASD|ABB|ADB|NTW|ARB|ARS|ARG|AFD|ARF|AER|ACR|ALW|AMV|ATW|ADW|AFF|AFI|ARI|ARU|ASU|ART|ATF|AUD)\w*\d/, KITCHEN],
  ['Whirlpool', /^(BHAC|BPAC|ACE|ACQ|AC[A-Z]\d|AD\d|AH\d)/, AIR],
  ['Frigidaire', /^(FFRA|FFRE|FFRH|FFTA|FFTH|FRA|FAC|FAH|FAD|FFAD|FFAP|FFAT|FFAC|FFAS|FHA)\w*\d/, AIR],
  ['Brother', /^(FAX|HL|MFC|DCP|QL|PT|INTELLIFAX)/, PC],
  ['Philips', /^\d{2}(PF|PT|PV|PW|PS|PFL|PFH|PFS)\d/, TV],
  ['LG', /^\d{2}(PA|PC|PX|PY|PQ|PM|PT|PZ|LA|LB|LC|LD|LE|LF|LH|LJ|LK|LM|LN|LS|LT|LV|LW|LX|LY|LU|LP)\w*\d/, TV],
  ['LG', /^LC\d{3}/, TV],
  ['LG', /^(LH|LHT|LAC|LPC)\w*\d/, AUDIO],
  ['LG', /^WD\d/, KITCHEN],
  ['Casio', /^(CTK|WK|LK|PX|CDP|AP|CT|MZ)\d/, AUDIO],
  ['Yamaha', /^(CLP|CVP|CP|CS|DGX|PSR|PSS|YPG|MOTIF|RX|HTR|YAS|YHT|NS|YST|YSP|MG|EMX)/, AUDIO],
  ['Kenwood', /^(DNX|DDX|KDC|KVT|KMM|KRC|KAC|DPX)/, AUDIO],
  ['Panasonic', /^(TH|TC|TX|PT|PV|NV)\w*\d/, TV],
  ['Panasonic', /^(VDR|SDR|HDC|HC)\w*\d/, CAM],
  ['Panasonic', /^(SC|SA|SL|SB|RX|RQ|RR)\w*\d/, AUDIO],
];

// Whole brands that make one sort of thing (every manual of theirs belongs to it).
export const BRAND_TYPES = {
  ...Object.fromEntries(['Hamilton Beach', 'KitchenAid', 'Frigidaire', 'Maytag', 'Whirlpool', 'Cuisinart', 'Breville'].map((b) => [b, KITCHEN])),
  ...Object.fromEntries(['Technics', 'JBL', 'Denon', 'Denon DJ', 'Marantz', 'Onkyo', 'Bose', 'Sennheiser', 'Behringer', 'Numark', 'Pioneer DJ'].map((b) => [b, AUDIO])),
  ...Object.fromEntries(['TP-Link', 'Netgear', 'Linksys', 'D-Link', 'Cisco', 'Belkin', 'Lexmark', 'Lenovo', 'Acer', 'ASUS', 'Dell', 'Xerox', 'Datamax', 'Brother'].map((b) => [b, PC])),
  ...Object.fromEntries(['Nokia', 'BlackBerry', 'HTC'].map((b) => [b, PHONE])),
  ...Object.fromEntries(['Nikon', 'Fujifilm', 'Kodak', 'Pentax', 'GoPro'].map((b) => [b, CAM])),
  ...Object.fromEntries(['Carrier', 'Lennox', 'Rheem', 'Honeywell', 'Bissell', 'Hoover', 'Shark', 'iRobot'].map((b) => [b, AIR])),
  ...Object.fromEntries(['Vizio', 'TCL'].map((b) => [b, TV])),
  Sega: 'Games consoles', Timex: 'Health, fitness and watches',
};

// Internet Archive subject words, for items that carry them. Several words may name different things: only a single
// clear answer counts.
const SUBJECTS = [
  [TV, /\b(televisions?|tvs?|monitors?|projectors?|vcrs?|dvd players?|blu-?ray)\b/i],
  [CAM, /\b(cameras?|camcorders?|lenses|lens)\b/i],
  [PHONE, /\b(mobile phones?|cell ?phones?|cellular|smartphones?|tablets?)\b/i],
  [PC, /\b(computers?|laptops?|printers?|scanners?|routers?|networking|modems?)\b/i],
  [AUDIO, /\b(audio|stereo|speakers?|headphones?|amplifiers?|receivers?|radios?|car (stereo|audio))\b/i],
  [KITCHEN, /\b(refrigerators?|dishwashers?|washing machines?|dryers?|ovens?|microwaves?|cookers?|ranges?|kitchen|laundry)\b/i],
  [AIR, /\b(air conditioners?|heaters?|vacuums?|humidifiers?|dehumidifiers?|purifiers?|thermostats?)\b/i],
];

const squash = (model) => String(model).toUpperCase().replace(/[\s.-]/g, '');

// Which kind of device inside the type (src/lib/kinds.js), from the same evidence. null when the type is known but
// the kind is not; those rows show under "Other" in their group.
const has = (list, brand) => list.includes(brand);
export function deviceFor(type, brand, model) {
  const m = squash(model);
  if (type === 'Power Tool') return 'power-tools';
  if (type === 'Lawn Mower') return 'lawn-garden';
  if (type === TV) return /^(SLV|SLX|SLO|RDR|MDP|DVP|BDP|DVD|HR|SV|VR|BD|CLD|LD|DV)/.test(m) ? 'video-players' : 'televisions';
  if (type === 'Games consoles') return 'consoles';
  if (type === CAM) return 'cameras';
  if (type === PHONE) return 'phones';
  if (type === 'Health, fitness and watches') return 'watches';
  if (type === PC) {
    if (has(['Brother', 'Lexmark', 'Xerox', 'Datamax', 'Epson'], brand) || /^(CLP|CLX|ML|SCX|SF)\d/.test(m)) return 'printers';
    return has(['TP-Link', 'Netgear', 'Linksys', 'D-Link', 'Cisco', 'Belkin'], brand) ? 'network' : 'computers';
  }
  if (type === AUDIO) {
    if (has(['Sennheiser', 'Behringer', 'Numark', 'Pioneer DJ', 'Denon DJ'], brand) || /^(MG|EMX)\d/.test(m)) return 'pro-audio';
    if (/^(CTK|WK|LK|PX|CDP|AP|CT|MZ\d|CLP|CVP|CP|DGX|PSR|PSS|YPG|MOTIF)\d?/.test(m) && has(['Casio', 'Yamaha'], brand)) return 'instruments';
    if (/^(CDX|XR|XM|DEH|DEX|DEQ|DNX|DDX|KDC|KVT|KMM|KRC|KAC|DPX|AVIC|FH|MVH|KEH|GT|GX)/.test(m) && (has(['Sony', 'Pioneer', 'Kenwood', 'JBL'], brand))) return 'car-audio';
    if (brand === 'Sony' && /^(WM|NW|NWZ|MZ|MDR|ICF|CFD|SRS)/.test(m)) return 'portable-audio';
    return 'home-audio';
  }
  if (type === KITCHEN) {
    if (has(['Hamilton Beach', 'Cuisinart', 'Breville'], brand)) return 'small-kitchen';
    if (/^\d?(ADG|ADP|DU|DW|MDB|KUD|KDR|GU|DP)\w*\d/.test(m)) return 'dishwashers';
    if (/^\d?(ED|ET|ER|EL|EB|ES|GR|GS|GC|GX|GB|RS|RF|RSH)\d/.test(m)) return 'refrigerators';
    if (/^(WD|WM|WT|WF|GHW|AWZ|AWT|AWM|MED|MHW|MVW|YWF)/.test(m)) return 'laundry';
    if (/^\d?(CE|MW|AMW|AKR|JMV|KEB|GFG|GJC|GLT|AGR|BFG|CEX)/.test(m)) return 'cooking';
    return 'kitchen-appliances';
  }
  if (type === AIR) return has(['Bissell', 'Hoover', 'Shark', 'iRobot', 'Dyson'], brand) ? 'vacuums' : 'air-conditioners';
  return null;
}

function typeOf({ brand, model, subjects = [] }) {
  const m = squash(model);
  for (const [b, re, type] of LINES) if (b === brand && re.test(m)) return type;
  if (BRAND_TYPES[brand]) return BRAND_TYPES[brand];
  const text = [].concat(subjects).join(' ; ');
  const found = new Set(SUBJECTS.filter(([, re]) => re.test(text)).map(([t]) => t));
  return found.size === 1 ? [...found][0] : null;
}

export const typeFromEvidence = (x) => typeOf(x);
// { type, device } or null.
export function classify(x) {
  const type = typeOf(x);
  return type ? { type, device: deviceFor(type, x.brand, x.model) } : null;
}
