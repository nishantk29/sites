// Data interface for the roster and legislation layer. Templates should call
// these helpers rather than reach into JSON files or KV keys directly. No
// markup lives here.

import { searchIndex, lookupZip } from '../scripts/roster/indexes.mjs';

export function indexMembers(members) {
  return new Map((members || []).map((m) => [m.id, m]));
}

export function indexSeats(seats) {
  return new Map((seats || []).map((s) => [s.seatId, s]));
}

export function getMember(members, id) {
  if (Array.isArray(members)) return members.find((m) => m.id === id) || null;
  return members.get(id) || null;
}

export function getSeat(seats, seatId) {
  if (Array.isArray(seats)) return seats.find((s) => s.seatId === seatId) || null;
  return seats.get(seatId) || null;
}

export function membersByChamber(members, chamber) {
  return (Array.isArray(members) ? members : [...members.values()]).filter((m) => m.chamber === chamber);
}

export function membersForSeat(members, seatId) {
  return (Array.isArray(members) ? members : [...members.values()]).filter((m) => m.seatId === seatId);
}

export { searchIndex, lookupZip };

export async function loadRosterFromKv(kv) {
  if (!kv) return null;
  const [meta, members, seats, vacancies, indexes, zip] = await Promise.all([
    kv.get('roster:meta', 'json'),
    kv.get('roster:members', 'json'),
    kv.get('roster:seats', 'json'),
    kv.get('roster:vacancies', 'json'),
    kv.get('roster:indexes', 'json'),
    kv.get('roster:zip', 'json'),
  ]);
  if (!members) return null;
  return { meta, members, seats, vacancies, indexes, zipToDistrict: zip?.lookup, zipMeta: zip?.meta || meta?.zipMeta };
}

export function indexVotes(votes) {
  if (!votes) return new Map();
  if (votes instanceof Map) return votes;
  if (Array.isArray(votes)) return new Map(votes.map((v) => [v.id, v]));
  return new Map(Object.entries(votes).map(([id, v]) => [v.id || id, v]));
}

export function votesForMember(votes, votesByMember, memberId) {
  const rec = votesByMember?.[memberId];
  if (!rec) return [];
  const index = indexVotes(votes);
  const entries = Array.isArray(rec)
    ? rec.map((row) => ({ voteId: row.voteId || row.id, position: row.position }))
    : Object.entries(rec).map(([voteId, position]) => ({
      voteId,
      position: typeof position === 'string' ? position : position?.position,
    }));
  return entries.map(({ voteId, position }) => {
    const meta = index.get(voteId) || {};
    return {
      voteId,
      position,
      question: meta.question || null,
      title: meta.title || null,
      result: meta.result || null,
      date: meta.date || null,
      sourceUrl: meta.sourceUrl || null,
      billId: meta.billId || null,
    };
  });
}

export function billsForMember(bills, billsByMember, memberId, { summaries } = {}) {
  const rec = billsByMember?.[memberId];
  if (!rec) return { sponsor: [], cosponsor: [] };
  const index = Array.isArray(bills) ? new Map(bills.map((b) => [b.id, b])) : new Map(Object.entries(bills || {}));
  const expand = (ids, role) => (ids || []).map((id) => {
    const bill = index.get(id) || { id };
    const summary = summaries?.[id] || null;
    return {
      ...bill,
      role,
      summary: summary?.text || bill.summary || null,
      summarySource: summary ? 'CRS' : bill.summarySource || null,
    };
  });
  if (Array.isArray(rec)) {
    const sponsor = rec.filter((r) => r.role === 'sponsor').map((r) => r.billId);
    const cosponsor = rec.filter((r) => r.role === 'cosponsor').map((r) => r.billId);
    return { sponsor: expand(sponsor, 'sponsor'), cosponsor: expand(cosponsor, 'cosponsor') };
  }
  return {
    sponsor: expand(rec.sponsor || rec.sponsored || [], 'sponsor'),
    cosponsor: expand(rec.cosponsor || rec.cosponsored || [], 'cosponsor'),
  };
}

export function votesForBill(votesByBill, votes, billId) {
  const ids = votesByBill?.[billId] || [];
  const index = indexVotes(votes);
  return ids.map((id) => index.get(id)).filter(Boolean);
}

export async function loadCongressFromKv(kv) {
  if (!kv) return null;
  const [meta, votes, votesByMember, bills, billsByMember] = await Promise.all([
    kv.get('congress:meta', 'json'),
    kv.get('congress:votes', 'json'),
    kv.get('congress:votes-by-member', 'json'),
    kv.get('congress:bills', 'json'),
    kv.get('congress:bills-by-member', 'json'),
  ]);
  const summaries = {};
  const first = await kv.get('congress:summaries', 'json');
  if (first) Object.assign(summaries, first);
  for (let i = 0; i < 20; i++) {
    const part = await kv.get(`congress:summaries:${i}`, 'json');
    if (!part) break;
    Object.assign(summaries, part);
  }
  if (!meta && !votes && !bills) return null;
  return { meta, votes, votesByMember, bills, billsByMember, summaries: Object.keys(summaries).length ? summaries : null };
}
