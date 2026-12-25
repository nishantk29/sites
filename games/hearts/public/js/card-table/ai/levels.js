// Easy / Medium / Hard, defined once for every game. A game reads its level with loadLevel(gameKey), asks
// levelConfig(level), and plays: with probability `noise` a random legal move; otherwise, if `useSearch`, the ISMCTS
// move (search(adapter, state, { iterations, maxMillis, seed })); otherwise its own existing heuristic.
export const LEVELS = ['easy', 'medium', 'hard'];
export const DEFAULT_LEVEL = 'hard';

const CONFIG = {
  easy: { iterations: 0, maxMillis: 0, noise: 0.2, useSearch: false },
  medium: { iterations: 60, maxMillis: 80, noise: 0, useSearch: true },
  hard: { iterations: 600, maxMillis: 280, noise: 0, useSearch: true },
};

export const isLevel = (v) => LEVELS.includes(v);
export const levelConfig = (level) => ({ ...CONFIG[isLevel(level) ? level : DEFAULT_LEVEL] });

const keyFor = (gameKey) => `gn:ai-level:${gameKey}`;

// localStorage can be missing (Worker, tests) or throw (private mode, blocked storage): fall back quietly.
// Where storage is blocked, reading globalThis.localStorage itself throws, so it is read inside the try. As a default
// parameter it threw before the try began, and the setup screen, and with it the Start button, did nothing.
export function loadLevel(gameKey, storage) {
  try {
    const v = (storage ?? globalThis.localStorage).getItem(keyFor(gameKey));
    return isLevel(v) ? v : DEFAULT_LEVEL;
  } catch { return DEFAULT_LEVEL; }
}

export function saveLevel(gameKey, level, storage) {
  if (!isLevel(level)) return false;
  try { (storage ?? globalThis.localStorage).setItem(keyFor(gameKey), level); return true; } catch { return false; }
}
