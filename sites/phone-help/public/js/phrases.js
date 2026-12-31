// Japanese and Chinese are written without spaces, so a big heading can break in the middle of a word. This puts an unseen
// place to break (a zero-width space) between phrases; site.css then breaks the large text only there.
const GAP = '\u200b';
const TAIL = /^(?:[\p{P}\p{S}\s]+|[ぁ-ゖー]+|[ァ-ヶ]?ー+|[的了吗呢吧着过们]|[个次部种天秒分点岁件张条]|[つ回本台枚秒分時日年歳版型用的中後前上下側状書所量]|を\p{L}+)$/u; // belongs to what stands before it
const HEAD = /^(?:お|ご|この|その|どの|あの|ここ|そこ|どこ|もう|まだ|すぐ|さわ\p{L}*|すべ\p{L}*|やさし\p{L}*|あなた|ひとつ|ひとり|ほか|なく\p{L}*|いつ\p{L}*|だれ\p{L}*|できま\p{L}*|できれ\p{L}*|いくら|いちばん|まっすぐ|または)$/u; // hiragana that starts a phrase
const OPEN = /[\p{Ps}\p{Pi}]$/u;
// Korean particles follow the sound that a word ends in, and button names change with the phone: 설정을, but Wi-Fi를. The text has
// both, 을(를), and this picks the one that fits. Names in Latin letters go by how they are usually read aloud in Korean.
export function particle(word, both) {
  const w = word.replace(/[^\p{L}\p{N}]+$/u, ''), end = w.at(-1) || '', code = end.charCodeAt(0) - 0xac00;
  const last = code >= 0 && code < 11172 ? code % 28 : /[178]$|(l|le)$/i.test(w) ? 8 : /[036]$|[mn]$|ng$|(app|ap|ick|ack|ock|me)$/i.test(w) ? 1 : 0; // 0: a vowel, 8: ㄹ
  return { '을(를)': last ? '을' : '를', '은(는)': last ? '은' : '는', '이(가)': last ? '이' : '가', '(이)라고': last ? '이라고' : '라고', '(으)로': last && last !== 8 ? '으로' : '로' }[both] || '';
}
const cutters = {};
// The browser splits a few Chinese words in two, such as 链|接, a link; the last line of this puts them together again.
export function phrases(text, lang) {
  if (!globalThis.Intl?.Segmenter || text.length < 5) return text;
  const words = (cutters[lang] ||= new Intl.Segmenter(lang, { granularity: 'word' })).segment(text), out = [];
  let hold = false; // a prefix or an opening mark keeps the next word
  for (const { segment: w } of words) {
    const last = out.at(-1) || '', one = lang === 'ja' ? /[ァ-ヶー]$/u.test(last) && /^[ァ-ヶー]+$/u.test(w) : [...w].length < 2 && [...last].length < 4 && !/\p{P}\s*$/u.test(last); // a long katakana word, or single Chinese characters
    if (!out.length || !(hold || one || (TAIL.test(w) && !HEAD.test(w) && !OPEN.test(w)))) out.push(w); else out[out.length - 1] += w;
    hold = /^(?:[おご間手]|乗っ|-)$/.test(w) || OPEN.test(w) || /^\p{Nd}+$/u.test(w);
  }
  if (out.length > 1 && [...out.at(-1)].length < 3) out.push(out.splice(-2).join('')); // nothing tiny left for the last line
  return out.join(GAP).replace(/(链|锁|公|安|方|运|运营|開得|看|用|進|进)\u200b(?=接|屏|交车|卓|块|营商|商|更快|得到|不到|不去)/gu, '$1').replace(/-(?=\p{L})/gu, '-\u2060'); // Wi-Fi stays in one piece
}

