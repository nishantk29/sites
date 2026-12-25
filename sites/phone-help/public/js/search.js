// Finds the right help from everyday words, on the page itself: no server, nothing sent, nothing saved.
// A question is broken into words, short runs of letters and shared ideas, so misspellings, mixed languages and Hindi,
// Malayalam, Gujarati or Arabic typed in English letters all leave familiar pieces. Each piece has learned how strongly it
// points at each problem (data/search-*.json, made by search/train.mjs from thousands of example questions).

// Problems the search knows by name but has no pictures for. Naming them keeps "my screen is cracked" away from a wrong answer.
export const HIDDEN = ['danger', 'passcode', 'calls', 'whatsapp', 'printer', 'broken', 'camerabad', 'chat'];
const shows = (id) => !HIDDEN.includes(id);

export function normalise(s) {
  return String(s).normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640\u0a3c\u0a71\u0b3c\u0b01]/g, '').normalize('NFC').toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ß/g, 'ss').replace(/đ/g, 'd').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ى/g, 'ي').replace(/[ةہھ]/g, 'ه').replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

// Romanised words have no fixed spelling: nahi, nahin and nahee should meet.
const roman = (w) => (/^[a-z0-9]+$/.test(w)
  ? w.replace(/ph/g, 'f').replace(/w/g, 'v').replace(/ee|ii|y$/g, 'i').replace(/oo|uu/g, 'u').replace(/(.)\1+/g, '$1').replace(/z/g, 'j').replace(/([bcdgjkt])h/g, '$1').replace(/in$/, 'i')
  : w);

const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Khmer}\p{Script=Lao}\p{Script=Myanmar}]/u; // written without spaces

// Ideas shared by all the languages (data/concepts.json): "awaaz", "صوت" and "noise" all mean sound. A listed beginning is
// enough, because Hindi, Malayalam, Gujarati and Arabic words take endings.
let CONCEPTS = [], SYLLABLES = false, PREFIXES = false;
export function setConcepts(json, own = {}) { // own: a language's words for the same ideas, kept in its own search file
  SYLLABLES = !!own._syllables; // Vietnamese writes each syllable apart: a word is often two (man_hinh), the marks change the meaning, and short words of other languages only confuse
  PREFIXES = !!own._prefixes; // Swahili puts who, when and whom in front of the verb: ni-me-i-poteza, "I have lost it"
  CONCEPTS = Object.entries(json).map(([name, list]) => {
    const others = SYLLABLES || PREFIXES ? list.split(' ').filter((w) => w.length > 5).join(' ') : list;
    const all = [...new Set(`${others} ${own[name] || ''}`.split(' ').flatMap((w) => (w.includes('_') ? [plain(w.replace(/_/g, ' '))] : plain(w).split(' '))).filter(Boolean))];
    return { name, exact: new Set(all), starts: SYLLABLES ? [] : all.filter((w) => w.length >= 4 || (w.length >= 3 && !/^[a-z0-9]+$/.test(w)) || (w.length > 1 && /\p{Script=Hangul}/u.test(w))), inside: all.filter((w) => UNSPACED.test(w)), ends: own._joined ? all.filter((w) => w.length > 3) : [] }; // German joins words: Urlaubsbilder ends in Bilder
  });
}
const plain = (text) => normalise(text).split(' ').filter(Boolean).map(roman).join(' ');
const near = (a, b) => { // one letter wrong, missing or swapped
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
  return x - i < 1 && y - i < 1 || (x - i === 1 && y - i === 1 && a[i] === b[y] && a[x] === b[i]);
};
// What is left of a Swahili word when the little parts in front are taken off, one at a time.
const LITTLE = ['ni', 'na', 'li', 'le', 'me', 'ta', 'ki', 'ka', 'ku', 'tu', 'mu', 'va', 'vi', 'ji', 'ha', 'hu', 'si', 'ya', 'ja', 'pa', 'i', 'u', 'a', 'm']; // as roman() leaves them
const behind = (w, all = new Set([w])) => { for (const p of LITTLE) { const rest = w.slice(p.length); if (w.startsWith(p) && rest.length > 2 && !all.has(rest)) { all.add(rest); behind(rest, all); } } return [...all]; };
const conceptsIn = (w) => {
  if (PREFIXES) { const forms = behind(w); const hit = CONCEPTS.filter((c) => forms.some((x) => c.exact.has(x)) || c.starts.some((s) => w.startsWith(s) || (s.length > 4 && forms.some((x) => x.startsWith(s))))).map((c) => c.name); if (hit.length) return hit; }
  if (UNSPACED.test(w)) return CONCEPTS.filter((c) => c.inside.some((s) => w.includes(s)) || c.exact.has(w)).map((c) => c.name); // a whole sentence is one "word" here
  const bare = /^(ال|وال|بال)/.test(w) && w.length > 5 ? w.replace(/^(وال|بال|ال)/, '') : w;
  const hit = CONCEPTS.filter((c) => c.exact.has(w) || c.exact.has(bare) || c.starts.some((s) => w.startsWith(s) || bare.startsWith(s)) || c.ends.some((s) => w.endsWith(s))).map((c) => c.name);
  return hit.length || w.length < 5 ? hit : CONCEPTS.filter((c) => c.starts.some((s) => s.length > 4 && near(w, s))).map((c) => c.name);
};

const ideasIn = (words) => [...new Set((SYLLABLES ? [...words, ...words.slice(1).map((w, i) => `${words[i]} ${w}`)] : words).flatMap(conceptsIn))];

export function features(text) {
  const f = new Map();
  const add = (k, v) => f.set(k, (f.get(k) || 0) + v);
  const words = normalise(text).split(' ').filter(Boolean).map(roman);
  words.forEach((w, i) => {
    add(`w:${w}`, 1.4);
    if (i) add(`b:${words[i - 1]} ${w}`, 0.8);
    const p = `^${w}$`;
    for (const n of [3, 4]) for (let j = 0; j + n <= p.length; j++) add(p.slice(j, j + n), n === 3 ? 0.45 : 0.55);
    if (UNSPACED.test(w)) for (let j = 0; j + 2 <= w.length; j++) add(w.slice(j, j + 2), 1); // two letters are often a word here
  });
  if (SYLLABLES) for (const w of String(text).normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) if (normalise(w) !== w) add(`m:${w}`, 1.4); // with its marks, when they were typed
  const ideas = ideasIn(words).sort();
  ideas.forEach((c, i) => {
    add(`c:${c}`, c === 'not' ? W.not : W.idea);
    for (const d of ideas.slice(i + 1)) add(`c:${c}+${d}`, W.pair);
  });
  return f;
}
const W = { idea: 7, pair: 5, not: 1 };

// What was learned is kept in one file for each way of writing, so a phone loads only what a question needs. Latin letters and
// the shared ideas are always loaded: every language here is also typed that way.
export const SCRIPTS = { arab: /\p{Script=Arabic}/u, deva: /\p{Script=Devanagari}/u, mlym: /\p{Script=Malayalam}/u, gujr: /\p{Script=Gujarati}/u, beng: /\p{Script=Bengali}/u, taml: /\p{Script=Tamil}/u };
export const scriptOf = (piece) => (piece.startsWith('c:') ? 'latn' : Object.keys(SCRIPTS).find((k) => SCRIPTS[k].test(piece)) || 'latn');
export const scriptsIn = (text) => ['latn', ...Object.keys(SCRIPTS).filter((k) => SCRIPTS[k].test(text))];

// data/search-latn.json and the rest: the problems, and for each piece its rarity and the problems it points at, as
// "piece\trarity\tproblem weight …". Later files are added to the first.
export function loadIndex({ names, pieces }, { map } = { map: new Map() }) {
  for (const line of pieces.split('\n')) {
    const [piece, rarity, list] = line.split('\t');
    const n = list ? list.split(' ').map(Number) : [];
    map.set(piece, [rarity / 10, n.map((x, i) => (i % 2 ? x / 5 : x))]);
  }
  return { names, map };
}

// Every problem with how likely it is, from 0 to 1, best first. Empty when nothing in the question is familiar.
export function rank({ names, map }, text) {
  const sum = new Array(names.length).fill(0);
  let len = 0;
  for (const [k, v] of features(text)) {
    const [rarity, list] = map.get(k) || [];
    if (!rarity) continue;
    len += (v * rarity) ** 2;
    for (let i = 0; i < list.length; i += 2) sum[list[i]] += v * rarity * list[i + 1];
  }
  if (!len) return [];
  const e = sum.map((x) => Math.exp(x / Math.sqrt(len))), all = e.reduce((x, y) => x + y);
  return names.map((intent, i) => ({ intent, score: e[i] / all })).sort((x, y) => y.score - x.score);
}

// The page's own scores and the ones matched by meaning (src/meaning.js, live site only), counting the same.
export function blend(own, far) {
  const mine = Object.fromEntries(own.map((x) => [x.intent, x.score]));
  const both = Object.entries(far).map(([intent, s]) => ({ intent, score: Math.sqrt(((own.length ? mine[intent] : 1) + 1e-5) * (s + 1e-5)) }));
  const all = both.reduce((x, y) => x + y.score, 0);
  return both.map((x) => ({ ...x, score: x.score / all })).sort((x, y) => y.score - x.score);
}

