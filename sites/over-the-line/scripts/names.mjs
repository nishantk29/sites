// Who is who in the open data.

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[\s]+/).filter(Boolean);

// A player is known by their profile link. Since 29 December 2026 those who never got on the pitch come without one, so they go
// by name and country. They never borrow the link of a namesake: Manchester United's Reece James is not Chelsea's.
export const identify = (r) => (r.url ? r.url.split('/').at(-1) : `name:${r.player}|${r.nationality}`);

// The results file writes full legal names ("Anton Levi Stach"). Find the one player in the squad whose first and last names fit.
// Two who fit is no answer: a goal with no name is better than a goal for the wrong player.
export function inSquad(legal, squad) {
  const words = plain(legal);
  const fits = squad.filter((name) => {
    const n = plain(name), first = n[0], last = n.at(-1);
    return n.length > 1 && words.includes(last) && words.some((w) => w !== last && w.startsWith(first));
  });
  return fits.length === 1 ? fits[0] : undefined;
}