// Thai has no spaces between words either, and there the browser knows where words end, but it takes many everyday ones for two:
// มือ|ถือ, a mobile phone. An unseen joiner keeps those whole, and keeps a little word that opens a phrase with what follows it.
const THAI = 'มือ ถือ|หน้า จอ|รหัส ผ่าน|รหัส ยืนยัน|ตัว หนังสือ|คำ ตอบ|ค่าย มือ ถือ|โทร หา|ด้าน ข้าง|ด้าน บน|เด็ด ขาด|เกิน ไป|เบอร์ โทร|ตั้ง ค่า|แป้น พิมพ์|ช่วย เหลือ|คน เดียว|จ่าย เงิน|เลข บัตร|เก็บ ไว้|พร้อม กัน|ไม่รู้ จัก|ถ่าย รูป|ปุ่ม เสียง|ยู เอ อี|หาไม่ เจอ|วาง สาย|เดี๋ยว นี้|ความ ช่วย เหลือ|กลาง คืน|หรือ เปล่า|คัด ลอก|ลงชื่อ เข้า ใช้|กล โกง|ย้อน กลับ|สบาย ตา|เล็ก น้อย|หู ฟัง|ไฟ ฉาย|อีก ครั้ง|ซิ มการ์ด|ต่าง กัน|ใบ หน้า|ลาย นิ้ว มือ|โฮม กลม|ที ละ|ข้าง กัน|พื้นที่ เต็ม|เปิด ปิด เครื่อง|หน้า จอ บอก|แอป นั้น|คน นั้น|จุด สาม จุด|สี่ เหลี่ยม|ที่ ชาร์จ|ทั้ง หมด|ทั้ง สอง|ซิ ม|อี ซิ ม|บัน ทึก|คลา วด์|ฮอต ส ปอต|เชื่อม ต่อ|หลอก ลวง|แบบ ทด สอบ|เดิน ทาง|ต่าง ประเทศ|หน้า เว็บ|ส่วน ใหญ่|หมด อายุ|ร้าน ค้า|โรม มิ่ง|ฟิช ชิง|พาส คีย์|คิว อาร์ โค้ด|ทุก อย่าง|ตัว ตน'
  .split('|').map((w) => w.split(' ')).sort((a, b) => b.join('').length - a.join('').length);
const GLUE = new RegExp(THAI.map((w) => w.join('')).join('|'), 'g'), JOINED = Object.fromEntries(THAI.map((w) => [w.join(''), w.join('\u2060')]));
export const thai = (text) => text.replace(GLUE, (w) => JOINED[w]).replace(/(^|\s)(ให้|แล้ว|ถ้า|อย่า|หรือ|และ)(?=[\u0e01-\u0e5b])/g, '$1$2\u2060');

// Burmese puts spaces only between phrases, and browsers do not agree on where its words end. Unseen joiners keep a phrase whole; a long
// one may break after a small word such as "to" or "in", and past that wherever the browser likes, but never just before its end.
const WJ = '\u2060', SMALL = /(?:ကို|မှာ|မှ|တွင်|နဲ့|နှင့်|ဖို့|လို့|ရင်|ပြီး|တဲ့|သော|များ|တွေ|သည့်|သို့|ဆီ|တိုင်း|အတွက်)$/;
// Browsers also break loan words before the letter that closes a syllable: အ|က်|ပ်, an app. That is always wrong, so every text gets this.
export const closed = (text) => text.replace(/([\u1000-\u1038\u103a-\u109f])(?=[\u1000-\u1021]\u1037?\u103a)/g, `$1${WJ}`);
// Of these letters, stacked in the word for a company, browsers cut the stack itself when a joiner follows, so that word gets none inside.
const STACK = /(ကုမ္ပ)\u2060(?=ဏီ)/g;
export const burmese = (text) => closed(text.replaceAll(WJ, '').replace(/[\u1000-\u109f]+/g, (run) => {
  const bits = run.replace(/[\u1000-\u102a\u103f](?!\u1037?\u103a|\u1039)/g, (c, i) => (i && run[i - 1] !== '\u1039' ? ' ' : '') + c).split(' '), groups = [[]]; // bits: syllables
  bits.forEach((b, i) => { groups.at(-1).push(b); if (i > 0 && i < bits.length - 2 && groups.at(-1).length > 1 && SMALL.test(groups.at(-1).join(''))) groups.push([]); });
  return groups.map((g) => (g.length < 8 ? g.join(WJ) : [g.slice(0, 2).join(WJ), ...g.slice(2, -3), g.slice(-3).join(WJ)].join(''))).join('');
}).replace(/(\]\]|[\w)]) (?=(?:ကို|က|မှာ|ထဲ|နဲ့)(?:[ ။၊\u2060]|$))/g, '$1\u00a0').replace(/ (?=[\u1000-\u109f]{1,4}$)/, '\u00a0')).replace(STACK, '$1'); // nothing tiny left for the last line