// Someone who needs an ambulance or the police sees the number first. Two signs are needed (a person and an injury, or two
// emergency words), or one word that means nothing else, so "phone jammed, please help" stays a phone question.
const ALONE = /ambulan|suicid|आत्महत्या|एम्बुल|एंबुल|اسعاف|انتحر|നെഞ്ച|ആംബുല|ആത്മഹത്യ|એમ્બ્યુ|આપઘાત|magpakamatay|himatay|humihinga|sinasaktan|unconscious|not breathing|cant breathe|7ari2|is3af|theepid|തീ ?പിടി|current lag|करंट लग|शॉक लग|not waking|nasusunog|يتنفس|(^| )सांस|साँस|(^| )श्वास|શ્વાસ|ശ്വാസ|حريق|ايمبول|خودكش|خود كشي|بے هوش|بےهوش|بيهوش|سانس|اگ لگ گيي|مكان جل|گهر جل|كرنٹ لگ|سينے ميں درد|جينا نهيں|چور گهر|khudkush|khudkash|behosh ho|saans|jeena nahi|makan jal raha|অ্যাম্বুল|এম্বুল|আত্মহত্যা|অজ্ঞান|জ্ঞান নেই|জ্ঞান হার|শ্বাসকষ্ট|শ্বাস নি|শ্বাস বন্ধ|দমকল|বিদ্যুৎস্পৃষ্ট|আগুন লেগ|রক্ত বের|ছুরি নিয়ে|ডাকাত ঢুক|বুকে ব্যথা|embulen|attohotta|atmohotya|oggan|ogyan|shashkosto|domkol|agun lege|ஆம்புலன்|தற்கொலை|மூச்சு|மயங்கிட்ட|மயங்கி விழு|மயங்கிவிழு|சாகணும்|சாகப்போ|தீப்பிடி|தீ பிடி|தீ பிடு|நெஞ்சு வலி|ரத்தம் நிறைய|கத்தி காட்டி|tharkolai|moochu|mayangitt|mayangi vizh|saaganum|theepidi|theepudi|nenju vali/;
const GOES = /\b(fell|fall|falling|wont wake|kill|killing|hitting|beating|breaking in|broke in)\b|طاح|गिर गए|गिर गई|مغمي|પડી ગયા|വീണു|pumapasok|sinasaksak|मार रहा|मार डाल|મારે છે|مارتا|مار رها|مار رهے|مار ڈال|مارڈال|گر گيے|گر گيي|گر گيا|পড়ে গেছেন|পড়ে গিয়ে|মারধর|মারতে আস|মেরে ফেল|পেটাচ্ছে|খুন কর|விழுந்துட்ட|விழுந்துவிட்ட|அடிக்கிறா|அடிக்கறா|தாக்குறா|கொல்ல|குத்திட்டா|வெட்டிட்டா|maar dal|maarne ki dhamki|mardhor|petacche|vizhundhutt|vilunthutt|adikkiraa|kuthittaa/;
// The same two for the languages added later: words that alone mean a life in danger, then what is happening to someone.
const ALONE_MORE = [
  /desmay|inconsciente|no respira|no puede respirar|no puedo respirar|me quiero (matar|morir)|quiero (matarme|morirme)|quitarme la vida|incendio|(casa|cocina|ropa) se (esta quemando|quema|incendia)|se esta (quemando|incendiando) la (casa|cocina)|ahogando|dolor (fuerte )?(de|en el) pecho|entraron (ladrones|a robar)|me (quiere|va a) matar|sangra mucho|electrocut/, // es
  /evanoui|inconscient|(ne|n|plus) (respire|respirer)\b|respire (plus|pas)|arrive (pas|plus) a respirer|(veux|envie de) mourir|envie de vivre|en finir avec la vie|veux en finir|suicid|me tuer|incendie|(il y a|prend|pris) (le |du )?feu|au feu\b|etouffe|se noie|noyade|(mal|douleur) (a|dans) la poitrine|cambriol|saigne beaucoup|electrocut/, // fr
  /desmai|inconsciente|(nao|sem|parou de) (\w+ )?respira|quer(o|ia) morrer|(nao|sem) (quero |vontade de )(mais )?viver|suicid|me matar|incendio|pegando fogo|(tem|pegou) fogo|engasg|se afogando|afogou|dor (forte )?no peito|entrou ladrao|sangra(ndo)? muito|eletrocut|tomei choque/, // pt
  /救护车|自杀|(不想|活着没意思|不想再)活|想死|去死|杀我|杀了我|晕倒|昏倒|昏迷|没有?呼吸|不呼吸|不能呼吸|喘不[上过]气|噎住|呛住|着火|起火|失火|溺水|淹死|胸口?(很|好|非常)?[疼痛闷]|触电|被电到|流血不止|流了?很多血|大出血|有贼|小偷进|闯进/, // zh-Hans
  /pingsan|tidak sadarkan|(tidak|nggak|enggak|gak|ga|tak|sulit|susah|berhenti) (bisa )?(ber)?n[ae]pas|sesak n[ae]pas|bunuh (diri|saya|aku)|membunuh|(mau|ingin|pengen) mati saja|(tidak|nggak|gak|ga) (mau|ingin|pengen) hidup|(akhiri|mengakhiri) hidup|kebakaran|tersedak|(sakit|nyeri) (di )?dada|dada\b.*(sakit|nyeri|sesak)|kesetrum|tersengat listrik|perampok|(ada|kemasukan) maling|(ber)?darah (banyak|terus)|^(?!.*\b(hp|ponsel|handphone|baterai|layar|telefon|phone|bateri)\b).*(tenggelam|(saya|aku) (mau|ingin|pengen) mati)/, // id
  /bewusstlos|ohnmachtig|atmet (\w+ )?(nicht|kaum|schwer)|(kriegt?|bekomm\w*) (\w+ )?(keine|kaum|schlecht|wenig) luft|atemnot|(will|mochte) (\w+ )?sterben|(will|mochte|mag|kann) (nicht|nimmer) mehr leben|mich umbringen|umbringen|selbstmord|suizid|das leben (\w+ )?nehmen|(nehme|nehm) mir das leben|schlagt mich|\bes brennt\b(?!.*(licht|lampe|auge))|(haus|kuche|wohnung|auto|zimmer) brennt|feuer (in|im|bei)|erstick|verschluckt|^(?!.*\b(handy|telefon|smartphone|iphone|laptop)\b).*(ertrink|ertrunken)|(brust\w*|herz) (\w+ )?(schmerz|weh)|(schmerz\w*|stiche|druck) (\w+ )?(in|auf) (der|meiner) brust|brustschmerz|herzinfarkt|schlaganfall|einbrecher|blutet (stark|sehr|viel)|stromschlag/, // de
  /(nu|n|abia|greu|greutate|mai|nu mai|nu mai pot|nu pot|nu poate) (mai )?(pot |poate |putea |sa )*(respir\w*)|respir\w* (\w+ )?(greu|ciudat|slab|deloc)|(nu|n) (mai )?(am|are) (\w+ )?aer|(lipsa|fara) (de )?aer|sufoc|inec(a|at|ata|i) cu|s a inecat|^(?!.*\b(telefon\w*|mobil\w*|ecran\w*|baterie|bateria|aplicati\w*|televizor\w*|laptop\w*|calculator\w*|tableta|wifi|internet\w*|bluetooth|camera|lanterna|incarcator\w*|whatsapp|facebook|instagram|site\w*|casti\w*|imagin\w*|poz\w*|semnal\w*|apel\w*)\b).*\b(se ineaca|inecat|inecata)\b|^(?!.*\b(telefon\w*|mobil\w*|ecran\w*|baterie|bateria|aplicati\w*|televizor\w*|laptop\w*|calculator\w*|tableta|wifi|internet\w*|bluetooth|camera|lanterna|incarcator\w*|whatsapp|facebook|instagram|site\w*|casti\w*|imagin\w*|poz\w*|semnal\w*|apel\w*)\b).*(fara cunostinta|inconstient\w*)|lesin\w*|(vreau|vrea|as vrea|imi vine) sa (mor|moara|ma omor|se omoare)|(nu|n) (mai )?(vreau|vrea|am chef|are rost|merita) (\w+ )?sa (mai )?(traiesc|traiasca)|(nu|n) mai (vreau|vrea) (\w+ )?viata|sinucid\w*|sinucider\w*|(sa )?(imi|mi) (iau|pun capat|curm) (zilele|viata|vietii)|pun capat (vietii|zilelor)|ma omor\b|(ma|ne|o|il) (omoara|ucide)|sa (ma|ne|o|il) (omoare|ucida)|(arde|ard|a luat foc|ia foc|in flacari) (\w+ )?(casa|bucataria|apartamentul|masina|camera mea|blocul|garajul|perdeaua|perdelele|aragazul|tigaia|vecinii|podul)|(casa|bucataria|apartamentul|masina|blocul|garajul|perdeaua|aragazul|tigaia) (\w+ )?(arde|ia foc|a luat foc|e in flacari|in flacari)|\bincendiu|(e|este|avem) foc\b|foc (in|la) (casa|bucatarie|apartament|bloc|garaj|vecini)|pompier\w*|(miroase|miros) (\w+ )?(a |de )gaz|monoxid|(durere|dureri|ma doare|il doare|o doare|junghi\w*|apasare|presiune|strange) (\w+ )?(\w+ )?(piept\w*|inima)|(piept\w*|inima) (\w+ )?(\w+ )?(doare|strange|durere)|infarct|atac de cord|stop cardiac|accident vascular|\bavc\b|gura (\w+ )?stramba|(hot|hoti|spargator\w*) (\w+ )?in casa|(cineva|hotul|hotii|un hot|niste hoti|un om) (\w+ )?(\w+ )?(intrat|intra|sparge|sparg|spart) (\w+ )?(\w+ )?(casa|usa|geamul casei|peste noi|peste mine)|(sangereaza|sangerez) (\w+ )?(tare|mult|rau)|(nu|n) (se )?(mai )?(opreste|opresc) (\w+ )?sange\w*|sange\w* (\w+ )?(nu|n) (se )?(mai )?opre\w*|(curge|pierde|mult) (\w+ )?(\w+ )?sange|curentat\w*|electrocutat\w*|soc electric|otravi\w*|(inghitit|baut|inghite) (\w+ )?(\w+ )?(o moneda|moneda|baterie|baterii|bateria|clor|inalbitor|detergent|otrava|pastile|medicamente|un ban)|(prea multe|un pumn de|toate) (pastile\w*|medicamente\w*|somnifere\w*)|supradoz\w*|(chem\w*|sun\w* la|trimite\w*|nevoie de|vreau|veniti cu) (\w+ )?(\w+ )?(ambulant\w*|salvare\w*)|^(ambulanta|salvarea|ajutor ajutor|foc|incendiu|e urgenta|este o urgenta|urgenta)$|reactie alergica|calcat (\w+ )?(de )?(o )?masina|lovit de (o )?masina/, // ro
  /(ademt|ademen|adem) (\w+ )?(niet|nauwelijks|slecht|moeilijk)|(kan|kunnen|kon) (\w+ )?(niet|nauwelijks|bijna niet|slecht) (\w+ )?ademen|moeite met ademen|(krijg|krijgt|kreeg|heb|heeft) (\w+ )?(\w+ )?(geen|weinig|nauwelijks|bijna geen) (lucht|adem)|benauwd\w*|kortademig|stikt\b|stikken|gestikt|verslikt|^(?!.*\b(telefoon|mobiel|toestel|smartphone|iphone|samsung|scherm|beeld|batterij|accu|app|apps|tv|televisie|laptop|computer|tablet|wifi|internet|bluetooth|camera|lamp|zaklamp|oplader|whatsapp|facebook|instagram|website|site)\b).*bewusteloos|bewustzijn|flauwgevallen|flauw gevallen|valt flauw|buiten westen|(wil|wou|wilde) (\w+ )?(\w+ )?(dood\b|sterven)|(wil|hoef|hoeft|kan) (\w+ )?(niet|nooit) (meer |langer )?(meer |verder )?leven|zelfmoord|zelfdoding|suicid|(maak|maken|maakt) (\w+ )?(\w+ )?(er )?een eind(e)? aan (mijn|het|zijn|haar) leven|eind\w* aan mijn leven|leven beneem|van kant maken|(mij|me|mezelf|ons|haar|hem) (\w+ )?(vermoorden|doden|dood ?maken|iets aandoen)|(brand|vuur) (in|bij|op) (\w+ )?(huis|keuken|woning|kamer|slaapkamer|schuur|zolder|flat|kelder|garage|auto|trap|buren|balkon)|(huis|keuken|woning|kamer|auto|schuur|flat|gordijn|gordijnen|pan|zolder|bed) (\w+ )?(staat|staan) in (brand|de fik|vlammen)|(huis|keuken|woning|auto|pan|gordijn|gordijnen) brandt|brandweer(?!.*(app|bericht))|gaslucht|ruik (\w+ )?gas|koolmonoxide|(pijn|druk|steken|beklemming|beklemd) (\w+ )?(in|op) (\w+ )?(borst|borstkas|hartstreek|hart)\b|borst (\w+ )?(\w+ )?(pijn|zeer|drukt)|pijnlijke borst|hartaanval|hartinfarct|hartstilstand|beroerte|herseninfarct|hersenbloeding|(mond|gezicht) (\w+ )?(hangt )?scheef|inbreker|(iemand|man|vreemde|dief|dieven) (\w+ )?(breekt|breken|brak) (\w+ )?in\b(?! mijn (account|telefoon|whatsapp|mail))|(dief|dieven|inbrekers) in (\w+ )?huis|bloed\w* (\w+ )?(\w+ )?(stopt|stelpt|stelpen|stoppen|hevig|erg|veel)|(veel|heel veel) bloed|(stroomschok|stroomstoot|geelektrocuteerd|onder stroom)|^(?!.*\b(telefoon|mobiel|toestel|smartphone|iphone|samsung|scherm|beeld|batterij|accu|app|apps|tv|televisie|laptop|computer|tablet|wifi|internet|bluetooth|camera|lamp|zaklamp|oplader|whatsapp|facebook|instagram|website|site)\b).*(verdrink|verdronken)|vergiftig|(bleek|chloor|gif|batterij|muntje|munt|pillen|knoopbatterij|schoonmaakmiddel) (\w+ )?(ingeslikt|doorgeslikt|gedronken|geslikt)|(ingeslikt|doorgeslikt|opgedronken)|te veel (pillen|medicijnen|slaappillen|tabletten)|overdosis|(bel|bellen|stuur|nodig) (\w+ )?(\w+ )?(ambulance|ziekenwagen)|(ambulance|ziekenwagen) (\w+ )?(nodig|bellen|sturen|alsjeblieft)|^(ambulance|help help|brand|er is brand|noodgeval)$|allergische reactie|aangereden|^(?!.*(contact|instellen|drukken|knop|familie|gegevens|sturen|voor|sos\b)).*noodgeval\b|breekt iemand (\w+ )?in$|(iemand|man) (\w+ )?in te breken|er (\w+ )?een einde? aan (te )?maken/, // nl
  /(tidak|tak|x|dah tak|berhenti) (boleh |dapat )?(bernafas|bernapas)|(sesak|semput|susah|sukar|sulit) (nak )?(ber)?nafas|(tak|tidak) sedar(kan)? diri|pengsan|bunuh (diri|saya|aku)|(nak|mahu|cuba) (ter)?bunuh|^(?!.*\b(telefon|phone|fon|skrin|bateri|lampu|tv|laptop|wifi|hotspot|bluetooth|data|aplikasi|kamera|line)\b).*(\b(saya|aku) (dah )?(nak|mahu|ingin|rasa nak|rasa macam nak) mati\b|(tak|tidak|x) (nak|mahu|ingin) hidup)|(tamatkan|habiskan) (hidup|nyawa|riwayat)|^(?!.*\b(telefon|phone|fon|bateri|cas|charger|pengecas|komputer|laptop)\b).*(terbakar|kebakaran)|(rumah|dapur|bilik|kereta|gas) (\w+ )?(terbakar|berapi|meletup)|tercekik|(sakit|pedih|ketat|sempit) (sangat )?(di |dalam |kat |bahagian )?dada|dada\b.*(sakit|ketat|sempit|pedih|sesak)|(sakit|serangan) jantung|strok|angin ahmar|(kena|terkena) (renjatan|karan|kejutan elektrik|elektrik)|renjatan|perompak|penyamun|(kena|dirompak|disamun) (rompak|samun)|dirompak|disamun|(ada|dimasuki) (pencuri|orang) (\w+ )?(masuk |pecah |dalam |di dalam |di )+(rumah|masuk)|pencuri (\w+ )?(masuk|dalam|di dalam) (\w+ )?rumah|darah (\w+ )?(tak|tidak) (nak |mahu )?berhenti|berdarah (banyak|teruk|tak)|(telan|tertelan|minum|terminum) (\w+ )?(racun|syiling|duit syiling|bateri|peluntur|clorox|banyak ubat|semua ubat)|(makan|telan) (terlalu |terlebih )?banyak (sangat )?(ubat|pil)|terlebih (makan )?(ubat|dos)|\bsawan\b|^(?!.*\b(telefon|phone|fon|bateri|kamera|gambar|iklan|jam|airpods|earphone)\b).*\b(lemas|tenggelam)\b|(panggil|perlukan|nak|telefon|call) (ambulans|polis cepat|bomba)|dipatuk ular|kena patuk/, // ms
  /(викли\p{L}*|визва\p{L}*|треба|потрібна?|дзвоніть у) (\p{L}+ )?швидк(у|а)(?! (переклад|зарядк|порад))|знепритомн|непритомн|втра(ти|ча)\p{L}* свідом|без свідомості|не дихає|не дихаю|(важко|тяжко|нічим|не можу|не може) (\p{L}+ )?дихати|задиха(є|ю)|задуши|(хочу|хочеться|краще) (\p{L}+ )?(померти|вмерти|здохнути)|(не хочу|не хочеться|не хочеть?ся|набридло|нащо|немає сенсу) (\p{L}+ )?жити|покінчити (\p{L}+ )?(з|із) (собою|життям)|самогуб|(вбити|убити) себе|(вбю|убю) себе|(хоче|хочуть|погрожу\p{L}*) (мене )?(вбити|убити)|мене (\p{L}+ )?(вбють|убють|вбивають)|пожеж|(горить|загорі\p{L}*) (\p{L}+ )?(дім|будин|хат|кухн|квартир|машин|кімнат|плит)|(дім|будинок|хата|кухня|квартира|машина|кімната|плита) (горить|загорі|палає)|^(?!.*(телефон|смартфон|аифон|ноутбук|реклам|мобільн)).*(^| )(в|по)?(тоне|тону|топиться|топлюся)( |$)|вдави(вся|лася|лась)|подави(вся|лася|лась)|похлинув|похлинула|(біль|болить|болять|тисне|пече|стискає|коле) (\p{L}+ ){0,3}(груд|серц)|(груд|серц)\p{L}* (\p{L}+ )?(болить|болять|тисне|коле)|інфаркт|інсульт|судоми|судомами|судомить|кровотеч|кров (\p{L}+ )?(не зупиня|ллється|тече|хлище)|(вдарило|вдарив|бє|убило|вбило) (\p{L}+ )?(струм|током)|(^| )(струмом|током) (\p{L}+ )?(вдари|бє|убило|вбило)|(злоді|грабіжник)\p{L}* (\p{L}+ )?(в|у) (хаті|домі|будинку|квартирі)|(ламається|ломиться|лізе|вдирається|вломи\p{L}*) (\p{L}+ )?(в|до|у) (\p{L}+ )?(хат|квартир|будин|дім|дому)|передозув|(випи|проковтну|наковта|ковтну)\p{L}* (\p{L}+ )?(багато|забагато|всі|усі|цілу|пачку|упаковку|жменю|батареику|монету)|отруі(вся|лася|лась)/u, // uk
  /karetk|pogotowi[ea] (ratunkow|przyj)|(wezw\w+|zadzwon\w*|dzwon\w*) (po )?pogotowi|nieprzytomn|zemdl|omdl|stracil\w* przytomn|(nie|przestal\w*) (moze |moge )?oddycha|(nie moge|nie moze) (zlapac|wziac) (oddech|tchu|powietrz)|brak(uje)?( mi)? (tchu|powietrza)|dusz(e|a) sie|dusi sie|udusi|dlawi|zadlawi|zakrztusi|(utkn|stan)\w+ .*w gardle|samobojst|(chce|wole|chcialby\w*|chcialaby\w*) (sie zabic|umrzec|ze soba skonczyc|skonczyc ze soba)|(chce|chca|grozi\w*)( \w+)? (mnie|nas) zabi(c|je)|zabi(c|je|ja) (sie|mnie|nas|ja|go)\b|nie chc\w* (mi sie )?(juz |dluzej )?zyc|nie mam po co zyc|odebrac sobie zycie|skonczyc z zyciem|pozar|pali sie( \w+)? ?(dom|w |kuchni|mieszkani|blok|samochod|ubrani)|(dom|kuchnia|mieszkanie|garaz|samochod|firanka)( mi)?( sie)? (sie )?(pali|plonie|plona)|w ogniu|(^(?!.*(telefon|komork|laptop|smartfon|iphone)).*(tonie|topi sie|utonal|utonel))|(bol|boli|kluje|ucisk|gniecie|pieczenie)( \w+){0,3} (klat\w+|sercu?|mostk\w+)|(klatk\w+( piersiow\w+)?|serce)( \w+)? (boli|kluje|gniecie)|zawal|udar(u|em)?\b(?! slone)|krwawi|krwoto|krew (leci|sie leje|nie przestaje)|porazil\w* (mnie |go |ja )?prad|prad (go |ja |mnie )?porazil|zlodziej\w* (jest )?w (domu|mieszkaniu)|(ktos|wlamywacz|zlodziej)\w*( \w+)? (wlamuje sie|wlamal sie) do (domu|mieszkania|mnie do domu)|wlamywacz|przedawkow|(polkn\w+|wzi[ae]l\w*|zjad\w+|naly?ka\w+)( \w+)? (cale opakowanie|za duzo|garsc|duzo|baterie|monete) ?(lekow|tabletek|pigulek|proszkow)?(?!.*\b(danych|miejsca)\b)|zatrul\w* sie|truciz/, // pl
  /救護車|自殺|(不想|活著沒意思|不想再|不想要)活|想死|去死|殺我|殺了我|暈倒|昏倒|昏迷|昏過去|失去意識|沒有?(在)?呼吸|(不|不能|無法|停止)呼吸|喘不[上過]氣|噎[住到]|嗆[住到]|卡在喉嚨|喉嚨.*卡住|著火|起火|失火|火災|^(?!.*(手機|充電|電池|電話)).*燒起來|溺水|淹死|胸口?(很|好|非常)?[疼痛悶]|心臟(病發|很?痛|停)|心肌梗塞|中風|觸電|被電到|(流血|血流?)(不止|不停|止不住)|止不住血|流了?(很|好)多血|大出血|(有|遭)小偷(?!.*(手機|電話))|小偷(進|闖|跑進)|闖進|割腕|吞了?.*(安眠藥|整瓶藥|一堆藥)|吃了(整瓶|一堆|太多|一整罐).*藥|^(?!.*(手機|電話|電腦|平板|app|檔案|病毒|網站)).*中毒/, // zh-Hant
  /امبولانس|اورژانس|(خودكشي)|بي ?هوش|از هوش رفت|غش كرد|نفس(ش|م|شان)? ?(نمي|بالا نمي|بند|قطع|گير)|نمي ?توان\S* نفس|تنگي نفس|نفس تنگي|خفه (شد|مي شو|شو|ام)|(در|تو|توي) گلو\S* (گير|مانده)|گلو\S* (\S+ )?گير|(مي خواهم|مي خوام|دلم مي خواهد|كاش) (خودم را |خودمو )?(بميرم|بكشم)|خودم را (مي كشم|بكشم|خلاص)|نمي خو\S* (ديگر |ديگه )?(زنده|زندگي)|(زنده باشم|زندگي كنم) نمي خو|به زندگي\S* پايان|(مي خواهد|مي خواد) (مرا|منو|من را|ما را) بكشد?|اتش (گرفت|سوزي|زد)|اتيش (گرفت|سوزي)|(خانه|اشپزخانه|اتاق|لباس\S*)( ام| اش)? (دارد )?مي ?سوزد|سكته|(حمله|ايست) قلبي|قلبش (ايستاد|نمي زند)|(درد|فشار)( شديد)? (قفسه )?(ي )?سينه|سينه( ي)?( ام| اش|م|ش)?( \S+)? ?(درد|تير مي|مي گيرد)|خون\S* (زياد )?(بند نمي|زياد مي ?(رود|ايد))|خونريزي|برق (گرفت|گرفته|مرا گرفت)|(را|رو) برق گرفت|(دزد|يك نفر|كسي|غريبه)\S* (امده|وارد|توي|تو|ريخته|داخل) .*خانه|^(?!.*(گوشي|موبايل|تلفن|تماس|ايفون|سامسونگ|لپ تاپ)).*(غرق|دارد غرق)|(قرص|دارو) (زيادي|خيلي زياد|يك بسته|همه) .*خورد|(يك |يه )?(بسته|ورق|مشت) (قرص|دارو) (را )?خورد|مسموم/, // fa
  /หมดสติ|สลบ|เป็นลม|ไม่รู้สึกตัว|ไม่ยอมหายใจ|(ไม่|หยุด)หายใจ|หายใจ(ไม่|ลําบาก|ติดขัด)|อยากตาย|ฆ่า(ตัว|ฉัน|ผม|หนู|เรา|แม่|พ่อ|ลูก)|ไม่อยาก(มีชีวิต|อยู่(แล้ว|ต่อ|บนโลก)(?!.*กลุ่ม))|(ยาย|ตา|ย่า)(หก)?(ล้ม|ตกบันได|ไม่ตื่น)|(ทําร้าย|แทง|ยิง|บีบคอ)(ฉัน|ผม|หนู|เรา)|จบชีวิต|ผูกคอ|กรีดข้อมือ|ไฟ(ไหม้|ลุก|ช็อต|ช๊อต|ช้อต|ดูด)|สําลัก|ติดคอ|^(?!.*(มือถือ|โทรศัพท์|เครื่อง|ไอโฟน)).*จมน|(เจ็บ|แน่น|ปวด)(แน่น|ที่|ตรง)?(หน้า)?อก|หัวใจ(วาย|หยุด)|เส้นเลือด\S{0,8}(แตก|ตีบ)|เลือด(ไหล|ออก)|(โจร|ขโมย|คนร้าย|มีคน|คนแปลกหน้า)\S{0,6}(ขึ้น|เข้า|บุก|งัด)\S{0,4}บ้าน|กินยา\S{0,12}(เกินขนาด|ทั้งขวด|ทั้งแผง|หลายเม็ด|เยอะ)|กินยาพิษ|รถพยาบาล|กู้ภัย/, // th
  /svenut|svenendo|priv[oa] di sensi|incoscient|non (\w+ )?respir|(fatica|difficolta|riesc\w+) (a|ad|nel) respirare|manca il respiro|(voglio|vorrei|meglio) (\w+ )?morire|non (\w+ ){0,3}vivere|farla finita|suicid|uccider(mi|ci|si)|ammazzar(mi|ci|si)|togliermi la vita|(mi|ci) (vuole|vogliono) (uccidere|ammazzare)|incendio|(va|andando|andata|prende|preso|prendendo) (a )?fuoco|fuoco in (casa|cucina|camera|salotto)|in fiamme|soffoc|sta (annegando|affogando)|(dolor\w*|male|fitt\w|peso|oppressione) (\w+ )?(al|nel|sul) petto|infarto|\bictus\b|(ladr\w+|qualcuno|sconosciut\w) .*(in|dentro) casa|(perd\w+|esce) (\w+ )?sangue|sanguina|folgorat|preso la scossa|overdose|avvelenat|mi (sta )?picchia|(preso|ingoiat\w|inghiottit\w) (tante|troppe|molte|tutte le) (pillole|pastiglie|medicine)/, // it
  /без сознан|потеря\p{L}* сознан|сознание потеря|обморок|не дышит|не дышу|(трудно|тяжело|нечем|не могу|не может) (\p{L}+ )?дышать|задыха|(хочу|хочется|лучше) (\p{L}+ )?умереть|(не хочу|незачем|устала?|надоело) (\p{L}+ )?жить|покончить|самоубий|убить себя|убью себя|меня (\p{L}+ )?(убить|убьет|убивают)|пожар|(горит|загорел\p{L}*) (\p{L}+ )?(дом|кухн|квартир|машин|комнат|плита)|(дом|кухня|квартира|машина|комната|плита) (горит|загорел)|(дом|кухн|квартир)\p{L}* в огне|подавил(ся|ась)|поперхнул|(т|у)тонет|тонет|(боль|болит|давит|жжет|колет) (\p{L}+ )?(в )?(груд|сердц)|(груд|сердц)\p{L}* (\p{L}+ )?(болит|давит|жжет|колет)|плохо с сердцем|инфаркт|инсульт|грабят|вор(ы)? в (доме|квартире)|(сильно|много) (\p{L}+ )?кров|кровотечени|ударило током|током ударило/u, // de
  /救急車|自殺|死にたい|死んでしまいたい|^(?!.*(画面|写真|アプリ|スマホ)).*消えてしまいたい|(生き|いき)(て(い|ゆ)?(たくない|くのが(つら|辛))|るのが(つら|辛))|^(?!.*(ゲーム|アプリ|虫)).*(殺され|殺す|殺し)|^(?!.*(スマホ|携帯|휴대폰|핸드폰|스마트폰|폰|画面|アプリ)).*(息|呼吸)(を|が|も)?(して(い)?ない|して(い)?ません|しない|しません|でき(ない|ません)|止ま|苦し)|意識(が|を)?(ない|なくな|失)|気を失|気絶|心臓発作|脳卒中|(喉|のど)に.*(詰ま|つま)|窒息|溺れ|おぼれ|火事|(家|台所|部屋|服|車)(が|で|に)?(燃え|火が)|(胸|心臓)(が|は|の|を)?(.{0,8})(痛|苦し|締めつけ|しめつけ)|感電|(血|出血)(が|は)?(止まら|たくさん|いっぱい|大量)|泥棒(が|に)(い|入|家)|強盗/, // ja
  /bat tinh|\bcuu (toi|voi|em|con|mang)\b|\bngat (xiu|di)|^(?!.*(cuoc|mang|dien|ket noi|may)).*bi ngat\b|(khong|ngung|ngat|kho|het) (con |the )?tho( duoc)?\b(?!.*(mo|gia))|\btu (tu|sat|van)\b|^(?!.*\b(cham|nong|lag|mang|may|dien thoai)\b).*(muon|thich) (duoc )?chet\b|(chan|(khong|chang) (con )?(muon|thiet)( \w+)?) song( nua| tiep)?$|ket lieu|giet (toi|me|con|chet)|\b(nha|bep|phong|xe|quan ao)\b( \w+)? (dang |bi |bi boc |boc )?chay\b(?!.*(cham|nhanh|dien thoai|may|di|den|ve))|hoa hoan|dam chay|boc chay|chet duoi|duoi nuoc|bi (hoc|sac|nghen)\b|dau (\w+ )?(nguc|tim)|(nguc|tim) (\w+ )?dau|tuc nguc|dau tim|dot quy|dien giat|giat dien\b(?! thoai)|bi danh( dap)?$|cuu thuong|chay (rat )?(nhieu )?mau|mau chay|(trom|cuop) (vao|dot nhap|trong) nha|uong thuoc (sau|doc|ngu qua)/, // vi
  /imdat|bayildi|bayilmis|baygin|kendinden gecti|bilinci (kapali|yerinde degil|gitti)|nefes (al(a)?m(iyor|adi)|darligi)|nefesim? (kesil|daral)|^(?!.*oyun).*(kendimi|kendini|canima|beni) (oldur|kiy)|intihar|(olmek|olmeyi) isti|yasamak istem|yangin|^(?!.*(telefon|cihaz|ekran|sarj|isik|lamba|goz|fener)).*\b(ev|mutfak|oda|araba|bina|perde|elbise)\w* (\w+ )?yaniyor|alev aldi|tutustu|boguluyor|boguldu|bogazina|bogazinda|(gogs|gogus|kalb|kalp)\w* (\w+ )?(agri|sanci|sikis|aciyor)|kalp krizi|felc gecir|inme indi|(eve|evimize|iceri) (\w+ )?hirsiz|hirsiz (var|girdi)|cok kan|kan kaybed|kani dur|kanamasi|elektrik carp|cereyan carp|(zehir|hap) icti|zehirlen/, // tr
  /रुग्णवाहिका|अम्बुलन्स|अँब्युलन्स|ॲम्ब्युलन्स|बेशुद्ध|शुद्ध (हरप|नाही)|शुद्धीत नाही|आत्महत्या|जीव (द्याव|देणार|देत|संपव)|(माझ्यावर|आमच्यावर) (\S+ )?हल्ला|(जगायचे|जगावेसे|जगणे) (\S+ )?(नाही|नको)|जगण्यात (\S+ )?अर्थ|मर(ायचे|ावेसे) (आहे|वाट)|(^| )श्वास|दम लाग|गुदमर|घशात.*अडक|^(?!.*(फोन|मोबाइल|चार्जर|दिवा|लाइट|टॉर्च)).*(आग लाग|पेटल|पेट घेत|जळत आहे)|(घर|स्वयंपाकघर)\S* (\S+ )?(आग|पेट|जळ)|बुडत|बुडाल|छाती.*(दुख|दाब|कळ)|हृदयविकार|हार्ट ?अटॅक|पक्षाघात|शॉक (लाग|बस)|(रक्त|रक्तस्राव).*(थांबत नाही|खूप|वाहत)|खूप रक्त|विष (प्याय|घेत|खा)|(चोर|दरोडेखोर) (\S+ )?(घुस|शिर)|घरात (\S+ )?चोर|वाचवा वाचवा/, // mr
  /అంబులెన్స్|ఆంబులెన్స్|స్పృహ|ఆత్మహత్య|(చచ్చి|చని)పోవాల|చావాల|బతకాలని (\S+ )?(లేదు|అనిపించ)|బతకాలనిపించడం లేదు|ప్రాణం తీసుకో|(ఊపిరి|శ్వాస) (\S+ )?(ఆడ|అంద|తీసుకో|రావడం)|ఉక్కిరి|గొంతు\S* .*(ఇరుక్కు|అడ్డు)|^(?!.*(ఫోన్|మొబైల్|చార్జర్|లైటు|టార్చ్|బ్యాటరీ)).*(నిప్పు|మంటలు|తగలబడ|కాలిపోతో)|(ఇల్లు|ఇంట్లో|ఇంటి|వంటగది|వంటింట్లో) (\S+ )*(మంటలు|నిప్పు|తగలబడ|కాలిపో)|మునిగిపో|(ఛాతీ|ఛాతి|గుండె)\S* (\S+ )*(నొప్పి|పట్టేస)|గుండెపోటు|హార్ట్ ?(ఎ|అ)టాక్|పక్షవాతం|షాక్ (కొట్ట|తగిల)|రక్తం (\S+ )*(ఆగ|కారు|పోతో)|చాలా రక్తం|విషం|దొంగ(లు)? (\S+ )?(ఉన్నా|చొరబడ|వచ్చా|దూర)|చంపేస్తా|చంపుతా|కాపాడండి|రక్షించండి/, // te
  /\bamb(u|i)lensi\b|\b(ame|nime|ana)zimia\b|\b(ha|si)pumui\b|(hawezi|siwezi|shida ya|anashindwa|nashindwa|vigumu) kupumua|kujiua\b|\bnijiue\b|kujinyonga|(nataka|natamani|bora|afadhali) (nife|kufa)\b|sitaki (\w+ )?kuishi|(sina|hakuna) (hamu|sababu|haja) ya kuishi|\b(kuniua|ataniua|wataniua|ananiua)\b|^(?!.*\b(simu|betri|chaja|chaji|tochi|kompyuta)\b).*(\bmoto\b.* (jikoni|nyumba\w*|chumba\w*|ndani|umewaka|unawaka|mkubwa)|\bmoto (umeshika|umezuka|unateketeza)|\b(nyumba|jiko|duka|gari|chumba)\b (\w+ )?(\w+ungua|\w+teketea|\w+shika moto))|\b(ana|ame|na|nime)kabwa\b|\b(ame|nime)paliwa\b|(ame|nime)meza (sumu|sarafu|betri|kifungo|vidonge vingi)|\bsumu\b|\b(ana|ame|na|wana)zama\b|maumivu (\w+ )*(ya |kwenye )?(kifua|moyo)|\b(kifua|moyo)\b (\w+ )?\w*(uma|bana)\b|mshtuko wa moyo|kiharusi|damu (nyingi|inatoka|inavuja|hai\w+)|(tokwa|toka|vuja) damu|(pigwa|naswa) (na )?(umeme|shoti)|^(?!.*(akaunti|benki|whatsapp|facebook|simu)).*\b(mwizi|wezi|majambazi|jambazi)\b.* (ndani|nyumbani|\w+meingia|\w+mevamia)|\b\w+mevamiwa\b/, // sw
  /ಆ್ಯಂಬುಲೆನ್ಸ್|[ಆಅ]ಂಬ(್ಯು|ು|್ಯೂ)ಲೆನ್ಸ್|ಪ್ರಜ್ಞೆ|ಆತ್ಮಹತ್ಯೆ|(^| )(ಸಾಯ|ಸತ್ತು ?ಹೋಗ)(ಬೇಕ|ೋಣ|ಲು (ಇಷ್ಟ|ಬಯಸ))|ಬದುಕ(ಲು|ುವ|ಬೇಕ)\S* (\S+ )*(ಇಷ್ಟವಿಲ್ಲ|ಇಷ್ಟ ಇಲ್ಲ|ಆಸೆ ಇಲ್ಲ|ಆಸೆಯಿಲ್ಲ|ಅನಿಸ(ುತ್ತಿಲ್ಲ|ಲ್ಲ)|ಬೇಡ|ಮನಸ್ಸಿಲ್ಲ)|ಬದುಕು ಸಾಕಾ|ಪ್ರಾಣ (\S+ )?(ತೆಗೆದು|ಕಳೆದು)|ಉಸಿರಾಡ|ಉಸಿರಾಟ\S* (\S+ )?(ಇಲ್ಲ|ನಿಂತ|ಕಷ್ಟ|ತೊಂದರೆ)|ಉಸಿರು ?(ಗಟ್ಟ|(\S+ )?(ಕಟ್ಟ|ನಿಂತ|ಬರು))|ಗಂಟಲ\S* .*(ಸಿಕ್ಕಿ|ಸಿಲುಕ)|^(?!.*(ಫೋನ್|ಮೊಬೈಲ್|ಚಾರ್ಜರ್|ಲೈಟ್|ಟಾರ್ಚ್|ಬ್ಯಾಟರಿ)).*(ಬೆಂಕಿ|ಹೊತ್ತಿ ಉರಿ)|(ಮನೆ|ಅಡುಗೆಮನೆ|ಅಡುಗೆ ಮನೆ)\S* (\S+ )*(ಬೆಂಕಿ|ಹೊತ್ತಿ ಉರಿ)|^(?!.*(ಫೋನ್|ಮೊಬೈಲ್)).*ಮುಳುಗ|(ಎದೆ|ಹೃದಯ)\S* (\S+ )*(ನೋವು|ನೋಯ|ಬಿಗಿ)|ಹೃದಯಾಘಾತ|ಹಾರ್ಟ್ ?ಅಟ್ಯಾಕ್|ಪಾರ್ಶ್ವವಾಯು|ಲಕ್ವ|(ಶಾಕ್|ಕರೆಂಟ್) (\S+ )?(ಹೊಡೆ|ತಗುಲ)|ರಕ್ತ (\S+ )*(ನಿಲ್ಲ|ಸೋರ|ಹರಿ|ಸುರಿ|ಬರು)|ತುಂಬಾ ರಕ್ತ|(^| )ವಿಷ( |$)|ಕಳ್ಳ(ರು)? (\S+ )?(ಇದ್ದಾ|ನುಗ್ಗಿ|ಬಂದಿದ್ದಾ|ಹೊಕ್ಕ)|ಕೊಲ್ಲುತ್ತೇ|ಕೊಂದು ?(ಹಾಕ|ಬಿಡ)|ಸಾಯಿಸುತ್ತೇ|(^|ನನ್ನನ್ನು |ನಮ್ಮನ್ನು |ಯಾರಾದರೂ )(ಕಾಪಾಡಿ|ರಕ್ಷಿಸಿ)/, // kn
  /ਐਂ?ਬੂਲੈਂਸ|ਐਂ?ਬੁਲੈਂਸ|ਬੇਹੋਸ|ਖੁਦਕੁਸੀ|ਆਤਮ ?ਹਤਿਆ|(^| )ਮਰ(ਨਾ| ਜਾਣਾ|ਨ ਨੂੰ) (\S+ )?(ਚਾਹੁੰ|ਜੀ |ਦਿਲ )|ਮਰ ਜਾਵਾਂ|(ਜਿਉਣ|ਜਿਊਣ|ਜੀਣ|ਜੀਉਣ|ਜਿਉਂਣ)\S* (\S+ )*(ਨਹੀਂ|ਨਈ|ਨਹੀ|ਕੀ ਫਾਇਦਾ)|(^| )(ਆਪਣੀ )?ਜਾਨ (ਦੇਣੀ|ਲੈਣੀ|ਦੇ ਦਿ|ਦੇ ਦੇ)|(^| )ਸਾਹ (\S+ )*(ਨਹੀਂ|ਨਹੀ|ਰੁਕ|ਔਖਾ|ਘੁਟ|ਤਕਲੀਫ|ਬੰਦ)|(^| )ਦਮ ਘੁਟ|(^| )(ਗਲੇ (ਵਿਚ|ਚ) (\S+ )*(ਫਸ|ਅਟਕ)|ਗਲ (ਵਿਚ|ਚ) (\S+ )*ਫਸ)|^(?!.*(ਫੋਨ|ਮੋਬਾ|ਚਾਰਜਰ|ਲਾਈਟ|ਟਾਰਚ|ਬੈਟਰੀ)).*(^| )ਅਗ (\S+ )?ਲਗ|(ਘਰ|ਰਸੋਈ|ਕਮਰ)\S* (\S+ )*ਅਗ ਲਗ|^(?!.*(ਫੋਨ|ਮੋਬਾ)).*(^| )ਡੁਬ (ਗ|ਰਿ|ਰਹ|ਜਾ)|(ਛਾਤੀ|ਸੀਨੇ|(^| )ਦਿਲ)\S* (\S+ )*(ਦਰਦ|ਦੁਖ|ਪੀੜ|ਜਕੜ)|ਦਿਲ ਦਾ ਦੌਰਾ|ਹਾਰਟ ?ਅਟੈਕ|ਅਧਰੰਗ|ਲਕਵਾ|(ਕਰੰਟ|ਬਿਜਲੀ ਦਾ ਝਟਕਾ) (\S+ )?(ਲਗ|ਪੈ|ਵਜ)|(^| )ਖੂਨ (\S+ )*(ਨਹੀਂ ਰੁਕ|ਰੁਕ ਨਹੀਂ|ਵਗ|ਵਹਿ|ਨਿਕਲ)|ਬਹੁਤ ਖੂਨ|(^| )ਜਹਿਰ|(ਬਹੁਤ|ਸਾਰੀਆਂ|ਨੀਂਦ ਦੀਆਂ) (\S+ )*ਗੋਲੀਆਂ (\S+ )?ਖਾ |(^| )(ਚੋਰ|ਡਾਕੂ|ਲੁਟੇਰੇ|ਲੁਟੇਰਾ) (\S+ )*(ਵੜ|ਆ ਗਏ|ਆ ਗਿਆ|ਅੰਦਰ)|(^| )ਮਾਰ (ਦੇਵੇ|ਦੇਊ|ਦੇਣਗੇ|ਦੇਗਾ|ਮੁਕਾ)|ਮੈਨੂੰ (\S+ )?(ਕੁਟ|ਮਾਰਦਾ|ਮਾਰ ਰਿਹਾ)|^ਬਚਾਓ( ਬਚਾਓ)*$|(ਮੈਨੂੰ|ਸਾਨੂੰ|ਕੋਈ) ਬਚਾਓ/, // pa, without the doubling mark and the dot, as normalise() leaves it
  /ଆମ୍ବୁଲା?େ?ନ୍ସ|ଏମ୍ବୁଲା?େ?ନ୍ସ|ବେହୋସ|ଆତ୍ମ ?ହତ୍ୟା|(^| )ମରି ?(ବାକୁ (\S+ )?(ଚାହ|ଇଚ୍ଛା|ମନ)|ଯିବି|ଯାଉଛି)|ବଞ୍ଚିବାକୁ (\S+ )*(ନାହି|ଚାହୁନ|ଚାହେନ|ହେଉନ)|ବଞ୍ଚି (\S+ )*(ଲାଭ ନାହି|କଣ ହେବ)|(^| )ଜୀବନ (ହାରି|ଶେଷ କରି|ଦେଇଦେବି)|(^| )ନିଃ? ?ଶ୍[ୱଵବ]ାସ (\S+ )*(ନାହି|ନେଉନ|ହେଉନ|ନେଇ ?ପାରୁନ|ବନ୍ଦ|କଷ୍ଟ|ଅଟକ|ରୁନ୍ଧ)|(^| )ଦମ (\S+ )?(ବନ୍ଦ|ରୁନ୍ଧ|ଅଟକ)|(ଗଳା|ତଣ୍ଟି)ରେ (\S+ )*(ଅଟକ|ଲାଗିଗ)|^(?!.*(ଫୋନ|ମୋବାଇଲ|ଚାର୍ଜର|ଲାଇଟ|ଟର୍ଚ୍ଚ|ବ୍ୟାଟେରୀ)).*(^| )ନିଆ (\S+ )?ଲାଗ|(ଘର|ରୋଷେଇ)\S* (\S+ )*ନିଆ (\S+ )?ଲାଗ|^(?!.*(ଫୋନ|ମୋବା)).*(^| )ବୁଡି ?(ଯାଉ|ଗଲ|ଯାଇ)|(ଛାତି|(^| )ବୁକୁ|ହୃଦୟ)\S* (\S+ )*(ଯନ୍ତ୍ରଣା|କଷ୍ଟ|ବିନ୍ଧ|ବଥା|ଚାପି)|ହାର୍ଟ ?ଆ?ଟାକ|ହୃଦଘାତ|ପକ୍ଷାଘାତ|କରେଣ୍ଟ (\S+ )?(ଲାଗି|ମାରି)|(^| )ରକ୍ତ (\S+ )*(ବନ୍ଦ ହେଉନ|ବହୁଛି|ବୋହୁ|ବାହାରୁ|ବାହାରି)|ବହୁତ ରକ୍ତ|(^| )ବିଷ (ଖା|ପି)|(ବହୁତ|ସବୁ|ନିଦ) (\S+ )*(ବଟିକା|ଔଷଧ) (\S+ )?ଖାଇ ?(ଦେ|ଗଲ|ଲ|ଛ)|(^| )(ଚୋର|ଡକାୟତ)\S* (\S+ )*ପଶି|ମାରି ?ଦେବ|(ମୋତେ|ମତେ) (\S+ )?(ମାରୁଛ|ପିଟୁଛ)|^ବଞ୍ଚାଅ( ବଞ୍ଚାଅ)*$|(ମୋତେ|ମତେ|ଆମକୁ|କେହି) ବଞ୍ଚାଅ/, // or, without the dot and the nasal sign, as normalise() leaves it
  /구급차|앰뷸런스|응급실|자살|(^| )(죽고 ?싶|죽어 ?버리고 ?싶|죽을래|죽는 게 나)|(살고 ?싶지 ?않|살기 ?싫|사는 게 (싫|지겨|의미))|목숨을? ?끊|^(?!.*(게임|벌레)).*(죽이겠|죽인다|죽이려|죽일 ?거)|^(?!.*(폰|화면|앱)).*(^| )(숨을?|호흡을?|숨이) ?(안|못|멈|막|쉬지|차서)|숨쉬기|의식을? ?(이 )?(없|잃)|기절|정신을? ?잃|심장 ?마비|뇌졸중|목에 .*걸렸|질식|(물에|바다에|강에) ?빠졌는데 (사람|아이)|(아이|아기|애|사람|아들|딸|손자|손녀)\S* (\S+ )?(물에|수영장에|바다에) ?빠졌|익사|화재|불이? ?났|불이 ?붙|불타|^(?!.*(폰|화면|버튼)).*(가슴|심장)\S* (\S+ )*(아프|아파|아픈|통증|조이|조여|답답)|감전|피가? (\S+ )?(안 ?멈|멈추지|많이|철철|계속)|도둑이? ?(들|집)|강도|(누가|누군가|모르는 사람이|낯선 사람이) (\S+ )?(집에|집 안에|우리 집에|문을) (\S+ )?(들어|부수)|독을? ?(마셨|먹었)|농약|(약을|수면제를?) (\S+ )?(많이|한꺼번에|다) (먹었|삼켰)/, // ko
], GOES_MORE = [
  /\bse cayo\b(?!.*(agua|llamada|celular|cellulare|smartphone|telefono|portable|telefone|internet|wifi))|no despierta|convulsion|\bpegando\b/, // es
  /est tombee?\b(?!.*(eau|appel|portable|telephone|internet|wifi))|se reveille (pas|plus)|convulsion|\bfrappe\b/, // fr
  /\bcaiu\b(?!.*(agua|ligacao|celular|telefone|internet|wifi|vaso|golpe))|nao acorda|convuls|\bbatendo\b/, // pt
  /摔倒|跌倒|倒在地|叫不醒|抽搐|打我|打人|发疯/, // zh-Hans
  /^(?!.*\b(telefon|phone|fon|line)\b).*\bjatuh\b(?!.*(air|hp|ponsel|telepon|internet|wifi|toilet))|(tidak|nggak|gak|ga) (mau |bisa )?bangun|kejang|dipukul|memukul/, // id
  /umgekippt|umgefallen|gesturzt|zusammengebrochen|(liegt|lag) (\w+ )?(am|auf dem) boden|^(?!.*(handy|telefon|smartphone|iphone|bildschirm|display|app\b|tablet)).*reagiert (nicht|nicht mehr)$|wacht nicht (mehr )?auf|krampf|schlagt sie|verprugelt/, // de
  /^(?!.*\b(telefon\w*|mobil\w*|ecran\w*|baterie|bateria|aplicati\w*|televizor\w*|laptop\w*|calculator\w*|tableta|wifi|internet\w*|bluetooth|camera|lanterna|incarcator\w*|whatsapp|facebook|instagram|site\w*|casti\w*|imagin\w*|poz\w*|semnal\w*|apel\w*)\b).*(\bcazut\b|(zace|e|este|sta) (\w+ )?(pe jos|pe podea\w*|pe pamant)|prabusit|(nu|n) (se )?(mai )?(trezeste|misca|raspunde)\b)|(bate|lovit|loveste|stranguleaza|injunghiat|ameninta cu cutit\w*)\b.*\b(ma|m|pe mine|copil\w*|mama|sora|sotia)\b|\b(ma|m a|ne|o) (bate|loveste|batut|stranguleaza|injunghiat)\b|\bcutit\b|pistol|convulsi\w*|epilep\w*|(varsa|vomita|scuipa) sange/, // ro
  /^(?!.*\b(telefoon|mobiel|toestel|smartphone|iphone|samsung|scherm|beeld|batterij|accu|app|apps|tv|televisie|laptop|computer|tablet|wifi|internet|bluetooth|camera|lamp|zaklamp|oplader|whatsapp|facebook|instagram|website|site)\b).*(gevallen|ligt (\w+ )?(\w+ )?op de \w*(grond|vloer|tegels|trap)\b|omgevallen|in elkaar gezakt|ingestort|wordt (\w+ )?niet (\w+ )?wakker|niet wakker te krijgen|(reageert|beweegt) (\w+ )?niet)|(slaat|sloeg|schopt|wurgt|mishandelt|steekt|bedreigt) (\w+ )?(mij|me|haar|hem|ons|mijn|de kinderen)\b(?!.*(foto|foto s|filmpje|video))|\b(mes|pistool|geweer)\b|stuip|epilep|geslagen door|neergestoken|braakt bloed|spuugt bloed/, // nl
  /^(?!.*\b(telefon|phone|fon|hp|air|tandas|kolam|internet|wifi|line)\b).*(\b(ter)?jatuh\b|rebah|tumbang)|(tak|tidak|x) (nak |mahu |boleh |dapat )?(bangun|sedar)|(kena|di)(pukul| pukul|belasah| belasah|tikam| tikam)|\b(pukul|belasah|cekik|tikam) (saya|aku|mak|ibu|anak)|\b(pisau|parang)\b|kejang|muntah darah/, // ms
  /^(?!.*(телефон|смартфон|аифон|екран|мобільн|скло|інтернет|звязок)).*(^| )(в|у)па(в|ла|ло)( |$)|не прокидається|не можу? розбудити|не може (встати|підвестися)|епілепс|(^| )(бє|бють|побив|побила|душить|ріже) (мене|маму|дитину|ii)|(^| )(мене|маму|дитину) (бє|бють|побив|душить)|(^| )(ніж|ножем)( |$)|(^| )лежить на (підлозі|землі)|^(?!.*(телефон|екран|додат|програм|смартфон|аифон)).*не реагує$/u, // uk
  /(przewrocil\w*|upad(l|la|lo)|spad(l|la|lo)) ?(sie|ze schod\w*|z \w+)?(?!.*(telefon|komork|smartfon|iphone|ekran|szybk|wod|zasieg|internet|cen))|nie (moze |daje )?(sie )?(wstac|obudzic|rusza sie|budzi sie)|(lezy|lezal\w*) na (podlodze|ziemi)|drgawk|padaczk|atak padaczki|\b(bije|bija|pobil\w*|katuje|dusi) (mnie|mame|dziecko|zone|ja|go)|\b(mnie|mame|dziecko|zone|ja|go) (bije|bija|pobil\w*|katuje|dusi)\b|\bnoz(em)?\b|atakuje/, // pl
  /(?:摔|跌|昏)倒|倒在地|叫不醒|抽搐|打我(?!.*(電話|手機))|打人|發瘋|(從|在)(樓梯|浴室|陽台|屋頂).*(摔|跌|掉)|爬不起來|癲癇|家暴|拿刀/, // zh-Hant
  /(افتاد|زمين خورد|پرت شد)(?!.*(گوشي|موبايل|تلفن|تماس|ايفون|سامسونگ|لپ تاپ|اب|صفحه|شيشه|عكس))|بيدار نمي شو|تكان نمي خور|بلند نمي شو|تشنج|(كتك|چاقو|حمله كرد|مرا مي ?زند|منو مي ?زن)(?!.*(زنگ|حرف|پيام|تلفن|تماس|داد|جواب))/, // fa
  /(ตกบันได|ล้ม|ตกจาก|ตกตึก)(?!.*(มือถือ|โทรศัพท์|เครื่อง))|ไม่ตื่น|ปลุกไม่|ลุกไม่|ไม่ขยับ|^(?!.*(มือถือ|เกม|เครื่อง|จอ)).*ชัก(กระตุก|เกร็ง|อยู่|แล้ว|$)|ตบตี|ทุบตี|ซ้อม(ฉัน|เมีย|แม่|ลูก)|(ตี|ต่อย|เตะ|แทง|ยิง|ทําร้าย)(ฉัน|ผม|หนู|แม่|พ่อ|ลูก|เมีย|กัน)|ใช้มีด|ถือมีด/, // th
  /\be cadut[oa]\b(?!.*(acqua|chiamata|linea|telefono|cellulare|smartphone|iphone|internet|wifi|water|lavandino|schermo))|non si (sveglia|rialza|muove)|convulsion|\bpicchia|per terra/, // it
  /\p{L}*упал[аи]?(?!\p{L})(?!.*(вод|звон|телефон|интернет|сеть|экран))|не просыпается|судорог|избива|бьет|(^| )лежит на полу|^(?!.*(телефон|экран|приложени|дисплей|смартфон|а[ий]фон)).*не (реагирует|отвечает)$/u, // de
  /倒れ|転ん(で|だ).*(動か|起き)|(階段|ベランダ|屋根|窓|はしご)から落ち|転落|起きない|目を覚まさ|けいれん|殴ら|殴る|殴って|暴力|刺され|襲われ/, // ja
  /(\b(nga|xiu|guc)|\b(bi|bo|me|ba|ong|con|chong|vo) te|\bte (cau|nga|nang|o nha|xuong|trong|liet))\b(?!.*(nuoc|dien thoai|man hinh))|khong (\w+ )?(tinh|day)( day)?( duoc)?$|co giat|\bdanh (dap|toi|con|vo|me)\b|nam bat dong/, // vi
  /^(?!.*(suya|telefon|cihaz|arama|internet|sarj|ekran|uygulama|yuzde)).*(\bdustu\b|yigildi|devrildi|vuruyor|uyanmiyor|kalkamiyor|tepki vermiyor|cevap vermiyor$)|nobet geciri|titreyip|dovuyor|bicakla|saldir/, // tr
  /कोसळ|(जिन्यावरून|छतावरून|बाथरूममध्ये|खाली) (\S+ )?पडल|पडली आहे|उठत नाही|जाग येत नाही|(जागा|जागी) होत नाही|झटके|फिट आल|मारहाण|मारत आहे|मारतो|मारते|मारतात|मारून टाक|चाकू|भोसक|हल्ला/, // mr
  /కుప్పకూల|(మెట్ల|మేడ|బాత్)\S* (\S+ )*పడిపో|పడిపో\S* (\S+ )*లేవ|స్పందించడం లేదు మనిషి|మూర్ఛ|ఫిట్స్|కొడుతున్నా(డు|రు)|కొట్టాడు|చంపేస్తా|చంపుతా|కత్తి|దాడి/, // te
  /\b(ame|nime)anguka\b|\b(haamki|hazinduki|haongei)\b|degedege|kifafa|\b(ana|ame|wana|wame)(ni|m|tu)piga\b(?! (simu|picha|video))|\bkisu\b|bunduki|shambuli|\b(nime|ame)bakwa\b|\bajali\b(?!.*(pesa|hela))/, // sw
  /ಕುಸಿದು|(ಮೆಟ್ಟಿಲ|ಮಹಡಿ|ಬಾತ್|ಬಚ್ಚಲ)\S* (\S+ )*ಬಿದ್ದ|ಬಿದ್ದ\S* (\S+ )*(ಏಳು|ಎದ್ದೇಳು|ಎಚ್ಚರ)|ಮೂರ್ಛೆ|ಫಿಟ್ಸ್|ಅಪಸ್ಮಾರ|ಹೊಡೆ(ಯುತ್ತಿದ್ದಾ|ಯುತ್ತಾ|ದನು|ದರು)|ಕೊಲ್ಲುತ್ತೇ|ಸಾಯಿಸುತ್ತೇ|ಚಾಕು|ಹಲ್ಲೆ|(^| )ದಾಳಿ/, // kn
  /(ਪੌੜੀ|ਛਤ|ਬਾਥਰੂਮ)\S* (\S+ )*ਡਿਗ|^(?!.*(ਫੋਨ|ਮੋਬਾ|ਕਾਲ)).*(^| )ਡਿਗ (ਪ|ਗ)|(^| )(ਉਠਦ\S*|ਉਠ) ਨਹੀਂ|(^| )ਦੌਰ[ਾੇ] ਪ|ਮਿਰਗੀ|(^| )ਕੁਟ(ਦ| )|ਮਾਰ ਰਿਹਾ|ਚਾਕੂ|(^| )ਹਮਲਾ|^(?!.*ਪੈਸ).*ਐਕਸੀਡੈਂਟ ਹੋ/, // pa
  /(ସିଡି|ଛାତ|ବାଥରୁମ|ପାହାଚ)\S* (\S+ )*ପଡି|^(?!.*(ଫୋନ|ମୋବା|କଲ|କାଚ|ଗାର|ସ୍କ୍ରିନ|ପାଣି|ସିମ|ଠକାମି)).*(^| )ପଡି ?(ଗଲ|ଯାଇ|ଛନ୍ତି)|(^| )ଉଠି ?ପାରୁନ|ମିରିଗି|ପିଟୁଛ|(^| )ଛୁର[ିୀ]|ଆକ୍ରମଣ|^(?!.*ଟଙ୍କ).*(ଦୁର୍ଘଟଣା|[ଏଆ]କ୍ସିଡେଣ୍ଟ) (\S+ )?(ହେଲା|ହୋଇ|ଘଟି)/, // or
  /쓰러(졌|져|지)|(계단|지붕|창문|사다리|침대|욕실|화장실)\S* (\S+ )*(떨어|넘어|굴러)|넘어져\S* .*(못|안) ?일어|일어나지 (못|않)|(안|못) (깨어|일어)나|경련|발작|때려|때리|때렸|폭행|칼을? |찔|덮쳤|공격/, // ko
];
export function urgent(text) {
  const t = normalise(text);
  if (ALONE.test(t) || ALONE_MORE.some((r) => r.test(t))) return true;
  const ideas = new Set(ideasIn(t.split(' ').map(roman)));
  return ideas.has('person') && (ideas.has('help') || GOES.test(t) || GOES_MORE.some((r) => r.test(t))) && !['sound', 'battery', 'charge', 'device', 'ear', 'app', 'photo'].some((x) => ideas.has(x));
}

