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

export async function loadCongressFromKv(kv) {
  if (!kv) return null;
  const [meta, votes, votesByMember, bills, billsByMember] = await Promise.all([
    kv.get('congress:meta', 'json'),
    kv.get('congress:votes', 'json'),
    kv.get('congress:votes-by-member', 'json'),
    kv.get('congress:bills', 'json'),
    kv.get('congress:bills-by-member', 'json'),
  ]);
  if (!meta && !votes && !bills) return null;
  return { meta, votes, votesByMember, bills, billsByMember };
}
