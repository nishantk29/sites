import { MAX_PLAYERS, MIN_PLAYERS } from './rules.js';

export function blankSetup() {
  return { hostPlays: true, hostName: '', guests: [], seats: [], step: 0, error: '', draft: '' };
}

export function previewSeats(setup) {
  const seats = [];
  if (setup.hostPlays) seats.push({ id: 'host', name: setup.hostName.trim(), host: true });
  for (const guest of setup.guests) seats.push({ id: guest.id, name: guest.name.trim(), host: false });
  return seats;
}

export function seatsForTable(setup) {
  const fresh = previewSeats(setup);
  if (!setup.seats.length) return fresh;
  const byId = new Map(fresh.map((seat) => [seat.id, seat]));
  const ordered = [];
  for (const previous of setup.seats) {
    const current = byId.get(previous.id);
    if (!current) continue;
    ordered.push(current);
    byId.delete(previous.id);
  }
  for (const seat of byId.values()) ordered.push(seat);
  return ordered;
}

export function seatProblem(seats, { hostPlays = false, hostName = '' } = {}) {
  if (hostPlays && !String(hostName).trim()) return 'Add your name, or turn off I’m playing too.';
  if (seats.length < MIN_PLAYERS) return 'You need at least 2 players.';
  if (seats.length > MAX_PLAYERS) return 'This table seats 4 at most.';
  if (seats.some((seat) => !seat.name)) return 'Every seat needs a name.';
  const names = seats.map((seat) => seat.name.toLowerCase());
  if (new Set(names).size !== names.length) return 'Two players have the same name. Change one of them.';
  return '';
}

export function problemFor(setup, step) {
  if (step === 1) return '';
  const seats = step === 0 ? previewSeats(setup) : setup.seats;
  return seatProblem(seats, setup);
}

export function addGuest(setup, raw, id) {
  const name = String(raw || '').trim();
  const next = structuredClone(setup);
  next.error = '';
  if (!name) {
    next.error = 'Type a name first.';
    return next;
  }
  if (name.length > 20) {
    next.error = 'Names can be 20 characters at most.';
    return next;
  }
  const taken = previewSeats(next).map((seat) => seat.name.toLowerCase()).filter(Boolean);
  if (taken.includes(name.toLowerCase())) {
    next.error = 'Someone already has that name.';
    return next;
  }
  if (previewSeats(next).length >= MAX_PLAYERS) {
    next.error = 'This table seats 4 at most.';
    return next;
  }
  next.guests = next.guests.concat({ id, name });
  return next;
}

export function removeGuest(setup, id) {
  const next = structuredClone(setup);
  next.guests = next.guests.filter((guest) => guest.id !== id);
  next.seats = next.seats.filter((seat) => seat.id !== id);
  next.error = '';
  return next;
}

export function moveSeat(seats, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= seats.length) return seats.slice();
  const next = seats.slice();
  const [row] = next.splice(index, 1);
  next.splice(target, 0, row);
  return next;
}

export function handsToShow(beat, look) {
  if (beat === 'result' || beat === 'over') return 'all';
  if (beat === 'turn' && look === 'pass') return 'own';
  return 'none';
}

function encodeBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(text) {
  const pad = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function cupParam(name, dice, round) {
  return encodeBase64Url(JSON.stringify({ name, dice, round }));
}

export function parseCup(param) {
  if (!param) return null;
  let data;
  try {
    data = JSON.parse(decodeBase64Url(param));
  } catch {
    return { error: true };
  }
  const name = String(data?.name || '').trim();
  const dice = data?.dice;
  const round = data?.round;
  const diceOk = Array.isArray(dice)
    && dice.length >= 1
    && dice.length <= 5
    && dice.every((face) => Number.isInteger(face) && face >= 1 && face <= 6);
  if (!name || name.length > 20 || !diceOk || !Number.isInteger(round) || round < 1) return { error: true };
  return { name, dice, round };
}