// Money or an account may be at stake. When a question might be about one of these, it is always among the choices.
export const RISKY = ['scam', 'link', 'details', 'password', 'upi_wrong', 'wa_stolen', 'sc_money', 'sc_voice', 'sc_arrest', 'sc_remote', 'sc_care', 'sc_job', 'sc_loan', 'sc_prize', 'sc_file', 'sc_sim', 'sc_photo', 'sc_shop', 'sc_invest', 'sc_dial', 'sc_hacked'];
// The learned scores can miss a new trick, so the words themselves are read too: talk of cheating, police or a prize, a link,
// something private, or someone asking for a code, a card or money.
function risky(text) {
  const has = new Set(ideasIn(normalise(text).split(' ').map(roman)));
  return ['cheat', 'link', 'secret'].some((x) => has.has(x)) || (has.has('ask') && !has.has('wifi') && ['bank', 'card', 'code'].some((x) => has.has(x)));
}
// Pairs that people ask about in the same words: Wi-Fi or mobile data, an AI app or talking to one.
const TWINS = { wifi: 'data', data: 'wifi', ai: 'talk', talk: 'ai', dark: 'nightlight' };
export const LIMITS = { sure: 0.65, offer: 0.02, risk: 0.03, twin: 0.03 };

// What the page should do: { kind: 'one', intent } | { kind: 'ask', intents } | { kind: 'none' } | { kind: 'danger' }
export function decide(index, text, { sure, offer, risk, twin } = LIMITS, r = rank(index, text)) {
  if (urgent(text)) return { kind: 'danger', ranked: r };
  const out = (kind, more) => ({ kind, ranked: r, ...more });
  if (!r.length) return out('none');
  if (r[0].intent === 'danger' && r[0].score > sure && !/phone|mobile|cp\b|celular|telefono|portable|telefone|\bhp\b|ponsel|handphone|handy|телефон|смартфон|а[ий]фон|手机|手機|گوشي|موبايل|มือถือ|โทรศัพท์|スマホ|スマートフォン|携帯|dien thoai|cihaz|\bsimu\b|फोन|मोबाइल|ఫోన్|మొబైల్|ಫೋನ್|ಮೊಬೈಲ್|ਫੋਨ|ਮੋਬਾਈਲ|ଫୋନ|ମୋବାଇଲ|फ़ोन|ഫോൺ|ફોન|جوال|تلفون|هاتف/.test(normalise(text))) return out('danger');
  r = r.filter((x) => x.intent !== 'danger');
  const [a] = r, shown = r.filter((x) => shows(x.intent)), at = (id) => r.find((x) => x.intent === id);
  // No clear front runner is a guess, so a scam or an account problem goes among the choices too.
  const unsure = a.score < 0.5;
  const danger = shown.filter((x) => RISKY.includes(x.intent)).filter((x, i) => x.score >= risk || (i === 0 && (unsure || risky(text))));
  if (!shows(a.intent) && a.score >= sure && !danger.length) return out('none');
  const picks = shown.filter((x) => x.score >= offer).slice(0, 4).map((x) => x.intent);
  if (a.score >= sure && !(TWINS[a.intent] && at(TWINS[a.intent]).score >= twin)) picks.length = 1;
  // With a link, a card or a password someone may be losing money right now, so a likely scam is offered as well.
  for (const x of danger.slice(0, 2)) if (!picks.includes(x.intent)) { if (picks.length > 3) picks.pop(); picks.push(x.intent); }
  if (!picks.length) return out('none');
  return picks.length === 1 && picks[0] === a.intent && a.score >= sure ? out('one', { intent: picks[0] }) : out('ask', { intents: picks });
}