// Khmer has no spaces between words either. Browsers find most of them, but split these. A space here marks a place where a line may break.
const KHMER = 'អេមីរ៉ាត|អារ៉ាប់រួម|នរណា|ជំហាន|ស៊ីម|នីមួយ|ព្រីភ្លើង|និយាយ|អាលែហ្ស៊ី|រំញ័រ|ប៊្លូធូស|កំណែ|ហតស្ប៉ត|កោង|បកប្រែ|មុខងារ|ឌូបៃ|អាប៊ូដាប៊ី|ការងារ|ឯកសារ|អនឡាញ|គេហទំព័រ|ទំព័រ|របៀប|ល្ងាច|ចម្លើយ|ខ្មែរ|ក្រុមហ៊ុន|ជជែក|កែលម្អ|កម្មវិធី|ធៀបការ|ឧក្រិដ្ឋកម្ម|ប៉ុស្តិ៍ប៉ូលិស|ពាក្យសម្ងាត់|ទូរសព្ទ|អត្តសញ្ញាណប័ណ្ណ|រុករក|មីក្រូហ្វូន|ប្រតិបត្តិការ|អ៊ីនធឺណិត|អាច យក|អាច បកប្រែ|មក រក|អូស រូប|គេ បិទ|ការងារ ងាយ|ខ្មែរ ងាយ|ល្ងាច ងាយ|មិន ហ៊ាន|សន្ទនា ពិត|អក្សរ ស លើ|អនឡាញ នេះ|ពាក្យ បណ្ដឹង|សម្រាប់ ឯកសារ|លេខ ទូរសព្ទ|អាច បង្កើត|ចង់ បើក|មនុស្ស ពិតៗ|ចែករំលែក|លើក ដំបូង|លើក ក្រោយ|តេស្ត|ស៊ីមកាត|បដិសេធ|ចំណុច|រ៉ូមីង|កំណត់ត្រា'
  .split('|').sort((a, b) => b.length - a.length), whole = (w) => w.replace(/([^\u17d2])(?=[\u1780-\u17b3])/g, `$1${WJ}`);
