// Parse official House Clerk and Senate LIS roll-call XML. Member positions
// are stored as recorded; titles come from the official files and are not
// rewritten.

const HOUSE_URL = (year, roll) => `https://clerk.house.gov/evs/${year}/roll${String(roll).padStart(3, '0')}.xml`;
const SENATE_MENU = (congress, session) => `https://www.senate.gov/legislative/LIS/roll_call_lists/vote_menu_${congress}_${session}.xml`;
const SENATE_VOTE = (congress, session, roll) => {
  const n = String(roll).padStart(5, '0');
  return `https://www.senate.gov/legislative/LIS/roll_call_votes/vote${congress}${session}/vote_${congress}_${session}_${n}.xml`;
};

function tag(xml, name) {
  // Require a real tag boundary so <vote_result> does not match <vote_result_text>.
  const m = String(xml).match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}
function attr(xml, name, attrName) {
  const m = String(xml).match(new RegExp(`<${name}[^>]*${attrName}="([^"]+)"`));
  return m ? m[1] : '';
}

function parseHouseDate(raw) {
  // "3-Jan-2025"
  const m = String(raw).match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (!m) return null;
  const months = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
  const mm = months[m[2]];
  if (!mm) return null;
  return `${m[3]}-${mm}-${m[1].padStart(2, '0')}`;
}

function parseSenateDate(raw) {
  // "January 5, 2026,  05:31 PM"
  const m = String(raw).match(/([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})/);
  if (!m) return null;
  const months = { January: '01', February: '02', March: '03', April: '04', May: '05', June: '06', July: '07', August: '08', September: '09', October: '10', November: '11', December: '12' };
  const mm = months[m[1]];
  if (!mm) return null;
  return `${m[3]}-${mm}-${m[2].padStart(2, '0')}`;
}

export function isValidHouseRollXml(xml) {
  return typeof xml === 'string' && xml.includes('<rollcall-vote>') && xml.includes('<rollcall-num>') && !xml.includes('Error sanitizing file');
}

export function parseHouseRoll(xml, { sourceUrl } = {}) {
  if (!isValidHouseRollXml(xml)) return null;
  const meta = tag(xml, 'vote-metadata') || xml;
  const congress = Number(tag(meta, 'congress'));
  const sessionRaw = tag(meta, 'session');
  const session = /2/.test(sessionRaw) ? 2 : 1;
  const roll = Number(tag(meta, 'rollcall-num'));
  const year = (xml.match(/action-date>(\d{1,2}-[A-Za-z]{3}-(\d{4}))/) || [])[2]
    || (session === 2 ? 2026 : 2025);
  const legisNum = tag(meta, 'legis-num') || null;
  const positions = [];
  const re = /<recorded-vote>\s*<legislator([^>]*)>([^<]*)<\/legislator>\s*<vote>([^<]*)<\/vote>/g;
  let m;
  while ((m = re.exec(xml))) {
    const nameId = (m[1].match(/name-id="([^"]+)"/) || [])[1];
    if (!nameId) continue;
    positions.push({ bioguide: nameId, position: m[3].trim() });
  }
  return {
    id: `house-${congress}-${session}-${roll}`,
    chamber: 'house',
    congress,
    session,
    roll,
    date: parseHouseDate(tag(meta, 'action-date')),
    question: tag(meta, 'vote-question') || null,
    title: tag(meta, 'vote-desc') || tag(meta, 'vote-question') || null,
    result: tag(meta, 'vote-result') || null,
    legisNum,
    sourceUrl: sourceUrl || HOUSE_URL(Number(year), roll),
    positions,
  };
}

export function parseSenateMenu(xml) {
  const congress = Number(tag(xml, 'congress'));
  const session = Number(tag(xml, 'session'));
  const year = Number(tag(xml, 'congress_year')) || null;
  const votes = [];
  const blocks = String(xml).split(/<vote>/).slice(1);
  for (const block of blocks) {
    const body = block.split('</vote>')[0];
    votes.push({
      congress,
      session,
      year,
      roll: Number(tag(body, 'vote_number')),
      issue: tag(body, 'issue') || null,
      question: tag(body, 'question') || null,
      result: tag(body, 'result') || null,
      title: tag(body, 'title') || null,
      yeas: Number(tag(body, 'yeas') || 0),
      nays: Number(tag(body, 'nays') || 0),
    });
  }
  return { congress, session, year, votes };
}

