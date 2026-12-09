// Map official roster members onto the page model used by the redesign
// templates. Votes and bills are attached as already-joined records so a
// request does not have to parse the full legislation files.

const CHANNEL_KIND = {
  official_site: 'Official website',
  contact: 'Contact',
  email: 'Email',
  phone: 'Phone',
  x: 'X',
  twitter: 'X',
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  youtube_channel: 'YouTube',
  flickr: 'Flickr',
  rss: 'RSS',
};

function hostPath(u) {
  try {
    const x = new URL(u);
    return (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\/$/, '');
  } catch {
    return u;
  }
}

export function rosterChannel(c) {
  if (!c?.url) return null;
  let label = hostPath(c.url);
  if (c.type === 'x' || c.type === 'twitter') {
    const m = String(c.url).match(/(?:x|twitter)\.com\/@?([^/?#]+)/i);
    if (m) label = `@${m[1]}`;
  }
  if (c.type === 'email' && c.url.startsWith('mailto:')) label = c.url.slice(7);
  return {
    kind: CHANNEL_KIND[c.type] || c.type,
    label,
    url: c.url,
    group: 'office',
    verifiedBy: c.verifiedBy,
  };
}

export function rosterPhoto(member) {
  const photo = member?.photo;
  if (!photo?.url) return null;
  const credit = photo.license || 'Public domain';
  return {
    src: photo.url,
    width: photo.width || 450,
    height: photo.height || 550,
    alt: `${member.name}`,
    caption: null,
    credit,
    license: photo.license || null,
    sourceUrl: photo.source || photo.url,
    thumb: {
      src: photo.url,
      width: photo.width || 450,
      height: photo.height || 550,
      credit,
      license: photo.license || null,
      sourceUrl: photo.source || photo.url,
    },
  };
}

export function jurisdictionFor(member) {
  if (String(member.chamber || '').startsWith('nyc-') || member.borough) return 'New York City';
  if (member.state) return member.state;
  return 'United States';
}

/** Slim person used on the home list and in search. items is always an array. */
export function rosterToPerson(member, { politician } = {}) {
  const base = {
    id: member.id,
    name: member.name,
    office: member.office,
    chamber: member.chamber,
    chamberRole: member.chamberRole || null,
    state: member.state || null,
    district: member.district || null,
    borough: member.borough || null,
    party: member.party || null,
    seat: member.seatId || member.seat || null,
    seatId: member.seatId || null,
    jurisdiction: jurisdictionFor(member),
    termStart: member.termStart || null,
    termEnd: member.termEnd || null,
    termStartSource: member.termStartSource || null,
    termEndSource: member.termEndSource || null,
    photo: rosterPhoto(member),
    channels: (member.channels || []).map(rosterChannel).filter(Boolean),
    items: [],
    topics: [],
    promisesSourced: Boolean(member.promisesSourced),
    sources: member.sources || [],
  };
  if (!politician) return base;
  const items = Array.isArray(politician.items) ? politician.items : [];
  return {
    ...base,
    ...politician,
    // Keep the roster id: page assets such as votes-by-member files use it.
    id: base.id,
    promisesSourced: base.promisesSourced || items.length > 0,
    items,
    topics: politician.topics || [],
    channels: (politician.channels && politician.channels.length) ? politician.channels : base.channels,
    photo: politician.photo || base.photo,
    seat: politician.seat || base.seat,
    termStart: politician.termStart || base.termStart,
    termEnd: politician.termEnd || base.termEnd,
    termStartSource: politician.termStartSource || base.termStartSource,
  };
}

export function rosterSeatToHolders(rosterSeat) {
  if (!rosterSeat) return null;
  const source = (row) => (row.sources && row.sources[0]) || (row.termStartSource) || '';
  const holders = [];
  if (rosterSeat.current) {
    holders.push({
      name: rosterSeat.current.name,
      politicianId: rosterSeat.current.id,
      termStart: rosterSeat.current.termStart || '',
      termEnd: rosterSeat.current.termEnd || '',
      termSource: source(rosterSeat.current) || source((rosterSeat.predecessors || [])[0] || {}),
    });
  }
  for (const pred of rosterSeat.predecessors || []) {
    holders.push({
      name: pred.name,
      politicianId: pred.id || undefined,
      termStart: pred.termStart || '',
      termEnd: pred.termEnd || '',
      termSource: source(pred),
    });
  }
  if (!holders.length) return null;
  return {
    id: rosterSeat.seatId,
    name: rosterSeat.office,
    pastLabel: 'previous holders',
    holders,
    redistricting: rosterSeat.redistricting || null,
  };
}

export function mergePeople(politicians, rosterMembers) {
  const byId = new Map();
  // Promise files use lowercase ids (the schema's slug), while roster ids for
  // members of Congress are uppercase bioguide ids, so match without case.
  const polById = new Map((politicians || []).map((p) => [p.id.toLowerCase(), p]));
  const merged = new Set();
  for (const m of rosterMembers || []) {
    const politician = polById.get(String(m.id).toLowerCase());
    if (politician) merged.add(politician);
    byId.set(m.id, rosterToPerson(m, { politician }));
  }
  for (const p of politicians || []) {
    if (!merged.has(p) && !byId.has(p.id)) byId.set(p.id, rosterToPerson({ id: p.id, name: p.name, office: p.office, channels: [], sources: [] }, { politician: p }));
  }
  return [...byId.values()];
}

export function canonicalPersonId(people, raw) {
  const id = String(raw || '');
  const exact = people.find((p) => p.id === id);
  if (exact) return exact.id;
  const lower = id.toLowerCase();
  const ci = people.find((p) => p.id.toLowerCase() === lower);
  return ci ? ci.id : null;
}