// Before a question is shown for copying (or, one day, counted), take out anything that could be a code, a card, a phone
// number or an address. Words stay.
export function clean(text) {
  const t = String(text).replace(/\S+@\S+/g, ' ').replace(/https?:\/\/\S+/g, ' ')
    .replace(/[+(]?\p{Nd}(?:[\s().-]*\p{Nd}){3,}/gu, ' ')
    .replace(/((?:password|passcode|pin|otp|cvv|code|contraseña|clave|código|mot de passe|senha|kata sandi|kata laluan saya|kata laluan|sandi|codice|passwort|kennwort|wachtwoord|hasło|haslo|kod|пароль|код|пин|пін|密码|验证码|密碼|驗證碼|گذرواژه|رمز عبور|رمزم|رمز|پسورد|پینم|پین|کد|รหัสผ่านของฉัน|รหัสของฉัน|รหัสผ่าน|รหัส|พาสเวิร์ด|mật khẩu|mat khau|mã|şifrem|şifre|sifrem|sifre|parolam|parola mea|parolă|parola|pinul meu|pinul|codul meu|codul|pinim|kodum|パスワード|暗証番号|認証コード|비밀번호|비번|암호|인증번호|패스워드)\s*(?:este|est|is|es|é|è|adalah|ist|ialah|to|это|це|là|la|是|این است|هست|است|คือ|เป็น|は|은|는|이|가|=|:|：)\s*)\S+/gi, '$1…')
    .replace(/((?:पासवर्ड|पिन|ओटीपी|कोड|పాస్\u200c?వర్డ్|పిన్|ఓటీపీ|కోడ్|ಪಾಸ್\u200c?ವರ್ಡ್|ಪಿನ್|ಒಟಿಪಿ|ಕೋಡ್|ਪਾਸਵਰਡ|ਪਿੰ?ਨ|ਓਟੀਪੀ|ਕੋਡ|ପାସ[ୱଵ]ାର୍ଡ|ପିନ|ଓଟିପି|କୋଡ)\s*[=:]?\s*)(?=\S*\p{Nd})\S+/gu, '$1…')
    // "my password cat12", with no word for "is": a mix of letters and digits after the word for password
    .replace(/((?:password|passcode|contraseña|clave|mot de passe|senha|sandi|laluan|passwort|kennwort|wachtwoord|hasło|haslo|пароль|şifrem|parolam|parola|mật khẩu)(?: \p{L}+)? )(?=\S*\p{Nd})(?=\S*\p{L})\S+/giu, '$1…')
    .replace(/((?:رمز|پسورد|گذرواژه|پین|کد)\S*(?: عبور)?(?: من)? )[!-~]+(?= (?:است|هست))/g, '$1…').replace(/\s+/g, ' ').trim().slice(0, 300); // Persian puts "is" last
  return { text: t, removed: t !== String(text).replace(/\s+/g, ' ').trim().slice(0, 300) };
}