const SPLIT = new RegExp(KHMER.map((w) => w.replaceAll(' ', '')).join('|'), 'g'), MENDED = Object.fromEntries(KHMER.map((w) => [w.replaceAll(' ', ''), `\u200b${w.split(' ').map(whole).join('\u200b')}\u200b`]));
export const khmer = (text) => text.replace(SPLIT, (w) => MENDED[w]).replace(/\u200b(?=[\s"?។៖ៗ,\]\u200b])/g, '').replace(/([\s"[(])\u200b/g, '$1')
  .replace(/([\u1780-\u17d2])\u200b?((?:ទេ|ពេក|ខ្ញុំ|វា|បាន|ណាស់|ហើយ|ថ្មី|គេ|អ្នក|មក|អស់|នេះ|នោះ|ឮ|ធំ|តូច|ទៀត|ផង|សិន)[?។]*)(?=["\s])/g, `$1${WJ}$2`); // nothing tiny left for the last line

// Lao, the same: these are words that browsers split. "Not" stays with what it denies, and a little word that opens a phrase with what follows it.
const LAO = 'ວິດີ ໂອ|ອີເມວ|ອິນເຕີ ເນັດ|ເອມິເຣດ|ອັບເດດ|ຕິດຕັ້ງ|ສະແກນ|ຫູຟັງ|ບັນຊີ|ຂໍ້ຄວາມ|ໂທລະສັບ|ບຣາວເຊີ|ກັອບປີ້|ແອັບ|ໂລໂກ້|ແພັກເກັດ|ພວກເຮົາ|ດາວໂຫລດ|ເວັບໄຊ|ລຳໂພງ|ໄດເປົ່າຜົມ|ອອນລາຍ|ເຄສ|ກະພິບ|ສະຕິກເກີ້|ລະຫັດຜ່ານ|ແປ້ນພິມ|ຮັອດສະປອດ|ໂຟນເດີ|ຍະຫວ່າງ|ໄດ້ຍິນ|ຫຼັກຖານ|ດູໄບ|ທຸລະກຳ|ສຸກສັນວັນເກີດ|ອະທິບາຍ|ຣີເຊັດ|ຄລິບໜີບເຈ້ຍ|ປະໂຫຍກ|ແບບຟອມ|ນ້ຳຕານ|ຫົວຜັກບົ່ວ|ຄວາມແຮງ|ໃບຮັບເງິນ|ແທັກຊີ|ທຳນຽມ|ເຂົ້າສານ|ແບ່ງປັນ|ບັນທຶກ|ສຳລັບ|ຕັ້ງຄ່າ|ຕັ້ງໃຈ|ຄວາມຊ່ວຍເຫຼືອ|ຊ່ວຍເຫຼືອ|ແປກໜ້າ|ຕົວອັກສອນ|ຕົວເລກ|ເບີໂທ|ຂັ້ນຕອນ|ຄຳຕອບ|ຄຳຖາມ|ໄວ້ໃຈ|ໜ້າຈໍ|ໂທເຂົ້າ|ປຸ່ມກົມ|ຍີ່ຫໍ້|ນຸ້ມໆ|ເອີ້ນ|ຄົນຂາຍຢາ|ໄວຣັສ|ສະແປມ|ຄລາວ|ໂຣມມິງ|ຟິດຊິງ|ບລູທູດ|ຮັອດສະປັອດ|ລະວັງ|ໜ້າເວັບ|ຫຸ່ນຍົນ|ໂປຣແກຣມ|ໃບບິນ|ຄຸກກີ້|ຮ້ານຄ້າ|ນາຍແປພາສາ|ໂອນເງິນ|ສະບາຍດີ|ວຽກບ້ານ|ຄຳເວົ້າ|ລິ້ງ|ຈັກຊັກເຄື່ອງ|ຕອບສະໜອງ|ກົງຈັກ|ເດັດຂາດ|ໝົດອາຍຸ|ທັງໝົດ|ວັນທີ|ແບັກອັບ|ຜິດປົກກະຕິ|ລົດເມ|ປັກໄຟ|ສາຍສາກ|ຫຍັງ|ເທື່ອໜຶ່ງ|ໜ້ອຍໜຶ່ງ|ເຊື່ອມຕໍ່|ອອກສຽງ|ຂົ່ມຂູ່|ມືຖື|ຂໍ້ມູນ|ລາຍນິ້ວມື|ນິ້ວມື|ຂີ້ເຫຍື້ອ|ສ້ອມແປງ|ເຄື່ອງໝາຍ|ດວງຕາເວັນ|ໂຮງໝໍ|ເງິນກູ້|ອາບູດາບີ|ດຽວນີ້|ສະຫຼາກຢາ|ຈົດໝາຍ|ທັງສອງ|ຢູ່ໃສ|ແນວໃດ|ຕາມທີ່|ພື້ນທີ່|ຈຳເປັນ|ບໍ່ເຫັນ|ບໍ່ເຂົ້າໃຈ|ບໍລິສັດ|ໄຟສາຍ|ໄຟລ໌|ເຈົ້າຂອງ|ປະຈຳຕົວ|ພັດສະດຸ|ສີ່ຫຼ່ຽມ|ສ່ວນຕົວ'
  .split('|').sort((a, b) => b.length - a.length), one = (w) => w.replace(/([\u0e81-\u0ebd\u0ec8-\u0ecd])(?=[\u0e81-\u0eae\u0ec0-\u0ec4\u0edc\u0edd])/g, `$1${WJ}`);
const CUT = new RegExp(LAO.map((w) => w.replaceAll(' ', '')).join('|'), 'g'), FIXED = Object.fromEntries(LAO.map((w) => [w.replaceAll(' ', ''), `\u200b${w.split(' ').map(one).join(WJ)}\u200b`]));
export const lao = (text) => text.replace(CUT, (w) => FIXED[w]).replace(/\u200b?(?=ໆ)/g, WJ)
  .replace(/(ບໍ່|ຢ່າ)\u200b?(?=[\u0e81-\u0edd])/g, `$1${WJ}`).replace(/([\s"]|^)(ໃຫ້|ຖ້າ|ແລ້ວ)\u200b?(?=[\u0e81-\u0edd])/g, `$1$2${WJ}`)
  .replace(/\u200b(?=[\s"?.:,!)\]\u200b\u2060]|$)/g, '').replace(/([\s"[(\u2060]|^)\u200b/g, '$1')
  .replace(/([\u0e81-\u0ecd])\u200b?((?:ບໍ່|ຂ້ອຍ|ທ່ານ|ມັນ|ໄດ້|ແລ້ວ|ໃໝ່|ມາ|ໄປ|ໝົດ|ໃຫຍ່|ນ້ອຍ|ຫຼາຍ|ໂພດ|ດີ|ໄວ|ຢູ່|ນີ້|ນັ້ນ|ໄວ້|ຄືນ|ນຳ|ໃຜ|ແດ່|ໃດ|ອອກ|ຂຶ້ນ|ລົງ|ຄົນ|ກັນ|ແທ້)[?.!]*)(?=["\s]|$)/g, `$1${WJ}$2`); // nothing tiny left for the last line

// Lines fill the width, in languages that put spaces between words. Only two things are held together: a number and what it counts,
// and the last word with the one before it, so that it never stands alone. A name in [[ ]] is looked up as it stands.
const UNTIED = /^(ml|ta|vi|zh|ja|th|my|km|lo|ko)/;
export function flow(s, lang) {
  if (UNTIED.test(lang)) return s;
  const w = s.split(' '); let out = w[0], name = 0;
  for (let i = 1; i < w.length; i++) {
    const a = w[i - 1], b = w[i];
    name += (a.match(/\[\[/g) || []).length - (a.match(/\]\]/g) || []).length;
    const tied = !name && !b.includes('[[') && !a.includes(']]') && a.length + b.length < 16 && (/^\p{Nd}+$/u.test(a) || (i > 2 && i === w.length - 1 && /^[\p{L}\p{M}]+[.!?।۔؟]?$/u.test(b)));
    out += (tied ? '\u00a0' : ' ') + b;
  }
  return out;
}