export function parseSenateRoll(xml, { sourceUrl, lisToBioguide = new Map(), nameStateToBioguide = new Map() } = {}) {
  if (!xml || !xml.includes('<roll_call_vote>')) return null;
  const congress = Number(tag(xml, 'congress'));
  const session = Number(tag(xml, 'session'));
  const roll = Number(tag(xml, 'vote_number'));
  const shortTitle = tag(xml, 'document_short_title') || null;
  const officialTitle = tag(xml, 'document_title') || tag(xml, 'vote_document_text') || null;
  const positions = [];
  const blocks = String(xml).split(/<member>/).slice(1);
  for (const block of blocks) {
    const body = block.split('</member>')[0];
    const lis = tag(body, 'lis_member_id');
    const last = tag(body, 'last_name');
    const state = tag(body, 'state');
    const nameKey = `${last.toUpperCase()}|${state.toUpperCase()}`;
    // Prefer last name + state from the official 119th vote file. Historical
    // `id.lis` values in legislators data are sometimes reused or stale.
    let bioguide = nameStateToBioguide.get(nameKey) || (lis && lisToBioguide.get(lis)) || null;
    if (lis && bioguide) lisToBioguide.set(lis, bioguide);
    positions.push({
      lis,
      bioguide,
      name: tag(body, 'member_full') || [tag(body, 'first_name'), tag(body, 'last_name')].filter(Boolean).join(' '),
      position: tag(body, 'vote_cast') || null,
    });
  }
  return {
    id: `senate-${congress}-${session}-${roll}`,
    chamber: 'senate',
    congress,
    session,
    roll,
    date: parseSenateDate(tag(xml, 'vote_date')),
    question: tag(xml, 'vote_question_text') || tag(xml, 'question') || null,
    title: shortTitle || officialTitle || tag(xml, 'vote_title') || null,
    officialTitle,
    shortTitle: shortTitle || null,
    result: tag(xml, 'vote_result_text') || tag(xml, 'vote_result') || null,
    legisNum: tag(xml, 'document_name') || tag(xml, 'issue') || null,
    sourceUrl: sourceUrl || SENATE_VOTE(congress, session, roll),
    positions,
  };
}

export function nameStateToBioguideMap(legislators, senatorsXml, { congressStart = '2025-01-03', congressEnd = '2027-01-03' } = {}) {
  const map = new Map();
  const add = (last, state, bio, { overwrite = false } = {}) => {
    if (!last || !state || !bio) return;
    const k = `${String(last).toUpperCase().trim()}|${String(state).toUpperCase().trim()}`;
    const prev = map.get(k);
    if (!prev) map.set(k, bio);
    else if (prev !== bio && !overwrite) map.set(k, 'AMBIGUOUS');
    else if (overwrite) map.set(k, bio);
  };
  for (const p of legislators || []) {
    const bio = p.id?.bioguide;
    const last = p.name?.last;
    for (const term of p.terms || []) {
      if (term.type !== 'sen' || !term.state) continue;
      const start = term.start || '';
      const end = term.end || '9999-12-31';
      if (start < congressEnd && end > congressStart) add(last, term.state, bio);
    }
  }
  if (senatorsXml) {
    for (const block of String(senatorsXml).split(/<member>/).slice(1)) {
      const body = block.split('</member>')[0];
      add(tag(body, 'last_name'), tag(body, 'state'), tag(body, 'bioguide_id'), { overwrite: true });
    }
  }
  for (const [k, v] of [...map.entries()]) {
    if (v === 'AMBIGUOUS') map.delete(k);
  }
  return map;
}

export function lisToBioguideMap(legislators) {
  const map = new Map();
  for (const p of legislators || []) {
    if (p.id?.lis && p.id?.bioguide) map.set(p.id.lis, p.id.bioguide);
  }
  return map;
}

export function indexVotesByMember(votes) {
  const out = {};
  for (const v of votes) {
    for (const pos of v.positions || []) {
      const id = pos.bioguide;
      if (!id || !pos.position) continue;
      (out[id] ||= {})[v.id] = pos.position;
    }
  }
  return out;
}

export function stripPositions(vote) {
  const { positions, ...rest } = vote;
  void positions;
  return { ...rest, positionCount: (vote.positions || []).length };
}

export { HOUSE_URL, SENATE_MENU, SENATE_VOTE };
