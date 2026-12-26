// The picture at the top of a country page: every person on active duty, one dot for each `per` people.
// Positions for every arrangement are worked out here, so the page draws without JavaScript and the
// script only has to move the dots.

export const WIDTH = 480;
const PITCH = 15;
const COLS = WIDTH / PITCH;
const LABEL = 34;
const GAP = 14;

export const dotsFor = (people, per) => Math.round(people / per);

function block(count, top, from = 0) {
  return Array.from({ length: count }, (_, i) => {
    const n = from + i;
    return [(n % COLS) * PITCH + PITCH / 2, top + Math.floor(n / COLS) * PITCH + PITCH / 2];
  });
}

const rows = (count) => Math.ceil(count / COLS) * PITCH;

/** Each group under its own name. */
function apart(groups) {
  const at = [];
  const labels = [];
  let y = 0;
  for (const g of groups) {
    labels.push({ text: `${g.name} ${g.shown}`, y: y + 22 });
    y += LABEL;
    at.push(...block(g.dots, y));
    y += rows(g.dots) + GAP;
  }
  return { at, labels, height: y - GAP };
}

/** Groups that answer to the same minister sit in one block, colours kept. */
function joined(groups, ministries) {
  const at = [];
  const labels = [];
  let y = 0;
  for (const m of ministries) {
    labels.push({ text: `${m.name} ${m.shown}`, y: y + 22 });
    y += LABEL;
    const count = groups.filter((g) => m.ids.includes(g.id)).reduce((sum, g) => sum + g.dots, 0);
    at.push(...block(count, y));
    y += rows(count) + GAP * 3;
  }
  return { at, labels, height: y - GAP * 3 };
}

function together(count, title) {
  return { at: block(count, LABEL), labels: [{ text: title, y: 22 }], height: LABEL + rows(count) };
}

/**
 * groups: [{ id, name, shown, dots, fire }] in order. `fire` is how many of the group's dots are
 * firefighters; they are the last dots of the group.
 */
export function arrange(groups, ministries, allTitle, fireTitle) {
  const count = groups.reduce((sum, g) => sum + g.dots, 0);
  const service = apart(groups);
  const views = {
    service,
    ministry: joined(groups, ministries),
    fire: { ...service, labels: [{ text: fireTitle, y: 22 }, ...service.labels.slice(1)] },
    all: together(count, allTitle),
  };
  const dots = groups.flatMap((g) =>
    Array.from({ length: g.dots }, (_, i) => ({ group: g.id, fire: i >= g.dots - (g.fire || 0) })),
  );
  const height = Math.max(...Object.values(views).map((v) => v.height)) + 4;
  return { dots, views, height };
}
